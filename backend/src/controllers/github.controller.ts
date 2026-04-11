import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoBranches, getRepoCollaborators } from '../services/github.service.js';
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

  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const rawPrivateKey = process.env.GITHUB_PRIVATE_KEY || '';
    let privateKey = rawPrivateKey;
    if (rawPrivateKey && !rawPrivateKey.includes('\n')) {
      privateKey = rawPrivateKey.replace(/\\n/g, '\n');
    }

    const app = new App({
      appId: process.env.GITHUB_APP_ID as string,
      privateKey: privateKey,
    });

    const installations = await app.octokit.request("GET /app/installations");

    const firstInstallation = (installations.data as any[])[0];
    if (firstInstallation && firstInstallation.id) {
      const installationId = firstInstallation.id.toString();

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { githubInstallationId: installationId }
      });

      res.status(200).json({ message: "Successfully synced with GitHub!", user: updatedUser });
    } else {
      res.status(404).json({ message: "No GitHub App installation found. Please click Connect GitHub first." });
    }
  } catch (error) {
    console.error("Sync error:", error);
    res.status(500).json({ message: "Failed to sync with GitHub API." });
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
