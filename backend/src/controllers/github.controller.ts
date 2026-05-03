import { Request, Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoBranches, getRepoCollaborators, getRepoContributorStats } from '../services/github.service.js';
import { App } from 'octokit';

const getInstallationIdForRepo = async (user: any, repoUrl: string, projectId?: string): Promise<string | null> => {
  const userId = user.id;
  const role = user.role;
  let project = null;

  // Primary lookup: by Project ID (most accurate)
  if (projectId) {
    project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { team: { include: { lead: true, members: true } } }
    });
  }

  // Secondary lookup: by Repo URL (if Project ID is missing or not found)
  if (!project && repoUrl) {
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    
    if (match) {
      const [, owner, repo] = match;
      if (!repo) return null;
      const cleanRepo = repo.replace(/\.git$/, '');
      
      project = await prisma.project.findFirst({
        where: { 
          githubRepo: {
            contains: `${owner}/${cleanRepo}`,
            mode: 'insensitive'
          }
        },
        orderBy: { createdAt: 'desc' },
        include: { team: { include: { lead: true, members: true } } }
      });
    }
  }

  if (project?.team?.lead?.githubInstallationId) {
    // Authorized if: Lead, Mentor, Accepted Member, or Admin
    const isAuthorized = 
      role === 'ADMIN' || 
      role === 'INSTITUTION' ||
      project.team.leadId === userId || 
      project.team.mentorId === userId || 
      project.team.members.some((m: any) => m.userId === userId && m.status === 'ACCEPTED');

    if (isAuthorized) return project.team.lead.githubInstallationId;
  }
  
  return null;
};

export const handleGithubCallback = async (req: Request, res: Response) => {
  const { installation_id, setup_action, code, state } = req.query;
  const frontendUrl = process.env.FRONTEND_URL || 'https://lync-spark-connect.vercel.app';
  const fallbackFrontendUrl = 'http://localhost:5173';

  // Try to use the production URL if available, otherwise localhost
  const returnUrl = frontendUrl !== 'http://localhost:8080' && !frontendUrl.includes('localhost')
    ? frontendUrl
    : fallbackFrontendUrl;

  try {
    // If this was initiated from the student wizard (standard OAuth flow)
    // The state contains the exact frontend origin (localhost or vercel) so we redirect perfectly back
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
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { githubInstallationId: installationId.toString() },
    });

    res.status(200).json({ message: "GitHub installation saved.", user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to save installation." });
  }
};

export const deleteGithubInstallation = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { githubInstallationId: null },
    });

    res.status(200).json({ message: "GitHub installation removed.", user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to remove installation." });
  }
};

export const getStudentInsights = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query; // Expecting something like https://github.com/owner/repo
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);

    if (!installationId) {
      res.status(400).json({ message: "No GitHub App installation found for this repository." });
      return;
    }

    if (!repoUrl || typeof repoUrl !== 'string') {
      res.status(400).json({ message: "Missing repository URL." });
      return;
    }

    // Extract owner and repo from URL
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const insights = await getRepoInsights(installationId, owner as string, repo as string);

    res.status(200).json(insights);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ message: error.message || "Failed to fetch insights." });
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
    res.status(401).json({ message: "Unauthorized" });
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
      res.status(404).json({ message: "User not found" });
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
          message: "GitHub App connection verified and synced successfully.", 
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
          message: `Linked your GitHub installation (${found.account.login}) and updated your profile!`, 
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
      message: manualUsername 
        ? `We still couldn't find an installation for "${manualUsername}". Please verify the username or install the app first.`
        : "We couldn't find a GitHub installation for your account automatically. Please enter your GitHub username manually or click 'Connect GitHub'." 
    });

  } catch (error: any) {
    console.error(`[GitHub Sync] FATAL ERROR:`, error);
    res.status(500).json({ 
      success: false,
      message: "An internal error occurred during sync: " + error.message 
    });
  }
};

export const getProjectCommits = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId, branch, author, since, until, page, perPage } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ message: "No GitHub App installation found for this repository." });
      return;
    }

    if (!repoUrl || typeof repoUrl !== 'string') {
      res.status(400).json({ message: "Missing repository URL." });
      return;
    }

    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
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
    res.status(500).json({ message: error.message || "Failed to fetch commit history." });
  }
};

export const getProjectBranches = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ message: "No GitHub App installation found for this repository." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const branches = await getRepoBranches(installationId, owner as string, repo as string);

    res.status(200).json(branches);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ message: error.message || "Failed to fetch branches." });
  }
};

export const getProjectCollaborators = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ message: "No GitHub App installation found for this repository." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const contributors = await getRepoCollaborators(installationId, owner as string, repo as string);

    res.status(200).json(contributors);
  } catch (error: any) {
    if (error.status !== 404) console.error(error.message);
    res.status(500).json({ message: error.message || "Failed to fetch collaborators." });
  }
};
export const getProjectContributorStats = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl, projectId } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const installationId = await getInstallationIdForRepo((req as any).user, repoUrl as string, projectId as string);
    if (!installationId) {
      res.status(400).json({ message: "No GitHub App installation found for this repository." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const stats = await getRepoContributorStats(installationId, owner as string, repo as string);

    // Forward the status code from GitHub (e.g., 202)
    res.status(stats.status).json(stats.data);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || "Failed to fetch contributor stats." });
  }
};
