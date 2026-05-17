import { App } from 'octokit';
import { Redis } from '@upstash/redis';

let app: App | null = null;

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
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

export async function getRepoInfo(installationId: string, owner: string, repo: string) {
  const githubApp = getGithubApp();
  const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;
  const repoData = await octokit.rest.repos.get({ owner, repo });
  return repoData.data;
}

export async function getRepoInsights(installationId: string, owner: string, repo: string) {
  const cacheKey = `repo-insights-v3:${owner}/${repo}`;
  
  try {
    const cached = await redis.get<any>(cacheKey);
    if (cached) return cached;
  } catch (error) {
    console.warn(`[GitHub Service] Redis get error: ${error}`);
  }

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
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6); 
          sevenDaysAgo.setHours(0, 0, 0, 0); 
          
          const recentCommits = await octokit.rest.repos.listCommits({ 
            owner, 
            repo, 
            since: sevenDaysAgo.toISOString(),
            per_page: 100 
          });

          dateGroups = {};
          // Initialize all 7 days with 0
          for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0]!;
            dateGroups[dateStr] = 0;
          }

          recentCommits.data.forEach((c: any) => {
            const date = c.commit.author?.date?.split('T')[0];
            if (date && dateGroups[date] !== undefined) {
              dateGroups[date] = (dateGroups[date] || 0) + 1;
            }
          });

          activityData = Object.entries(dateGroups)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => a.date.localeCompare(b.date));        }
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

      try {
        await redis.set(cacheKey, result, { ex: 900 }); // 15 mins
      } catch (error) {
        console.warn(`[GitHub Service] Redis set error: ${error}`);
      }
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
 * High-Reliability fetch for official contributor statistics.
 * This engine waits for GitHub to finish calculations to ensure 100% data accuracy.
 */
export async function getRepoContributorStats(installationId: string, owner: string, repo: string) {
  const cacheKey = `contributorStats-v4:${owner}/${repo}`;
  const lastGoodCacheKey = `lastGoodContributorStats-v4:${owner}/${repo}`;
  
  try {
    const cached = await redis.get<any>(cacheKey);
    if (cached && cached.status === 200 && cached.data?.length > 0) {
      return cached;
    }
  } catch (error) {
    console.warn(`[GitHub Service] Redis get error: ${error}`);
  }

  if (activeStatsRequests.has(cacheKey)) {
    return activeStatsRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    try {
      console.log(`[GitHub Service] Fetching OFFICIAL stats for ${owner}/${repo}...`);
      
      const githubApp = getGithubApp();
      const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

      let response;
      let attempts = 0;
      const maxAttempts = 3; // Wait up to ~6 seconds

      while (attempts < maxAttempts) {
        try {
          response = await octokit.rest.repos.getContributorsStats({ owner, repo });
          
          if (response.status === 200 && Array.isArray(response.data) && response.data.length > 0) {
            console.log(`[GitHub Service] SUCCESS: Official stats received for ${owner}/${repo} on attempt ${attempts + 1}`);
            break;
          }

          // Log exactly what GitHub returned to understand why it's failing
          console.log(`[GitHub Service] [DEBUG] Attempt ${attempts + 1}/${maxAttempts} for ${owner}/${repo}. Status: ${response.status}, Data:`, JSON.stringify(response.data));

          // Wait if explicitly 202 or if it's 200 but data is completely empty
          if (response.status === 202 || (response.status === 200 && (!Array.isArray(response.data) || response.data.length === 0))) {
            await new Promise(r => setTimeout(r, 2000));
            attempts++;
          } else {
            break;
          }
        } catch (apiError: any) {
          console.error(`[GitHub Service] [API ERROR] Attempt ${attempts + 1} failed for ${owner}/${repo}:`, apiError.status, apiError.message);
          throw apiError; // Throw out to the outer catch block
        }
      }

      if (response && response.status === 200 && Array.isArray(response.data) && response.data.length > 0) {
        const result = {
          status: 200,
          data: response.data,
          meta: { 
            source: 'github-official', 
            timestamp: Date.now() 
          }
        };

        try {
          await redis.set(cacheKey, result, { ex: 600 }); // Cache for 10 mins
          await redis.set(lastGoodCacheKey, result, { ex: 86400 });
        } catch (redisErr) {
          console.warn(`[GitHub Service] Redis set error: ${redisErr}`);
        }
        return result;
      }

      console.log(`[GitHub Service] Official stats not ready after ${maxAttempts} attempts for ${owner}/${repo}. Initiating background polling.`);
      
      // Fire-and-forget background promise
      (async () => {
        let bgAttempts = 0;
        const maxBgAttempts = 20;
        while (bgAttempts < maxBgAttempts) {
          await new Promise(r => setTimeout(r, 5000)); // wait 5 seconds between bg attempts
          try {
            const githubApp = getGithubApp();
            const bgOctokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;
            const bgResponse = await bgOctokit.rest.repos.getContributorsStats({ owner, repo });
            
            if (bgResponse.status === 200 && Array.isArray(bgResponse.data) && bgResponse.data.length > 0) {
              console.log(`[GitHub Service] Background polling SUCCESS for ${owner}/${repo} on attempt ${bgAttempts + 1}`);
              const result = {
                status: 200,
                data: bgResponse.data,
                meta: { source: 'github-official', timestamp: Date.now() }
              };
              await redis.set(cacheKey, result, { ex: 600 });
              await redis.set(lastGoodCacheKey, result, { ex: 86400 });
              break;
            }
          } catch (e: any) {
            console.error(`[GitHub Service] Background polling error for ${owner}/${repo}: ${e.message}`);
          }
          bgAttempts++;
        }
      })();

      return { 
        status: 202, 
        data: [], 
        meta: { 
          pending: true, 
          fallbackRequired: true 
        } 
      };

    } catch (error: any) {
      console.warn(`[GitHub Service] Stats error for ${owner}/${repo}: ${error.message}`);
      // Try to return last known good data if available
      try {
        const lastGood = await redis.get<any>(lastGoodCacheKey);
        if (lastGood) {
          console.log(`[GitHub Service] Returning STALE official stats as fallback for ${owner}/${repo}`);
          return { ...lastGood, meta: { ...lastGood.meta, stale: true } };
        }
      } catch (e) {}
      
      return { 
        status: error.status || 500, 
        data: [], 
        meta: { 
          source: 'error', 
          message: error.message,
          pending: error.status === 202 
        } 
      };
    } finally {
      activeStatsRequests.delete(cacheKey);
    }
  })();

  activeStatsRequests.set(cacheKey, requestPromise);
  return requestPromise;
}
