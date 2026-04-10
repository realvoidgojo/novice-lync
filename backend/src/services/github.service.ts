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

export async function getRepoInsights(installationId: string, owner: string, repo: string) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

  try {
    let commitCount = 0;
    let latestCommit = null;
    let commitsUrl = `https://github.com/${owner}/${repo}/commits`;

    try {
      const commits = await octokit.rest.repos.listCommits({
        owner,
        repo,
        per_page: 100,
      });
      commitCount = commits.data.length;
      if (commitCount > 0) {
        latestCommit = commits.data[0].commit.message;
      }
    } catch (err: any) {
      // 409 Conflict = Empty repository
      if (err.status !== 409) {
         throw err;
      }
    }

    let pullRequestsCount = 0;
    try {
      const pullRequests = await octokit.rest.pulls.list({
        owner,
        repo,
        state: 'all',
        per_page: 10,
      });
      pullRequestsCount = pullRequests.data.length;
    } catch (err: any) {
      if (err.status !== 409) {
         throw err;
      }
    }

    // Simple integrity score heuristic
    let integrityScore = 50; 
    
    if (commitCount > 20) integrityScore += 20;
    else if (commitCount > 5) integrityScore += 10;
    
    if (pullRequestsCount > 0) integrityScore += 30;

    return {
      integrityScore: Math.min(100, integrityScore),
      totalCommits: commitCount,
      totalPullRequests: pullRequestsCount,
      latestCommit: latestCommit || "Repository initialized",
      commitsUrl,
    };
  } catch (error: any) {
    console.error("GITHUB SERVICE ERROR:", {
      message: error.message,
      status: error.status,
      owner,
      repo,
      installationId
    });
    
    if (error.status === 404) {
      throw new Error(`The GitHub App does not have access to ${owner}/${repo}. Please visit your GitHub App configuration and ensure it has access to this repository.`);
    } else if (error.status === 403) {
      throw new Error("Rate limit exceeded or permission denied by GitHub.");
    } else if (error.status === 401) {
      throw new Error("GitHub App installation token is invalid or expired.");
    }
    
    throw new Error(error.message || "Failed to fetch repository insights");
  }
}
