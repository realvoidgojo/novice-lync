import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoBranches, getRepoCollaborators, getRepoContributorStats } from '../services/github.service.js';
import { App } from 'octokit';

export const handleGithubCallback = async (req: Request, res: Response) => {
  const { installation_id, setup_action } = req.query;
  const frontendUrl = process.env.FRONTEND_URL || 'https://lync-spark-connect.vercel.app';
  const fallbackFrontendUrl = 'http://localhost:8080';

  // Try to use the production URL if available, otherwise localhost
  const returnUrl = frontendUrl !== 'http://localhost:8080' && !frontendUrl.includes('localhost')
    ? frontendUrl
    : fallbackFrontendUrl;

  try {
    // In a real scenario, you might pass a state parameter securely tracking the student ID
    // Since we don't have that directly from the GitHub callback if we just redirect,
    // a common pattern is having them login or track the state.
    // For now, assuming the student is authenticated in the dashboard, we would normally use a bearer token.
    // BUT the callback is a browser redirect!
    // Since we don't have the user token easily in a redirect callback (unless passed via 'state'),
    // we'll redirect back with the installation_id, and have the frontend send an API call to save it!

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
  const { repoUrl } = req.query; // Expecting something like https://github.com/owner/repo
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    // Find the user to get their installation ID
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.githubInstallationId) {
      res.status(400).json({ message: "Please connect your GitHub account first." });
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
    const insights = await getRepoInsights(user.githubInstallationId as string, owner as string, repo as string);

    res.status(200).json(insights);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || "Failed to fetch insights." });
  }
};

export const handleGithubWebhook = async (req: Request, res: Response): Promise<void> => {
  const event = req.headers['x-github-event'];
  const action = req.body.action;

  try {
    // Listen for uninstall event from GitHub
    if (event === 'installation' && action === 'deleted') {
      const installationId = req.body.installation?.id?.toString();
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

    // Phase 1: Try validating existing ID
    if (installationId) {
      try {
        console.log(`[GitHub Sync] Validating existing installation ID: ${installationId}`);
        const installationResponse = await app.octokit.request("GET /app/installations/{installation_id}", {
          installation_id: Number(installationId),
        });
        
        console.log(`[GitHub Sync] Success: Existing installation found.`);
        res.status(200).json({ 
          success: true,
          message: "GitHub App connection verified and synced successfully.", 
          user,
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
      .flatMap(tm => tm.team.projects)
      .map(p => p.repository)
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
        
        // Update githubUsername if we found it via manual search or it was missing
        const updateData: any = { githubInstallationId: found.id.toString() };
        if (manualUsername || !user.githubUsername) {
          updateData.githubUsername = found.account.login;
        }

        const updatedUser = await prisma.user.update({
          where: { id: userId },
          data: updateData
        });
        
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
  const { repoUrl, branch, author, since, until } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.githubInstallationId) {
      res.status(400).json({ message: "Please connect your GitHub account first." });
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
    const commits = await getRepoCommits(user.githubInstallationId as string, owner as string, repo as string, {
      sha: branch as string,
      author: author as string,
      since: since as string,
      until: until as string
    });

    res.status(200).json(commits);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || "Failed to fetch commit history." });
  }
};

export const getProjectBranches = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.githubInstallationId) {
      res.status(400).json({ message: "Please connect your GitHub account first." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const branches = await getRepoBranches(user.githubInstallationId as string, owner as string, repo as string);

    res.status(200).json(branches);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || "Failed to fetch branches." });
  }
};

export const getProjectCollaborators = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.githubInstallationId) {
      res.status(400).json({ message: "Please connect your GitHub account first." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const contributors = await getRepoCollaborators(user.githubInstallationId as string, owner as string, repo as string);

    res.status(200).json(contributors);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || "Failed to fetch collaborators." });
  }
};
export const getProjectContributorStats = async (req: Request, res: Response): Promise<void> => {
  const { repoUrl } = req.query;
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.githubInstallationId) {
      res.status(400).json({ message: "Please connect your GitHub account first." });
      return;
    }

    const match = repoUrl?.toString().match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ message: "Invalid GitHub URL." });
      return;
    }

    const [, owner, repo] = match;
    const stats = await getRepoContributorStats(user.githubInstallationId as string, owner as string, repo as string);

    // Forward the status code from GitHub (e.g., 202)
    res.status(stats.status).json(stats.data);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || "Failed to fetch contributor stats." });
  }
};
