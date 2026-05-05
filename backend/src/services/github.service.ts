import { App } from 'octokit';
import { LRUCache } from 'lru-cache';
import { subDays, format, eachDayOfInterval } from 'date-fns';

let app: App | null = null;

// Caching for contributor stats to avoid hitting GitHub too hard and slowing down the UI
const contributorStatsCache = new LRUCache<string, any>({
  max: 200,
  ttl: 10 * 60 * 1000, // 10 minutes
});

// Deduplication: track active requests so multiple calls for the same repo share one promise
const activeStatsRequests = new Map<string, Promise<any>>();
const activeInsightsRequests = new Map<string, Promise<any>>();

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
  const cacheKey = `${owner}/${repo}`;
  
  // Check if there's already an active request for this repo insights
  if (activeInsightsRequests.has(cacheKey)) {
    return activeInsightsRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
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
      let dateGroups: Record<string, number> = {};
      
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
          
          // Group by date for activity chart (Last 14 days)
          const fourteenDaysAgo = subDays(new Date(), 14);
          const recentCommits = await octokit.rest.repos.listCommits({
            owner,
            repo,
            since: fourteenDaysAgo.toISOString(),
            per_page: 100,
          });

          // Initialize with 0 for all 14 days to ensure the chart shows full range
          const days = eachDayOfInterval({
            start: fourteenDaysAgo,
            end: new Date()
          });
          
          dateGroups = {};
          days.forEach(day => {
            dateGroups[format(day, 'yyyy-MM-dd')] = 0;
          });

          recentCommits.data.forEach((c: any) => {
            const date = c.commit.author?.date?.split('T')[0];
            if (date && dateGroups[date] !== undefined) {
              dateGroups[date]++;
            }
          });
          
          activityData = Object.entries(dateGroups)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => a.date.localeCompare(b.date));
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

      // Robust integrity scoring mechanism
      let integrityScore = 30; // Base score for having a repo
      const integrityChecks = [
        { label: "Repository Initialized", status: "PASS", value: "+30%" }
      ];

      // 1. Commit Volume & Consistency
      if (commitCount > 50) {
        integrityScore += 20;
        integrityChecks.push({ label: "High Commit Volume", status: "PASS", value: "+20%" });
      } else if (commitCount > 10) {
        integrityScore += 10;
        integrityChecks.push({ label: "Steady Commit Activity", status: "PASS", value: "+10%" });
      } else {
        integrityChecks.push({ label: "Low Commit Volume", status: "WARN", value: "+0%" });
      }

      // 2. Activity Spread (Anti-Code-Dump)
      const activeDays = Object.keys(dateGroups).length;
      if (activeDays >= 5) {
        integrityScore += 15;
        integrityChecks.push({ label: "Multi-day Development", status: "PASS", value: "+15%" });
      } else if (activeDays >= 2) {
        integrityScore += 5;
        integrityChecks.push({ label: "Short-term Activity", status: "PASS", value: "+5%" });
      } else {
        integrityChecks.push({ label: "Single-day Dump Detected", status: "FAIL", value: "+0%" });
      }

      // 3. Workflow Quality (Pull Requests)
      if (pullRequestsCount > 5) {
        integrityScore += 20;
        integrityChecks.push({ label: "Excellent PR Workflow", status: "PASS", value: "+20%" });
      } else if (pullRequestsCount > 0) {
        integrityScore += 10;
        integrityChecks.push({ label: "Basic PR Usage", status: "PASS", value: "+10%" });
      } else {
        integrityChecks.push({ label: "No Pull Requests", status: "WARN", value: "+0%" });
      }

      // 4. Code Diversity
      if (Object.keys(languages).length >= 3) {
        integrityScore += 15;
        integrityChecks.push({ label: "Tech Stack Diversity", status: "PASS", value: "+15%" });
      }

      const commitsUrl = `https://github.com/${owner}/${repo}/commits`;
      return {
        integrityScore: Math.min(100, integrityScore),
        integrityDetails: integrityChecks,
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
    } finally {
      activeInsightsRequests.delete(cacheKey);
    }
  })();

  activeInsightsRequests.set(cacheKey, requestPromise);
  return requestPromise;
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
export async function getRepoContributorStats(installationId: string, owner: string, repo: string, retries = 2) {
  const cacheKey = `${owner}/${repo}`;
  
  // 1. Check if we have a fresh cached result
  const cached = contributorStatsCache.get(cacheKey);
  if (cached) return cached;

  // 2. Check if there's already an active request for this repo to avoid "thundering herd"
  if (activeStatsRequests.has(cacheKey)) {
    return activeStatsRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    const githubApp = getGithubApp();
    const octokit = await githubApp.getInstallationOctokit(Number(installationId)) as any;

    try {
      let response = await octokit.rest.repos.getContributorsStats({ owner, repo });
      
      // GitHub returns 202 Accepted if it's still compiling stats. We wait and retry.
      let currentRetry = 0;
      while (response.status === 202 && currentRetry < retries) {
        console.log(`[GitHub Service] 202 Accepted for ${owner}/${repo}. Retrying in 2s... (${currentRetry + 1}/${retries})`);
        await new Promise(resolve => setTimeout(resolve, 2000)); // Reduced to 2s to avoid infinite loop
        response = await octokit.rest.repos.getContributorsStats({ owner, repo });
        currentRetry++;
      }
      
      const result = {
        status: response.status,
        data: Array.isArray(response.data) ? response.data : []
      };

      // Only cache if it's a success (200)
      if (result.status === 200) {
        contributorStatsCache.set(cacheKey, result);
      }
      
      return result;
    } catch (error: any) {
      console.warn(`GITHUB CONTRIBUTOR STATS WARNING: ${error.message} (owner: ${owner}, repo: ${repo})`);
      return {
        status: error.status || 500,
        data: []
      };
    } finally {
      // Clean up the active request map
      activeStatsRequests.delete(cacheKey);
    }
  })();

  activeStatsRequests.set(cacheKey, requestPromise);
  return requestPromise;
}
