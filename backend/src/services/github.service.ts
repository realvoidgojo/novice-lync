import { App } from 'octokit';

let app: App | null = null;

// Initialize app lazily to allow env vars to be loaded
export function getGithubApp(): App {
  if (!app) {
    // Basic formatting in case it was passed improperly
    let privateKey = (process.env.GITHUB_PRIVATE_KEY || '').trim();
    if (privateKey && !privateKey.includes('\n')) {
      // If the private key is pasted as one line with literal \n, replace them with real newlines
      privateKey = privateKey.replace(/\\n/g, '\n');
    }

    // Ensure BEGIN/END tags are on their own lines even if formatting was messy
    if (privateKey && !privateKey.startsWith('-----BEGIN')) {
      privateKey = `-----BEGIN RSA PRIVATE KEY-----\n${privateKey}\n-----END RSA PRIVATE KEY-----`;
    }

    const appId = (process.env.GITHUB_APP_ID || '').trim();
    if (!appId || !privateKey) {
      console.error('CRITICAL: GITHUB_APP_ID or GITHUB_PRIVATE_KEY is missing in .env');
    }

    app = new App({
      appId: appId,
      privateKey: privateKey,
    });
  }
  return app;
}

function handleGithubError(error: any, owner: string, repo: string, installationId: string, context: string): never {
  if (error.status === 404) {
    console.warn(`[GitHub Service] Access Denied for ${context}: Repository ${owner}/${repo} not found or app installation ${installationId} lacks access.`);
    throw new Error(`The GitHub App does not have access to ${owner}/${repo}. Please ensure it is installed and has access to this repository.`);
  }
  
  console.error(`[GitHub Service] ${context} ERROR:`, {
    message: error.message,
    status: error.status,
    owner,
    repo,
    installationId
  });
  
  throw new Error(error.message || `Failed to fetch GitHub ${context}`);
}

export async function getRepoInsights(installationId: string, owner: string, repo: string) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    // 1. Fetch Repository Metadata (Stars, Forks, Issues, Description)
    let repoMetadata = { stars: 0, forks: 0, openIssues: 0, description: "" };
    try {
      const repoData = await octokit.rest.repos.get({ owner, repo });
      repoMetadata = {
        stars: repoData.data.stargazers_count,
        forks: repoData.data.forks_count,
        openIssues: repoData.data.open_issues_count,
        description: repoData.data.description || ""
      };
    } catch (err) { /* ignore */ }

    // 2. Fetch Languages
    let languages: Record<string, number> = {};
    try {
      const langData = await octokit.rest.repos.listLanguages({ owner, repo });
      languages = langData.data;
    } catch (err) { /* ignore */ }

    // 3. Fetch Commits & Group by Date (Last 30 days or last 100)
    let commitCount = 0;
    let latestCommit = null;
    let activityData: { date: string, count: number }[] = [];
    
    try {
      const commits = await octokit.rest.repos.listCommits({
        owner,
        repo,
        per_page: 50,
      });
      commitCount = commits.data.length;
      if (commitCount > 0) {
        latestCommit = commits.data[0].commit.message;
        
        // Group by date for activity chart (simple last 50 commits spread)
        const dateGroups: Record<string, number> = {};
        commits.data.forEach((c: any) => {
          const date = c.commit.author?.date?.split('T')[0];
          if (date) {
            dateGroups[date] = (dateGroups[date] || 0) + 1;
          }
        });
        
        activityData = Object.entries(dateGroups)
          .map(([date, count]) => ({ date, count }))
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-14); // Last 14 days of activity recorded
      }
    } catch (err: any) {
      if (err.status !== 409) throw err;
    }

    // 4. Fetch PRs (Detailed)
    let pullRequestsCount = 0;
    let recentPRs: any[] = [];
    try {
      const pullRequests = await octokit.rest.pulls.list({
        owner,
        repo,
        state: 'all',
        per_page: 5,
      });
      pullRequestsCount = pullRequests.data.length;
      recentPRs = pullRequests.data.map((pr: any) => ({
        title: pr.title,
        state: pr.state,
        url: pr.html_url,
        createdAt: pr.created_at,
        number: pr.number
      }));
    } catch (err: any) {
      if (err.status !== 409) throw err;
    }

    // Simple integrity score heuristic
    let integrityScore = 40; 
    if (commitCount > 20) integrityScore += 20;
    else if (commitCount > 5) integrityScore += 10;
    if (pullRequestsCount > 0) integrityScore += 30;
    if (Object.keys(languages).length > 2) integrityScore += 10;

    const commitsUrl = `https://github.com/${owner}/${repo}/commits`;
    return {
      integrityScore: Math.min(100, integrityScore),
      totalCommits: commitCount,
      totalPullRequests: pullRequestsCount,
      latestCommit: latestCommit || "Repository initialized",
      commitsUrl,
      repoMetadata,
      languages,
      activityData,
      recentPRs
    };
  } catch (error: any) {
    return handleGithubError(error, owner, repo, installationId, "Insights");
  }
}

export async function getRepoCommits(
  installationId: string, 
  owner: string, 
  repo: string, 
  filters: { sha?: string, author?: string, since?: string, until?: string } = {}, 
  perPage = 30
) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    const commits = await octokit.rest.repos.listCommits({
      owner,
      repo,
      sha: filters.sha,
      author: filters.author,
      since: filters.since,
      until: filters.until,
      per_page: perPage,
    });

    return commits.data.map((c: any) => ({
      sha: c.sha,
      message: c.commit.message,
      author: {
        name: c.commit.author?.name,
        avatar: c.author?.avatar_url,
        login: c.author?.login || c.commit.author?.name,
      },
      date: c.commit.author?.date,
      url: c.html_url,
    }));
  } catch (error: any) {
    return handleGithubError(error, owner, repo, installationId, "Commits");
  }
}

export async function getRepoBranches(installationId: string, owner: string, repo: string) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    const branches = await octokit.rest.repos.listBranches({ owner, repo });
    return branches.data.map((b: any) => b.name);
  } catch (error: any) {
    return handleGithubError(error, owner, repo, installationId, "Branches");
  }
}

export async function getRepoCollaborators(installationId: string, owner: string, repo: string) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    const contributors = await octokit.rest.repos.listContributors({ owner, repo });
    return contributors.data.map((c: any) => ({
      login: c.login,
      avatar: c.avatar_url,
    }));
  } catch (error: any) {
    return handleGithubError(error, owner, repo, installationId, "Collaborators");
  }
}
export async function getRepoContributorStats(installationId: string, owner: string, repo: string) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    const response = await octokit.rest.repos.getContributorsStats({ owner, repo });
    
    // GitHub returns 200 with data, or 202 if it's compiling
    return {
      status: response.status,
      data: response.data || []
    };
  } catch (error: any) {
    console.warn(`GITHUB CONTRIBUTOR STATS WARNING: ${error.message} (owner: ${owner}, repo: ${repo})`);
    // Return empty stats gracefully instead of crashing the dashboard
    return {
      status: error.status || 404,
      data: []
    };
  }
}
