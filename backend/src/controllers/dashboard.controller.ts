import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoContributorStats, getRepoCommits } from '../services/github.service.js';

export const getStats = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, githubUsername: true, githubInstallationId: true }
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // 1. Connected Students (Accepted Friends count only)
    const connectedStudents = await prisma.connectionRequest.count({
      where: {
        status: 'ACCEPTED',
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ]
      }
    });

    // 2. Find projects the user is involved in
    const userProjects = await prisma.project.findMany({
      where: {
        OR: [
          { team: { leadId: userId } },
          { team: { members: { some: { userId: userId, status: 'ACCEPTED' } } } }
        ]
      },
      include: {
        team: {
          include: {
            lead: true
          }
        }
      }
    });

    // 3. Filter for Active count based on user's projects
    const activeProjectsCount = userProjects.filter((p: any) => p.status !== 'Completed').length;

    let pendingTasks = 0;
    let githubCommits = 0;
    const projectProgress = [];

    for (const project of userProjects) {
      const analytics = (project.analytics as any) || {};
      const tasks = analytics.tasks || [];
      
      // Calculate Pending Tasks assigned to user (match by Name or GitHub handle)
      const userPendingTasks = tasks.filter((t: any) => 
        (t.assignee === user.fullName || (user.githubUsername && t.assignee === user.githubUsername)) && 
        t.status !== 'Done'
      ).length;
      pendingTasks += userPendingTasks;

      // Calculate Project Progress
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter((t: any) => t.status === 'Done').length;
      
      projectProgress.push({
        name: (project as any).name || project.title,
        completed: completedTasks,
        remaining: totalTasks > 0 ? (totalTasks - completedTasks) : 0,
        total: totalTasks,
        percentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
      });

      // Calculate GitHub Commits (aggregated from linked projects)
      if (project.githubRepo) {
        try {
          const match = project.githubRepo.match(/github\.com\/([^/]+)\/([^/.]+)/);
          const installationId = project.team.lead.githubInstallationId || user.githubInstallationId;
          
          if (match && installationId) {
            const [, owner, repo] = match;
            if (owner && repo) {
              // Prioritize Contributor Stats to match GitHub's "Contribution" graph (excludes merges)
              const stats = await getRepoContributorStats(installationId, owner, repo);
              
              if (stats.status === 200 && Array.isArray(stats.data)) {
                const userStats = stats.data.find((c: any) => 
                  c.author.login.toLowerCase() === user.githubUsername?.toLowerCase()
                );
                githubCommits += (userStats?.total || 0);
              } else {
                // If stats are still compiling, we fetch the commit list but 
                // we'll try to get the most accurate count possible.
                // For now, we use the total count but note that it might include merges.
                const userCommits = await getRepoCommits(installationId, owner, repo, { 
                  author: user.githubUsername || undefined
                }, 1);
                if (userCommits) {
                  githubCommits += userCommits.total;
                }
              }
            }
          }
        } catch (err: any) {
          if (err.status !== 404) console.error(`Failed to fetch commits for project ${project.id}:`, err.message);
        }
      }
    }

    res.json({
      connectedStudents,
      activeProjects: activeProjectsCount,
      pendingTasks,
      githubCommits,
      projectProgress
    });
  } catch (error) {
    console.error('Dashboard Stats Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getActivity = async (req: Request, res: Response): Promise<void> => {
  // Generate some mock activity for the calendar using past 60 days
  const activityData = [];
  for (let i = 0; i < 60; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    activityData.push({
      date: d.toISOString().split('T')[0],
      count: Math.floor(Math.random() * 10)
    });
  }
  
  res.json(activityData);
};

