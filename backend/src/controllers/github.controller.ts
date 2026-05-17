import { Request, Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoBranches, getRepoCollaborators, getRepoContributorStats } from '../services/github.service.js';
import { App } from 'octokit';

const getInstallationIdForRepo = async (user: any, repoUrl: string, projectId?: string): Promise<string | null> => {
  const userId = user.id;
  const role = user.role;

  if (!repoUrl || typeof repoUrl !== 'string') return null;

  // Extract owner/repo from URL
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
  if (!match) return null;
  const [, owner, repo] = match;
  if (!repo) return null;
  const cleanRepo = repo.replace(/\.git$/, '');

  // Phase 1: Robust Owner Search
  const repoOwner = await prisma.user.findFirst({
    where: {
      githubUsername: { equals: owner, mode: 'insensitive' },
      githubInstallationId: { not: null }
    }
  });

  if (repoOwner?.githubInstallationId) {
    console.log(`[GitHub Auth] Using strict owner credentials for @${owner} (${repoOwner.fullName})`);
    return repoOwner.githubInstallationId;
  }

  // Phase 2: Project-based Lead lookup
  const project = await prisma.project.findFirst({
    where: {
      githubRepo: {
        contains: `${owner}/${cleanRepo}`,
        mode: 'insensitive'
      }
    },
    include: { team: { include: { lead: true } } }
  });

  if (project?.team?.lead?.githubInstallationId) {
    console.log(`[GitHub Auth] Using Team Lead credentials for project: ${project.title}`);
    return project.team.lead.githubInstallationId;
  }

  console.warn(`[GitHub Auth] No authorized installation found for ${owner}/${cleanRepo}`);
  return null;
};

export const handleGithubCallback = async (req: Request, res: Response) => {
  const { installation_id, setup_action, code, state } = req.query;
  const returnUrl = process.env.FRONTEND_URL || 'https://novicelync.netlify.app';

  try {
    // If this was initiated from the student wizard (standard OAuth flow)
    // The state contains the exact frontend origin (localhost or netlify) so we redirect perfectly back
    if (state && typeof state === 'string' && state.startsWith('http') && code) {
      const parts = state.split('|');
      const origin = parts[0];
      const path = parts[1] || '/get-started';
      res.redirect(`${origin}${path}?code=${code}`);
      return;
    }

    if (installation_id) {
      // Redirect to the frontend with the installation ID so the frontend can securely save it.
      res.redirect(`${returnUrl}/dashboard/settings?github_connected=true&installation_id=${installation_id}`);
    } else {
      res.redirect(`${returnUrl}/dashboard/settings?github_error=missing_installation`);
    }
  } catch (error) {
    console.error(error);
    res.redirect(`${returnUrl}/dashboard/settings?github_error=server_error`);
  }
};

// Frontend sends the token (AuthMiddleware) + installation_id to save
export const saveGithubInstallation = async (req: Request, res: Response): Promise<void> => {
  const { installationId } = req.body;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { githubInstallationId: installationId.toString() },
    });

    res.status(200).json({ error: "GitHub installation saved.", user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save installation." });
  }
};

export const deleteGithubInstallation = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { githubInstallationId: null },
    });

    res.status(200).json({ error: "GitHub installation removed.", user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to remove installation." });
  }
};

export const getStudentInsights = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query; // Expecting something like https://github.com/owner/repo
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);

    if (!installationId) {
      res.status(400).json({ error: "No GitHub App installation found for this repository." });
      return;
    }

    if (!repoUrl || typeof repoUrl !== 'string') {
      res.status(400).json({ error: "Missing repository URL." });
      return;
    }

    // Extract owner and repo from URL
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ error: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const insights = await getRepoInsights(installationId, owner as string, repo as string);

    res.status(200).json(insights);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ error: error.message || "Failed to fetch insights." });
  }
};

export const handleGithubWebhook = async (req: Request, res: Response): Promise<void> => {
  const signature = req.headers['x-hub-signature-256'];
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  // HMAC Verification
  if (secret) {
    if (!signature) {
      res.status(401).send('Missing signature');
      return;
    }

    const hmac = crypto.createHmac('sha256', secret);
    const digest = Buffer.from('sha256=' + hmac.update(req.body).digest('hex'), 'utf8');
    const checksum = Buffer.from(signature as string, 'utf8');

    if (checksum.length !== digest.length || !crypto.timingSafeEqual(digest, checksum)) {
      res.status(401).send('Invalid signature');
      return;
    }
  }

  // Parse payload from raw buffer
  const payload = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
  const event = req.headers['x-github-event'];
  const action = payload.action;

  try {
    // Listen for uninstall event from GitHub
    if (event === 'installation' && action === 'deleted') {
      const installationId = payload.installation?.id?.toString();
      if (installationId) {
        await prisma.user.updateMany({
          where: { githubInstallationId: installationId },
          data: { githubInstallationId: null }
        });
        console.log(`GitHub App uninstalled. Removed installation ${installationId} from database.`);
      }
    }
  } catch (error) {
    console.error("Webhook processing error:", error);
  }

  // Always return 200 to GitHub so it doesn't retry
  res.status(200).send('OK');
};

export const syncGithubInstallation = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  const { username: manualUsername } = req.query;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  console.log(`[GitHub Sync] Starting sync for user ${userId}. Manual username: ${manualUsername || 'none'}`);

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        teams: {
          include: {
            team: {
              include: {
                projects: true
              }
            }
          }
        }
      }
    });

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const rawPrivateKey = process.env.GITHUB_PRIVATE_KEY || '';
    let privateKey = rawPrivateKey;
    if (rawPrivateKey && !rawPrivateKey.includes('\n')) {
      privateKey = rawPrivateKey.replace(/\\n/g, '\n');
    }

    const app = new App({
      appId: process.env.GITHUB_APP_ID as string,
      privateKey: privateKey,
    });

    let installationId = user.githubInstallationId;

    // Phase 1: Try validating existing ID and refresh if needed
    if (installationId) {
      try {
        console.log(`[GitHub Sync] Validating existing installation ID: ${installationId}`);
        const installationResponse = await app.octokit.request("GET /app/installations/{installation_id}", {
          installation_id: Number(installationId),
        });

        const account = installationResponse.data.account as any;
        console.log(`[GitHub Sync] Success: Existing installation found for account ${account?.login}.`);

        // Only update username if we are CERTAIN it matches the user
        if (account?.login && !user.githubUsername) {
          const usernameTaken = await prisma.user.findUnique({ where: { githubUsername: account.login } });
          if (!usernameTaken) {
            await prisma.user.update({
              where: { id: userId },
              data: { githubUsername: account.login }
            });
          }
        }

        res.status(200).json({
          success: true,
          error: "GitHub App connection verified and synced successfully.",
          user: { ...user, githubInstallationId: installationId },
          installation: installationResponse.data
        });
        return;
      } catch (apiError: any) {
        if (apiError.status === 404) {
          console.log(`[GitHub Sync] Existing installation ID ${installationId} is DEAD (404).`);
          installationId = null; // Mark for re-search
        } else {
          throw apiError;
        }
      }
    }

    // Phase 2: Search by Username or Project Owners
    let searchNames: string[] = [];
    if (user.githubUsername) searchNames.push(user.githubUsername.toLowerCase());
    if (manualUsername) searchNames.push((manualUsername as string).toLowerCase());

    // Extract owners from project repositories linked to user's teams
    const projectRepoOwners = user.teams
      .flatMap(tm => tm.team.projects ? [tm.team.projects] : [])
      .map(p => p.githubRepo)
      .filter((url): url is string => !!url)
      .map(url => {
        const match = url.match(/github\.com\/([^/]+)/);
        return (match && match[1]) ? match[1].toLowerCase() : null;
      })
      .filter((owner): owner is string => !!owner);

    searchNames = [...new Set([...searchNames, ...projectRepoOwners])];
    console.log(`[GitHub Sync] Searching for installations matching: ${searchNames.join(', ')}`);

    if (searchNames.length > 0) {
      const installationsResponse = await app.octokit.request("GET /app/installations", {
        per_page: 100 // Get more to be safe
      });

      const found = (installationsResponse.data as any[]).find(inst =>
        searchNames.includes(inst.account.login.toLowerCase())
      );

      if (found) {
        console.log(`[GitHub Sync] Found matching installation! ID: ${found.id}, Account: ${found.account.login}`);

        // Only update githubUsername if it was provided manually by the user
        const updateData: any = { githubInstallationId: found.id.toString() };
        if (manualUsername) {
          updateData.githubUsername = found.account.login;
        }

        let updatedUser;
        try {
          updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData
          });
        } catch (dbError) {
          console.error(`[GitHub Sync] DB Update Failed:`, dbError);
          // If update failed (e.g. username taken), just update the installation ID
          updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { githubInstallationId: found.id.toString() }
          });
        }

        res.status(200).json({
          success: true,
          error: `Linked your GitHub installation (${found.account.login}) and updated your profile!`,
          user: updatedUser,
          installation: found
        });
        return;
      }
    }

    // Phase 3: Cleanup and Failure
    console.log(`[GitHub Sync] No matching installation found.`);
    if (user.githubInstallationId) {
      await prisma.user.update({
        where: { id: userId },
        data: { githubInstallationId: null }
      });
    }

    // Return 200 with success: false to avoid console 404 errors
    res.status(200).json({
      success: false,
      error: manualUsername
        ? `We still couldn't find an installation for "${manualUsername}". Please verify the username or install the app first.`
        : "We couldn't find a GitHub installation for your account automatically. Please enter your GitHub username manually or click 'Connect GitHub'."
    });

  } catch (error: any) {
    console.error(`[GitHub Sync] FATAL ERROR:`, error);
    res.status(500).json({
      success: false,
      error: "An internal error occurred during sync: " + error.message
    });
  }
};

export const getProjectCommits = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId, branch, author, since, until, page, perPage } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ error: "No GitHub App installation found for this repository." });
      return;
    }

    if (!repoUrl || typeof repoUrl !== 'string') {
      res.status(400).json({ error: "Missing repository URL." });
      return;
    }

    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ error: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const commits = await getRepoCommits(installationId, owner as string, repo as string, {
      sha: branch as string,
      author: author as string,
      since: since as string,
      until: until as string
    }, Number(perPage) || 30, Number(page) || 1);

    res.status(200).json(commits);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ error: error.message || "Failed to fetch commit history." });
  }
};

export const getProjectBranches = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ error: "No GitHub App installation found for this repository." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ error: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const branches = await getRepoBranches(installationId, owner as string, repo as string);

    res.status(200).json(branches);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ error: error.message || "Failed to fetch branches." });
  }
};

export const getProjectCollaborators = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ error: "No GitHub App installation found for this repository." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ error: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const contributors = await getRepoCollaborators(installationId, owner as string, repo as string);

    res.status(200).json(contributors);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ error: error.message || "Failed to fetch collaborators." });
  }
};
export const getProjectContributorStats = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const { fallback } = req.query;
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ error: "No GitHub App installation found for this repository." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ error: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;

    // If not forcing fallback, try to get real stats first
    let stats = { status: 202, data: [] };
    if (fallback !== 'true') {
      stats = await getRepoContributorStats(installationId, owner as string, repo as string);

      // If we got real data (200 OK), return it immediately
      if (stats.status === 200 && Array.isArray(stats.data) && stats.data.length > 0) {
        res.status(200).json(stats.data);
        return;
      }

      // If GitHub is still compiling (202), return 202 unless we want to fallback
      if (stats.status === 202 && fallback !== 'true') {
        res.status(202).json([]);
        return;
      }
    }

    // Fallback logic (triggered if fallback=true, or if GitHub returned empty 200, or if we gave up on 202)
    console.log(`[GitHub Controller] Triggering fallback for ${owner}/${repo} (forced: ${fallback === 'true'})...`);

    try {
      const commitData = await getRepoCommits(installationId, owner as string, repo as string, {}, 100, 1);
      const collaborators = await getRepoCollaborators(installationId, owner as string, repo as string);

      const weeklyActivityByAuthor: Record<string, Record<number, number>> = {};
      
      commitData.commits.forEach((c: any) => {
        const login = c.author?.login;
        if (login) {
          if (!weeklyActivityByAuthor[login]) weeklyActivityByAuthor[login] = {};
          
          const commitDate = new Date(c.date || Date.now());
          // GitHub weeks in stats API start on Sunday midnight GMT
          commitDate.setUTCDate(commitDate.getUTCDate() - commitDate.getUTCDay());
          commitDate.setUTCHours(0, 0, 0, 0);
          
          const weekTimestamp = Math.floor(commitDate.getTime() / 1000);
          weeklyActivityByAuthor[login][weekTimestamp] = (weeklyActivityByAuthor[login][weekTimestamp] || 0) + 1;
        }
      });

      const fallbackStats = collaborators.map((collab: any) => {
        const login = collab.login;
        const total = collab.contributions || 0;
        
        const userWeeks = weeklyActivityByAuthor[login] || {};
        const weeksArray = Object.keys(userWeeks).map((timestampStr) => ({
          w: parseInt(timestampStr, 10),
          a: 0, 
          d: 0,
          c: userWeeks[parseInt(timestampStr, 10)]
        }));

        if (weeksArray.length === 0) {
          const now = new Date();
          now.setUTCDate(now.getUTCDate() - now.getUTCDay());
          now.setUTCHours(0, 0, 0, 0);
          weeksArray.push({
            w: Math.floor(now.getTime() / 1000),
            a: 0,
            d: 0,
            c: 0
          });
        }

        return {
          author: { login, avatar_url: collab.avatar },
          total: total,
          weeks: weeksArray.sort((w1, w2) => w1.w - w2.w)
        };
      }).filter((c: any) => c.total > 0);

      if (fallbackStats.length > 0) {
        res.status(200).json(fallbackStats);
        return;
      }
    } catch (fallbackError) {
      console.error("[GitHub Controller] Fallback generation failed:", fallbackError);
    }

    res.status(stats.status).json(stats.data);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message || "Failed to fetch contributor stats." });
  }
};
