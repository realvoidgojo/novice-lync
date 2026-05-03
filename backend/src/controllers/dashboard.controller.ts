import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoContributorStats, getRepoCommits } from '../services/github.service.js';

import { LRUCache } from 'lru-cache';

const statsCache = new LRUCache<string, any>({
  max: 100, // Maximum 100 users in cache
  ttl: 5 * 60 * 1000, // 5 minutes TTL
});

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
    if (cached) {
      res.json(cached);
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

    // 4. Parallelize GitHub API calls and Milestone Calculations
    const projectDataResults = await Promise.allSettled((userProjects as any[]).map(async (project) => {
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
      
      const incompleteSubTasks = milestones.reduce((sum: number, m: any) => sum + (m.subTasks?.filter((s: any) => !s.isCompleted).length || 0), 0);

      let projectCommits = 0;
      if (project.githubRepo) {
        try {
          const match = project.githubRepo.match(/github\.com\/([^/]+)\/([^/.]+)/);
          const installationId = project.team?.lead?.githubInstallationId || user.githubInstallationId;
          
          if (match && installationId) {
            const [, owner, repo] = match;
            if (owner && repo) {
              const stats = await getRepoContributorStats(installationId, owner, repo);
              
              if (stats.status === 200 && Array.isArray(stats.data)) {
                const userStats = stats.data.find((c: any) => 
                  c.author.login.toLowerCase() === user.githubUsername?.toLowerCase()
                );
                projectCommits = (userStats?.total || 0);
              } else {
                const userCommits = await getRepoCommits(installationId, owner, repo, { 
                  author: user.githubUsername || undefined
                }, 1);
                if (userCommits) {
                  projectCommits = userCommits.total;
                }
              }
            }
          }
        } catch (err: any) {
          if (err.status !== 404) console.error(`Failed to fetch commits for project ${project.id}:`, err.message);
        }
      }

      return {
        progress: {
          name: project.name || project.title,
          completed: progressValue,
          remaining: 100 - progressValue,
          total: 100,
          percentage: progressValue
        },
        pendingTasks: incompleteSubTasks,
        commits: projectCommits
      };
    }));

    // Aggregate results
    let pendingTasks = 0;
    let githubCommits = 0;
    const projectProgress: any[] = [];

    projectDataResults.forEach(result => {
      if (result.status === 'fulfilled') {
        pendingTasks += result.value.pendingTasks;
        githubCommits += result.value.commits;
        projectProgress.push(result.value.progress);
      }
    });

    const responseData = {
      connectedStudents,
      activeProjects: activeProjectsCount,
      pendingTasks,
      githubCommits,
      projectProgress
    };

    // Store in LRU Cache
    statsCache.set(userId, responseData);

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
