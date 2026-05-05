import { App } from 'octokit';
import { LRUCache } from 'lru-cache';

let app: App | null = null;

// Primary cache for contributor stats (15 minutes for SUCCESSFUL 200 OK)
const contributorStatsCache = new LRUCache<string, any>({
  max: 200,
  ttl: 15 * 60 * 1000, 
});

// "Last Good" cache to implement Stale-While-Revalidate (24 hours)
const lastGoodContributorStatsCache = new LRUCache<string, any>({
  max: 200,
  ttl: 24 * 60 * 60 * 1000, 
});

const insightsCache = new LRUCache<string, any>({
  max: 200,
  ttl: 15 * 60 * 1000,
});

// Deduplication: track active requests so multiple calls for the same repo share one promise
const activeStatsRequests = new Map<string, Promise<any>>();
const activeInsightsRequests = new Map<string, Promise<any>>();

// Initialize app lazily to allow env vars to be loaded
export function getGithubApp(): App {
  if (!app) {
    let privateKey = (process.env.GITHUB_PRIVATE_KEY || '').trim();
    if (privateKey && !privateKey.includes('\n')) {
      privateKey = privateKey.replace(/\\n/g, '\n');
    }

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
  const cacheKey = `${owner}/${repo}`;
  
  const cached = insightsCache.get(cacheKey);
  if (cached) return cached;

  if (activeInsightsRequests.has(cacheKey)) {
    return activeInsightsRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    const githubApp = getGithubApp();
    const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

    try {
      let repoMetadata = { stars: 0, forks: 0, openIssues: 0, description: "" };
      try {
        const repoData = await octokit.rest.repos.get({ owner, repo });
        repoMetadata = {
          stars: repoData.data.stargazers_count,
          forks: repoData.data.forks_count,
          openIssues: repoData.data.open_issues_count,
          description: repoData.data.description || ""
        };
      } catch (err: any) { }

      let languages: Record<string, number> = {};
      try {
        const langData = await octokit.rest.repos.listLanguages({ owner, repo });
        languages = langData.data;
      } catch (err: any) { }

      let commitCount = 0;
      let latestCommit = null;
      let activityData: { date: string, count: number }[] = [];
      let dateGroups: Record<string, number> = {};
      
      try {
        const commitsHeader = await octokit.rest.repos.listCommits({ owner, repo, per_page: 1 });
        const link = commitsHeader.headers["link"];
        if (link) {
          const match = link.match(/page=(\d+)>; rel="last"/);
          commitCount = (match && match[1]) ? parseInt(match[1]) : commitsHeader.data.length;
        } else {
          commitCount = commitsHeader.data.length;
        }

        if (commitCount > 0) {
          latestCommit = commitsHeader.data[0]?.commit?.message || "Latest commit";
          const recentCommits = await octokit.rest.repos.listCommits({ owner, repo, per_page: 30 });
          dateGroups = {};
          recentCommits.data.forEach((c: any) => {
            const date = c.commit.author?.date?.split('T')[0];
            if (date) dateGroups[date] = (dateGroups[date] || 0) + 1;
          });
          activityData = Object.entries(dateGroups)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-14); 
        }
      } catch (err: any) { }

      let pullRequestsCount = 0;
      let recentPRs: any[] = [];
      try {
        const prsHeader = await octokit.rest.pulls.list({ owner, repo, state: 'all', per_page: 1 });
        const link = prsHeader.headers["link"];
        if (link) {
          const match = link.match(/page=(\d+)>; rel="last"/);
          pullRequestsCount = (match && match[1]) ? parseInt(match[1]) : prsHeader.data.length;
        } else {
          pullRequestsCount = prsHeader.data.length;
        }
        if (pullRequestsCount > 0) {
          const recentPRsRes = await octokit.rest.pulls.list({ owner, repo, state: 'all', per_page: 5 });
          recentPRs = recentPRsRes.data.map((pr: any) => ({
            title: pr.title,
            state: pr.state,
            url: pr.html_url,
            createdAt: pr.created_at,
            number: pr.number
          }));
        }
      } catch (err: any) { }

      let integrityScore = 30;
      const integrityChecks = [{ label: "Repository Initialized", status: "PASS", value: "+30%" }];
      if (commitCount > 50) { integrityScore += 20; integrityChecks.push({ label: "High Commit Volume", status: "PASS", value: "+20%" }); }
      else if (commitCount > 10) { integrityScore += 10; integrityChecks.push({ label: "Steady Commit Activity", status: "PASS", value: "+10%" }); }
      if (Object.keys(dateGroups).length >= 5) { integrityScore += 15; integrityChecks.push({ label: "Multi-day Development", status: "PASS", value: "+15%" }); }
      if (pullRequestsCount > 0) { integrityScore += 10; integrityChecks.push({ label: "Basic PR Usage", status: "PASS", value: "+10%" }); }
      if (Object.keys(languages).length >= 3) { integrityScore += 15; integrityChecks.push({ label: "Tech Stack Diversity", status: "PASS", value: "+15%" }); }

      const result = {
        integrityScore: Math.min(100, integrityScore),
        integrityDetails: integrityChecks,
        totalCommits: commitCount,
        totalPullRequests: pullRequestsCount,
        latestCommit: latestCommit || "Repository initialized",
        commitsUrl: `https://github.com/${owner}/${repo}/commits`,
        repoMetadata,
        languages,
        activityData,
        recentPRs
      };

      insightsCache.set(cacheKey, result);
      return result;
    } catch (error: any) {
      return handleGithubError(error, owner, repo, installationId, "Insights");
    } finally {
      activeInsightsRequests.delete(cacheKey);
    }
  })();

  activeInsightsRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

export async function getRepoCommits(installationId: string, owner: string, repo: string, filters: any = {}, perPage = 30, page = 1) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;
  try {
    const commits = await octokit.rest.repos.listCommits({ owner, repo, ...filters, per_page: perPage, page });
    const countRes = await octokit.rest.repos.listCommits({ owner, repo, ...filters, per_page: 1 });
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

/**
 * Robust fetch for contributor statistics. 
 * Prevents "Cache Poisoning" by only long-caching non-empty data.
 */
export async function getRepoContributorStats(installationId: string, owner: string, repo: string) {
  const cacheKey = `${owner}/${repo}`;
  
  // 1. Check primary cache
  const cached = contributorStatsCache.get(cacheKey);
  if (cached) {
    console.log(`[GitHub Service] Serving cached stats for ${owner}/${repo} (Status: ${cached.status}, Data: ${cached.data?.length || 0} entries)`);
    return cached;
  }

  // 2. Check for active request deduplication
  if (activeStatsRequests.has(cacheKey)) {
    return activeStatsRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    const githubApp = getGithubApp();
    const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

    try {
      // 3. Hit GitHub with a persistent retry loop for the initial calculation
      let response = await octokit.rest.repos.getContributorsStats({ owner, repo });
      
      let attempts = 0;
      const maxAttempts = 3;
      while (response.status === 202 && attempts < maxAttempts) {
        attempts++;
        console.log(`[GitHub Service] 202 Accepted for ${owner}/${repo}. Waiting for real data... (${attempts}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, 3000));
        response = await octokit.rest.repos.getContributorsStats({ owner, repo });
      }
      
      const result = {
        status: response.status,
        data: Array.isArray(response.data) ? response.data : [],
        meta: {
          source: 'github',
          pending: response.status === 202,
          timestamp: Date.now()
        }
      };

      // 4. Stale-While-Revalidate: If 202 (or empty 200), try stale data
      const isEmptySuccess = result.status === 200 && result.data.length === 0;
      if (result.status === 202 || isEmptySuccess) {
        const lastGood = lastGoodContributorStatsCache.get(cacheKey);
        if (lastGood) {
          console.log(`[GitHub Service] Serving stale data for ${owner}/${repo} (Current response was ${result.status} ${result.data.length === 0 ? 'Empty' : 'Pending'}).`);
          return {
            ...lastGood,
            meta: { ...lastGood.meta, stale: true, pending: true, source: 'lastGood' }
          };
        }
      }

      // 5. Intelligent Caching: Only cache non-empty 200 responses for the full duration
      const isFullSuccess = result.status === 200 && result.data.length > 0;
      const ttlMs = 
        isFullSuccess ? 15 * 60 * 1000 : 
        (result.status === 200 || result.status === 202) ? 15 * 1000 : // Retry empty/pending data after 15s
        30 * 1000; // Cache errors for 30s

      contributorStatsCache.set(cacheKey, result, { ttl: ttlMs });

      if (isFullSuccess) {
        lastGoodContributorStatsCache.set(cacheKey, result);
      }
      
      return result;
    } catch (error: any) {
      console.warn(`[GitHub Service] Contributor stats warning for ${owner}/${repo}: ${error.message}`);
      return { status: error.status || 500, data: [], meta: { source: 'error' } };
    } finally {
      activeStatsRequests.delete(cacheKey);
    }
  })();

  activeStatsRequests.set(cacheKey, requestPromise);
  return requestPromise;
}
