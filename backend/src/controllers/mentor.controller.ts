import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoContributorStats } from '../services/github.service.js';
import { startOfWeek, endOfWeek, subWeeks, format, subMonths, startOfMonth } from 'date-fns';
import { calculateProjectProgress } from '../utils/progress.js';

export const getMentees = async (req: any, res: Response): Promise<void> => {
  try {
    const mentorId = req.user.id;
    const teams = await prisma.team.findMany({
      where: { mentorId },
      include: {
        projects: {
          include: {
            milestones: {
              include: {
                subTasks: true
              }
            }
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                avatar: true,
                primaryRole: true,
                interestedDomain: true
              }
            }
          }
        }
      }
    });

    const teamsWithAccurateProgress = teams.map(team => {
      if (!team.projects) return team;

      const project = team.projects;
      const progress = calculateProjectProgress(project.milestones);

      let status = project.status;
      if (progress === 100) {
        status = "Completed";
      } else if (progress > 0) {
        status = "In Progress";
      }

      return {
        ...team,
        projects: {
          ...project,
          progress,
          status
        }
      };
    });

    res.json(teamsWithAccurateProgress);
  } catch (error) {
    console.error('Get mentees error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const submitReview = async (req: any, res: Response): Promise<void> => {
  try {
    const mentorId = req.user.id;
    const { teamId } = req.params;
    const { content, rating } = req.body;

    if (!content) {
      res.status(400).json({ error: 'Review content is required' });
      return;
    }

    const review = await prisma.mentorReview.create({
      data: {
        mentorId,
        teamId,
        content,
        rating: rating ? parseInt(rating) : null
      }
    });

    res.status(201).json(review);
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getMentorAnalytics = async (req: any, res: Response): Promise<void> => {
  try {
    const mentorId = req.user.id;
    
    const teams = await prisma.team.findMany({
      where: { mentorId },
      include: {
        projects: {
          include: {
            milestones: {
              include: {
                subTasks: true
              }
            }
          }
        },
        mentorReviews: true,
        members: true
      }
    });

    const totalTeams = teams.length;

    const teamsWithProgress = teams.map(t => {
      if (!t.projects) return { ...t, calculatedProgress: 0 };
      const progress = calculateProjectProgress(t.projects.milestones);
      return { ...t, calculatedProgress: progress };
    });

    const activeProjects = teamsWithProgress.filter(t => t.projects && t.projects.status !== 'Completed').length;
    const completedProjects = teamsWithProgress.filter(t => t.projects && t.projects.status === 'Completed').length;
    const totalReviews = teams.reduce((acc, t) => acc + t.mentorReviews.length, 0);

    const pendingReviews = await prisma.weeklyLog.count({
      where: {
        team: {
          mentorId,
          projects: {
            status: { not: 'Completed' }
          }
        },
        OR: [
          { notes: null },
          { notes: "" }
        ],
        summary: { not: null }
      }
    });

    const allRatings = teams.flatMap(t => t.mentorReviews.map(r => r.rating).filter(r => r !== null) as number[]);
    const studentSatisfaction = allRatings.length > 0 
      ? Number((allRatings.reduce((acc, curr) => acc + curr, 0) / allRatings.length).toFixed(1))
      : 5.0;

    const allMembers = teams.flatMap(t => t.members);
    const acceptedMembers = allMembers.filter(m => m.status === 'ACCEPTED').length;
    const retentionRate = allMembers.length > 0 
      ? Math.round((acceptedMembers / allMembers.length) * 100) 
      : 100;

    const teamPerformance = teamsWithProgress.map(t => ({
      name: t.name,
      score: t.calculatedProgress
    }));

    const averageProgress = teamsWithProgress.reduce((acc, t) => acc + t.calculatedProgress, 0) / (totalTeams || 1);

    const now = new Date();
    const sixMonthsAgo = subMonths(now, 6);
    
    const snapshots = await prisma.progressSnapshot.findMany({
      where: {
        project: {
          team: { mentorId }
        },
        recordedAt: { gte: sixMonthsAgo }
      },
      orderBy: { recordedAt: 'asc' }
    });

    const monthlyProgress = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i);
      const monthStart = startOfMonth(d);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const monthName = months[d.getMonth()];
      
      const monthSnapshots = snapshots.filter((s: any) => 
        s.recordedAt >= monthStart && s.recordedAt <= monthEnd
      );

      let avgProg = 0;
      if (monthSnapshots.length > 0) {
        avgProg = Math.round(monthSnapshots.reduce((acc: number, s: any) => acc + s.progress, 0) / monthSnapshots.length);
      } else if (i === 0) {
        avgProg = Math.round(averageProgress);
      } else {
        avgProg = Math.max(0, Math.round(averageProgress - (i * 10)));
      }

      monthlyProgress.push({
        name: monthName,
        progress: avgProg
      });
    }

    res.json({
      totalTeams,
      activeProjects,
      completedProjects,
      totalReviews,
      pendingReviews,
      averageProgress: Math.round(averageProgress),
      teamPerformance,
      monthlyProgress,
      retentionRate,
      studentSatisfaction,
    });
  } catch (error) {
    console.error('Get mentor analytics error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getMentorRecommendations = async (req: any, res: Response): Promise<void> => {
  try {
    const mentorId = req.user.id;
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId }
    });

    if (!mentor) {
      res.status(404).json({ error: 'Mentor not found' });
      return;
    }

    const students = await prisma.user.findMany({
      where: {
        role: 'STUDENT',
        OR: mentor.expertise.map(exp => ({
          interestedDomain: {
            contains: exp,
            mode: 'insensitive'
          }
        }))
      },
      take: 10,
      select: {
        id: true,
        fullName: true,
        avatar: true,
        interestedDomain: true,
        primarySkill: true,
        year: true
      }
    });

    res.json(students);
  } catch (error) {
    console.error('Get mentor recommendations error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getTeamProjectOverview = async (req: any, res: Response): Promise<void> => {
  try {
    const { teamId } = req.params;
    
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        projects: {
          include: {
            milestones: {
              include: {
                subTasks: true
              }
            }
          }
        },
        members: {
          include: {
            user: true
          }
        },
        lead: true
      }
    });

    if (!team || !team.projects) {
      res.status(404).json({ error: 'Team or project not found' });
      return;
    }

    const repoUrl = team.projects.githubRepo;
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    
    const installationId = team.lead.githubInstallationId;

    if (!installationId || !match) {
      res.json({
        githubConnected: false,
        insights: null,
        contributions: team.members.map(m => ({
          name: m.user.fullName,
          username: m.user.githubUsername,
          commits: 0,
          percentage: 0,
          isActive: false
        })),
        milestones: team.projects.milestones,
        members: team.members.map(m => ({
          name: m.user.fullName,
          username: m.user.githubUsername,
          isActive: false
        }))
      });
      return;
    }

    const owner = match[1]!;
    const repo = match[2]!;

    const [insights, contributorStats] = await Promise.all([
      getRepoInsights(installationId, owner, repo),
      getRepoContributorStats(installationId, owner, repo)
    ]);

    const statsData = Array.isArray(contributorStats.data) ? contributorStats.data as any[] : [];
    
    // Calculate total LOC (Lines of Code) for all members across the repo
    const totalLoc = statsData.reduce((sum: number, ghUser: any) => {
      const a = ghUser?.weeks?.reduce((s: number, w: any) => s + (w.a || 0), 0) || 0;
      const d = ghUser?.weeks?.reduce((s: number, w: any) => s + (w.d || 0), 0) || 0;
      return sum + a + d;
    }, 0);
    
    const contributions = team.members.map(member => {
      const userStats = statsData.find(s => s.author?.login?.toLowerCase() === member.user.githubUsername?.toLowerCase());
      
      const additions = userStats?.weeks?.reduce((sum: number, w: any) => sum + (w.a || 0), 0) || 0;
      const deletions = userStats?.weeks?.reduce((sum: number, w: any) => sum + (w.d || 0), 0) || 0;
      const loc = additions + deletions;
      
      return {
        name: member.user.fullName,
        username: member.user.githubUsername,
        commits: userStats?.total || 0,
        percentage: totalLoc > 0 ? Math.round((loc / totalLoc) * 100) : 0,
        isActive: (userStats?.total || 0) > 0
      };
    });

    res.json({
      githubConnected: true,
      insights,
      contributions,
      milestones: team.projects.milestones, 
      members: contributions
    });
  } catch (error) {
    console.error('Get team project overview error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getWeeklyLogs = async (req: any, res: Response): Promise<void> => {
  try {
    const { teamId } = req.params;
    
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        projects: true,
        lead: true,
        weeklyLogs: {
          orderBy: { weekStart: 'desc' }
        }
      }
    });

    if (!team || !team.projects) {
      res.status(404).json({ error: 'Team or project not found' });
      return;
    }

    const repoUrl = team.projects.githubRepo;
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    const installationId = team.lead.githubInstallationId;

    if (!installationId || !match) {
      res.json({
        githubConnected: false,
        logs: team.weeklyLogs
      });
      return;
    }

    const owner = match[1]!;
    const repo = match[2]!;

    const { startOfWeek, subWeeks, differenceInWeeks, format, endOfWeek } = await import('date-fns');
    const { getRepoCommits, getRepoInfo } = await import('../services/github.service.js');

    // Dynamic week generation: Start from the project's start date, the repo's creation date, or our record's creation date
    let projectStartDate = team.projects.startDate;
    if (!projectStartDate) {
      try {
        const repoInfo = await getRepoInfo(installationId, owner, repo);
        projectStartDate = new Date(repoInfo.created_at);
      } catch (e) {
        projectStartDate = team.projects.createdAt;
      }
    }

    const currentWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    const projectWeekStart = startOfWeek(new Date(projectStartDate!), { weekStartsOn: 1 });
    
    // Calculate total weeks since project started. Capped at 156 weeks (3 years) for extreme safety.
    const totalWeeks = Math.min(Math.max(differenceInWeeks(currentWeekStart, projectWeekStart), 0), 156);
    const weekOffsets = Array.from({ length: totalWeeks + 1 }, (_, i) => i);

    const logPromises = weekOffsets.map(async (i) => {
      const weekDate = subWeeks(new Date(), i);
      const tempStart = startOfWeek(weekDate, { weekStartsOn: 1 });
      const weekStart = new Date(Date.UTC(tempStart.getFullYear(), tempStart.getMonth(), tempStart.getDate()));
      const weekStartStr = format(tempStart, 'yyyy-MM-dd');

      let log = (team.weeklyLogs as any[]).find(l => 
        format(new Date(l.weekStart), 'yyyy-MM-dd') === weekStartStr
      );

      const isCurrentWeek = weekStartStr === format(currentWeekStart, 'yyyy-MM-dd');
      
      const isStaleLog = (l: any) => {
        if (!l) return true;
        const s = l.summary || "";
        const isFailed = s.includes("Summary generation failed") || s.includes("Failed to fetch activity from GitHub.");
        const isFallback = s.includes("Auto-generated fallback due to AI service unavailability");
        const isTruncated = /[,]\s*$/.test(s.trim()) || /\s(and|with|or|the|including)\s*$/i.test(s.trim()) || (s.length > 0 && !/[.!?]$/.test(s.trim()));
        return isFailed || isFallback || isTruncated;
      };

      if (!log || isStaleLog(log) || isCurrentWeek) {
        try {
          const weekEnd = endOfWeek(weekDate, { weekStartsOn: 1 });
          const since = new Date(weekStart.getTime() - (6 * 60 * 60 * 1000)).toISOString();
          const until = weekEnd.toISOString();
          
          const commitData = await getRepoCommits(installationId, owner, repo, { since, until });
          const commits = commitData.commits;

          if (commits.length > 0) {
            const commitsByMember: Record<string, number> = {};
            commits.forEach((c: any) => {
              const author = (c.author?.login || c.author?.name || 'Unknown').trim();
              commitsByMember[author] = (commitsByMember[author] || 0) + 1;
            });

            let existingSummary = log ? log.summary : null;
            if (existingSummary && existingSummary.includes("Auto-generated fallback due to AI service unavailability")) {
              existingSummary = null;
            }

            return await prisma.weeklyLog.upsert({
              where: { teamId_weekStart: { teamId, weekStart } },
              update: { summary: existingSummary, commits: commitsByMember as any, updatedAt: new Date() },
              create: { teamId, weekStart, summary: existingSummary, commits: commitsByMember as any, notes: "" }
            });
          } else {
            // If no commits, only return the log if it already exists and has notes/content
            // This "ignores" empty weeks while preserving historical reviews
            if (log && (log.notes || log.summary)) {
              return log;
            }
            return null;
          }
        } catch (error: any) {
           console.error(`[Weekly Logs] Sync error for week ${weekStartStr}:`, error.message);
        }
      }
      
      // If it's an existing log with no commits and no notes, we might want to filter it out here too
      if (log && Object.keys(log.commits || {}).length === 0 && !log.notes) {
        return null;
      }

      return log;
    });

    const results = await Promise.allSettled(logPromises);
    const logs = results.map(r => r.status === 'fulfilled' ? r.value : null).filter(Boolean);

    res.json({
      githubConnected: true,
      logs
    });
  } catch (error) {
    console.error('Get weekly logs error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateWeeklyLogNote = async (req: any, res: Response): Promise<void> => {
  try {
    const { logId } = req.params;
    const { notes, isStarred } = req.body;

    const dataToUpdate: any = {};
    if (notes !== undefined) dataToUpdate.notes = notes;
    if (isStarred !== undefined) dataToUpdate.isStarred = isStarred;

    const log = await prisma.weeklyLog.update({
      where: { id: logId },
      data: dataToUpdate
    });

    res.json(log);
  } catch (error) {
    console.error('Update weekly log note error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const generateWeeklySummaryForTeam = async (req: any, res: Response) => {
  try {
    const { teamId } = req.params;
    const { weekStart } = req.body;
    
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { lead: true, projects: true }
    });

    if (!team || !team.projects) {
      return res.status(404).json({ error: 'Team or project not found' });
    }
    
    const repoUrl = team.projects.githubRepo;
    const match = repoUrl?.match(/github\.com\/([^/]+)\/([^/.]+)/);
    const installationId = team.lead.githubInstallationId;

    if (!installationId || !match) {
      return res.status(400).json({ error: 'GitHub is not connected' });
    }

    const owner = match[1]!;
    const repo = match[2]!;

    const { endOfWeek } = await import('date-fns');
    const targetWeekStart = new Date(weekStart);
    const weekEnd = endOfWeek(targetWeekStart, { weekStartsOn: 1 });
    const since = new Date(targetWeekStart.getTime() - (6 * 60 * 60 * 1000)).toISOString();
    const until = weekEnd.toISOString();
    
    const { getRepoCommits } = await import('../services/github.service.js');
    const commitData = await getRepoCommits(installationId, owner, repo, { since, until });
    const commits = commitData.commits;

    if (commits.length === 0) {
      return res.status(400).json({ error: 'No commits found for this week' });
    }

    const { generateWeeklySummary } = await import('../services/ai.service.js');
    try {
      const summary = await generateWeeklySummary(commits);
      
      const commitsByMember: Record<string, number> = {};
      commits.forEach((c: any) => {
        const author = (c.author?.login || c.author?.name || 'Unknown').trim();
        commitsByMember[author] = (commitsByMember[author] || 0) + 1;
      });

      const updatedLog = await prisma.weeklyLog.upsert({
        where: { teamId_weekStart: { teamId, weekStart: targetWeekStart } },
        update: { summary, commits: commitsByMember as any, updatedAt: new Date() },
        create: { teamId, weekStart: targetWeekStart, summary, commits: commitsByMember as any, notes: "" }
      });

      res.json(updatedLog);
    } catch (error: any) {
      throw error;
    }
  } catch (error: any) {
    console.error('Generate Weekly Summary Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const generateMentorReviewForTeam = async (req: any, res: Response) => {
  try {
    const { teamId } = req.params;
    const { weekStart } = req.body;
    
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { lead: true, projects: true }
    });

    if (!team || !team.projects) {
      return res.status(404).json({ error: 'Team or project not found' });
    }
    
    const repoUrl = team.projects.githubRepo;
    const match = repoUrl?.match(/github\.com\/([^/]+)\/([^/.]+)/);
    const installationId = team.lead.githubInstallationId;

    if (!installationId || !match) {
      return res.status(400).json({ error: 'GitHub is not connected' });
    }

    const owner = match[1]!;
    const repo = match[2]!;

    const { endOfWeek } = await import('date-fns');
    const targetWeekStart = new Date(weekStart);
    const weekEnd = endOfWeek(targetWeekStart, { weekStartsOn: 1 });
    const since = new Date(targetWeekStart.getTime() - (6 * 60 * 60 * 1000)).toISOString();
    const until = weekEnd.toISOString();
    
    const { getRepoCommits } = await import('../services/github.service.js');
    const commitData = await getRepoCommits(installationId, owner, repo, { since, until });
    const commits = commitData.commits;

    if (commits.length === 0) {
      return res.status(400).json({ error: 'No commits found for this week to generate review' });
    }

    const { generateMentorReview } = await import('../services/ai.service.js');
    const review = await generateMentorReview(commits);
    
    res.json({ review });
  } catch (error: any) {
    console.error('Generate Mentor Review Error:', error);
    if (error.status === 503 || error.message?.includes('503')) {
      return res.status(503).json({ error: "AI service is busy. Please try again." });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
