import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoContributorStats, getRepoCommits } from '../services/github.service.js';

const statsCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

export const clearDashboardCache = (userId?: string) => {
  if (userId) {
    statsCache.delete(userId);
  } else {
    statsCache.clear();
  }
};

export const getStats = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;

    const cached = statsCache.get(userId);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
      res.json(cached.data);
      return;
    }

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
        },
        milestones: {
          include: {
            subTasks: true
          }
        }
      }
    });

    // 3. Filter for Active count based on user's projects
    const activeProjectsCount = (userProjects as any[]).filter((p: any) => p.status !== 'Completed').length;

    let pendingTasks = 0;
    let githubCommits = 0;
    const projectProgress = [];

    for (const project of (userProjects as any[])) {
      // Calculate Project Progress from Milestones/SubMilestones
      const milestones = project.milestones || [];
      const totalSubTasks = milestones.reduce((sum: number, m: any) => sum + (m.subTasks?.length || 0), 0);
      const completedSubTasks = milestones.reduce((sum: number, m: any) => sum + (m.subTasks?.filter((s: any) => s.isCompleted).length || 0), 0);

      let progressValue = 0;
      if (totalSubTasks > 0) {
        progressValue = Math.round((completedSubTasks / totalSubTasks) * 100);
      } else if (milestones.length > 0) {
        const completedMilestones = milestones.filter((m: any) => m.isCompleted).length;
        progressValue = Math.round((completedMilestones / milestones.length) * 100);
      }
      
      // Calculate Pending SubMilestones as "Pending Tasks"
      const incompleteSubTasks = milestones.reduce((sum: number, m: any) => sum + (m.subTasks?.filter((s: any) => !s.isCompleted).length || 0), 0);
      pendingTasks += incompleteSubTasks;

      projectProgress.push({
        name: project.name || project.title,
        completed: progressValue,
        remaining: 100 - progressValue,
        total: 100,
        percentage: progressValue
      });

      // Calculate GitHub Commits (aggregated from linked projects)
      if (project.githubRepo) {
        try {
          const match = project.githubRepo.match(/github\.com\/([^/]+)\/([^/.]+)/);
          const installationId = project.team?.lead?.githubInstallationId || user.githubInstallationId;
          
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

    const responseData = {
      connectedStudents,
      activeProjects: activeProjectsCount,
      pendingTasks,
      githubCommits,
      projectProgress
    };

    // Store in Cache
    statsCache.set(userId, { data: responseData, timestamp: Date.now() });

    res.json(responseData);
  } catch (error) {
    console.error('Dashboard Stats Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getActivity = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;
    
    // Fetch all project activities/updates for this user over the last 60 days
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    // We'll count completed milestones/submilestones as "activity" for now
    // plus any GitHub activity we can find in the project logs if they existed.
    // However, since we don't have a centralized 'Activity' table yet, 
    // we'll aggregate from project updates.
    
    const milestones = await prisma.milestone.findMany({
      where: {
        project: {
          OR: [
            { team: { leadId: userId } },
            { team: { members: { some: { userId: userId, status: 'ACCEPTED' } } } }
          ]
        },
        isCompleted: true,
        updatedAt: { gte: sixtyDaysAgo }
      },
      select: { updatedAt: true }
    });

    const subMilestones = await prisma.subMilestone.findMany({
      where: {
        milestone: {
          project: {
            OR: [
              { team: { leadId: userId } },
              { team: { members: { some: { userId: userId, status: 'ACCEPTED' } } } }
            ]
          }
        },
        isCompleted: true,
        updatedAt: { gte: sixtyDaysAgo }
      },
      select: { updatedAt: true }
    });

    const activityGroups: Record<string, number> = {};
    
    // Initialize last 60 days with 0
    for (let i = 0; i < 60; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      if (dateKey) {
        activityGroups[dateKey] = 0;
      }
    }

    milestones.forEach(m => {
      if (m.updatedAt) {
        const dateKey = m.updatedAt.toISOString().split('T')[0];
        if (dateKey && activityGroups[dateKey] !== undefined) {
          activityGroups[dateKey]++;
        }
      }
    });

    subMilestones.forEach(s => {
      if (s.updatedAt) {
        const dateKey = s.updatedAt.toISOString().split('T')[0];
        if (dateKey && activityGroups[dateKey] !== undefined) {
          activityGroups[dateKey]++;
        }
      }
    });

    const activityData = Object.entries(activityGroups).map(([date, count]) => ({
      date,
      count
    })).sort((a, b) => a.date.localeCompare(b.date));
    
    res.json(activityData);
  } catch (error) {
    console.error('Activity Fetch Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
