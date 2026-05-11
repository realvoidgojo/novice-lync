import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoContributorStats, getRepoCommits } from '../services/github.service.js';
import { calculateProjectProgress } from '../utils/progress.js';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

export const clearDashboardCache = async (userId?: string) => {
  try {
    if (userId) {
      await redis.del(`dashboard-stats:${userId}`);
    }
  } catch (error) {
    console.error(`[Dashboard Cache] Error clearing cache: ${error}`);
  }
};

export const getStats = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;

    const cacheKey = `dashboard-stats:${userId}`;
    /* Temporarily bypassing cache to show fresh stats 
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        console.log(`[Dashboard Stats] Cache HIT for user ${userId}`);
        res.json(cached);
        return;
      }
      console.log(`[Dashboard Stats] Cache MISS for user ${userId}`);
    } catch (error) {
      console.warn(`[Dashboard Cache] Redis get error: ${error}`);
    }
    */

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, role: true, githubUsername: true, githubInstallationId: true }
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    console.log(`[Dashboard Stats] User: ${user.fullName}, Role: ${user.role}`);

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
    let projectWhere: any = {};

    if (user.role === 'ADMIN' || user.role === 'INSTITUTION' || user.role === 'STAFF') {
      projectWhere = {};
    } else {
      // Be very permissive: if you are lead, mentor, or any member (even pending), it's your project
      projectWhere = {
        OR: [
          { team: { leadId: userId } },
          { team: { mentorId: userId } },
          { team: { members: { some: { userId: userId } } } }
        ]
      };
    }

    const userProjects = await prisma.project.findMany({
      where: projectWhere,
      include: {
        team: true,
        milestones: { include: { subTasks: true } }
      }
    });

    console.log(`[Dashboard Stats] Found ${userProjects.length} projects for user ${user.fullName}`);
    userProjects.forEach(p => console.log(` - Project: "${p.title}", Type: "${p.type}", TeamType: "${p.team?.type}", Status: "${p.status}"`));

    // 3. Filter for Active count based on user's projects
    // Including all projects the user is part of to avoid missing "Completed" ones that still have tasks
    const activeProjectsCount = userProjects.length;
    
    // Support both ACADEMIC and any other hackathon-related types, check both Project and Team type
    const academicProjectsCount = userProjects.filter((p: any) => {
      const typeStr = (p.type || p.team?.type || "").toString().toUpperCase();
      return typeStr === 'ACADEMIC';
    }).length;

    const tempProjectsCount = userProjects.filter((p: any) => {
      const typeStr = (p.type || p.team?.type || "").toString().toUpperCase();
      return typeStr === 'TEMPORARY' || typeStr === 'HACKATHON';
    }).length;

    // 4. Parallelize GitHub API calls and Milestone Calculations
    const projectDataResults = await Promise.allSettled((userProjects as any[]).map(async (project) => {
      const progressValue = calculateProjectProgress(project.milestones);
      
      // Calculate pending tasks from Kanban board (analytics.tasks) assigned to user
      let kanbanPendingTasks = 0;
      if (project.analytics && typeof project.analytics === 'object') {
        const tasks = (project.analytics as any).tasks;
        if (Array.isArray(tasks)) {
          const userTasks = tasks.filter((t: any) => {
            const isNotDone = t.status !== 'Done';
            const assignee = (t.assignee || "").trim().toLowerCase();
            const userName = (user.fullName || "").trim().toLowerCase();
            const isAssigned = assignee === userName;
            
            if (isNotDone && assignee && userName) {
               console.log(`[Dashboard Stats] Task: "${t.name}", Assignee: "${assignee}", User: "${userName}", Match: ${isAssigned}`);
            }
            return isNotDone && isAssigned;
          });
          kanbanPendingTasks = userTasks.length;
          console.log(`[Dashboard Stats] Project ${project.title}: ${kanbanPendingTasks} kanban tasks for ${user.fullName}`);
        }
      }

      // Legacy sub-milestones (might still be used for overall progress)
      const incompleteSubTasks = (project.milestones || []).reduce((sum: number, m: any) => sum + (m.subTasks?.filter((s: any) => !s.isCompleted).length || 0), 0);
      
      if (kanbanPendingTasks > 0 || incompleteSubTasks > 0) {
        console.log(`[Dashboard Stats] Project ${project.title}: ${kanbanPendingTasks} kanban, ${incompleteSubTasks} subtasks`);
      }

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
        pendingTasks: kanbanPendingTasks + incompleteSubTasks,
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
      academicProjects: academicProjectsCount,
      tempProjects: tempProjectsCount,
      pendingTasks,
      githubCommits,
      projectProgress
    };

    // Store in Redis Cache (5 minutes TTL)
    try {
      await redis.set(cacheKey, responseData, { ex: 300 });
    } catch (error) {
      console.warn(`[Dashboard Cache] Redis set error: ${error}`);
    }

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
