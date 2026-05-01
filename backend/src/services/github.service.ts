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

function handleGithubError(err: any, owner: string, repo: string, installationId: string, context: string = 'Service'): never {
  const url = err.request?.url || 'unknown-url';
  const status = err.status || 'unknown-status';
  
  if (status === 404) {
    console.warn(`[GitHub Service] 404 NOT FOUND for ${context}: ${url} (owner: ${owner}, repo: ${repo}, inst: ${installationId})`);
    throw new Error(`The GitHub App does not have access to ${owner}/${repo}. Please ensure it is installed and has access to this repository.`);
  }
  if (status === 401 || status === 403) {
    console.error(`[GitHub Service] AUTH ERROR (${status}) for ${context}: ${url}`);
    throw new Error(`GitHub App authentication failed for ${owner}/${repo}. Check installation permissions.`);
  }
  
  console.error(`GITHUB SERVICE ERROR (${status}) for ${context}: ${url}`, {
    message: err.message,
    owner,
    repo,
    installationId
  });
  throw err;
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

    // 3. Fetch Commits & Get Real Total Count
    let commitCount = 0;
    let latestCommit = null;
    let activityData: { date: string, count: number }[] = [];
    
    try {
      // Use per_page: 1 to get the total count from headers efficiently
      const commitsHeader = await octokit.rest.repos.listCommits({
        owner,
        repo,
        per_page: 1,
      });
      
      const link = commitsHeader.headers["link"];
      if (link) {
        const match = link.match(/page=(\d+)>; rel="last"/);
        commitCount = (match && match[1]) ? parseInt(match[1]) : commitsHeader.data.length;
      } else {
        commitCount = commitsHeader.data.length;
      }

      if (commitCount > 0) {
        latestCommit = commitsHeader.data[0]?.commit?.message || "Latest commit";
        
        // Group by date for activity chart (last 30 commits for visual activity)
        const recentCommits = await octokit.rest.repos.listCommits({
          owner,
          repo,
          per_page: 30,
        });

        const dateGroups: Record<string, number> = {};
        recentCommits.data.forEach((c: any) => {
          const date = c.commit.author?.date?.split('T')[0];
          if (date) {
            dateGroups[date] = (dateGroups[date] || 0) + 1;
          }
        });
        
        activityData = Object.entries(dateGroups)
          .map(([date, count]) => ({ date, count }))
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-14); 
      }
    } catch (err: any) {
      if (err.status !== 409) throw err;
    }

    // 4. Fetch PRs (Get Real Total Count)
    let pullRequestsCount = 0;
    let recentPRs: any[] = [];
    try {
      const prsHeader = await octokit.rest.pulls.list({
        owner,
        repo,
        state: 'all',
        per_page: 1,
      });

      const link = prsHeader.headers["link"];
      if (link) {
        const match = link.match(/page=(\d+)>; rel="last"/);
        pullRequestsCount = (match && match[1]) ? parseInt(match[1]) : prsHeader.data.length;
      } else {
        pullRequestsCount = prsHeader.data.length;
      }

      if (pullRequestsCount > 0) {
        const recentPRsRes = await octokit.rest.pulls.list({
          owner,
          repo,
          state: 'all',
          per_page: 5,
        });
        recentPRs = recentPRsRes.data.map((pr: any) => ({
          title: pr.title,
          state: pr.state,
          url: pr.html_url,
          createdAt: pr.created_at,
          number: pr.number
        }));
      }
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
  perPage = 30,
  page = 1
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
      page
    });

    // To get the EXACT total count across all pages, we look at the 'last' page link of a per_page=1 request
    const countRes = await octokit.rest.repos.listCommits({
      owner,
      repo,
      sha: filters.sha,
      author: filters.author,
      since: filters.since,
      until: filters.until,
      per_page: 1,
    });
    
    let total = 0;
    const link = countRes.headers["link"];
    if (link) {
      const match = link.match(/page=(\d+)>; rel="last"/);
      total = (match && match[1]) ? parseInt(match[1]) : countRes.data.length;
    } else {
      total = countRes.data.length;
    }

    return {
      commits: commits.data.map((c: any) => ({
        sha: c.sha,
        message: c.commit.message,
        author: {
          name: c.commit.author?.name,
          avatar: c.author?.avatar_url,
          login: c.author?.login || c.commit.author?.name,
        },
        date: c.commit.author?.date,
        url: c.html_url,
      })),
      total
    };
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
export async function getRepoContributorStats(installationId: string, owner: string, repo: string, retries = 3) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    let response = await octokit.rest.repos.getContributorsStats({ owner, repo });
    
    // GitHub returns 202 Accepted if it's still compiling stats. We wait and retry.
    let currentRetry = 0;
    while (response.status === 202 && currentRetry < retries) {
      console.log(`[GitHub Service] 202 Accepted for ${owner}/${repo}. Retrying in 2s... (${currentRetry + 1}/${retries})`);
      await new Promise(resolve => setTimeout(resolve, 2000));
      response = await octokit.rest.repos.getContributorsStats({ owner, repo });
      currentRetry++;
    }
    
    return {
      status: response.status,
      data: Array.isArray(response.data) ? response.data : []
    };
  } catch (error: any) {
    console.warn(`GITHUB CONTRIBUTOR STATS WARNING: ${error.message} (owner: ${owner}, repo: ${repo})`);
    return {
      status: error.status || 500,
      data: []
    };
  }
}
