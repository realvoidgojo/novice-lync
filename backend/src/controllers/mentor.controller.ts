import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoContributorStats, getRepoInfo } from '../services/github.service.js';
import { startOfWeek, endOfWeek, subWeeks, format, subMonths, startOfMonth, differenceInWeeks } from 'date-fns';
import { calculateProjectProgress } from '../utils/progress.js';
import { NotificationService } from '../services/notification.service.js';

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

    // Notify team
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: { where: { status: 'ACCEPTED' } } }
    });
    
    if (team) {
      const mentor = await prisma.user.findUnique({ where: { id: mentorId } });
      const recipients = [...team.members.map(m => m.userId), team.leadId];
      
      for (const rId of recipients) {
        await NotificationService.createNotification({
          userId: rId,
          title: 'New Mentor Review',
          message: `Mentor ${mentor?.fullName || 'Someone'} has submitted a new review for your team "${team.name}".`,
          type: 'SYSTEM',
          link: '/dashboard/teams'
        });
      }
    }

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
    
    const totalReviews = await prisma.weeklyLog.count({
      where: {
        team: { mentorId },
        NOT: {
          OR: [
            { notes: null },
            { notes: "" }
          ]
        }
      }
    });

    const pendingReviews = await prisma.weeklyLog.count({
      where: {
        team: { mentorId },
        OR: [
          { notes: null },
          { notes: "" }
        ]
      }
    });

    const averageProgress = teamsWithProgress.length > 0 
      ? Math.round(teamsWithProgress.reduce((acc, t) => acc + (t.calculatedProgress || 0), 0) / teamsWithProgress.length) 
      : 0;

    const allMembers = teams.flatMap(t => t.members);
    const acceptedMembers = allMembers.filter(m => m.status === 'ACCEPTED').length;
    const retentionRate = allMembers.length > 0 
      ? Math.round((acceptedMembers / allMembers.length) * 100) 
      : 100;

    // Use the mentorReviews relation we included earlier
    const allRatings = teams.flatMap(t => t.mentorReviews?.map(r => r.rating).filter(r => r !== null) || []) as number[];
    const studentSatisfaction = allRatings.length > 0 
      ? Number((allRatings.reduce((acc, curr) => acc + curr, 0) / allRatings.length).toFixed(1))
      : 5.0;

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
        avgProg = averageProgress;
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
      averageProgress,
      monthlyProgress,
      retentionRate,
      studentSatisfaction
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
        projectTitle: team.projects.title,
        teamName: team.name,
        repoUrl: team.projects.githubRepo,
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

    const { getRepoCollaborators } = await import('../services/github.service.js');

    const [insights, contributorStats] = await Promise.all([
      getRepoInsights(installationId, owner, repo),
      getRepoContributorStats(installationId, owner, repo)
    ]);

    const isOfficialStatsReady = contributorStats.status === 200 && Array.isArray(contributorStats.data) && contributorStats.data.length > 0;
    
    let contributions: any[] = [];
    
    if (isOfficialStatsReady) {
      const statsData = contributorStats.data;
      
      let totalNetLines = 0;
      let teamTotalCommits = 0;
      
      let membersData = team.members.map(member => {
        const dbUsername = (member.user.githubUsername || "").trim().toLowerCase().replace(/^@/, '');
        const userStats = statsData.find((s: any) => (s.author?.login || "").toLowerCase() === dbUsername && dbUsername !== "");
        
        const additions = userStats?.weeks?.reduce((sum: number, w: any) => sum + (w.a || 0), 0) || 0;
        const deletions = userStats?.weeks?.reduce((sum: number, w: any) => sum + (w.d || 0), 0) || 0;
        const commits = userStats?.total || 0;
        
        const netLines = Math.max(0, additions - deletions);
        totalNetLines += netLines;
        teamTotalCommits += commits;
        
        return {
          name: member.user.fullName,
          username: member.user.githubUsername,
          commits,
          isActive: commits > 0,
          _netLines: netLines
        };
      });
      
      contributions = membersData.map((m: any) => {
        let percentage = 0;
        if (totalNetLines > 0) {
          percentage = Math.round((m._netLines / totalNetLines) * 100);
        } else if (teamTotalCommits > 0) {
          percentage = Math.round((m.commits / teamTotalCommits) * 100);
        }
        
        const { _netLines, ...rest } = m;
        return {
          ...rest,
          percentage
        };
      });
      
    } else {
      // Fallback
      const collabs = await getRepoCollaborators(installationId as string, owner as string, repo as string);
      
      // Secondary fallback: if collabs is empty due to GitHub caching, fetch recent commits
      let recentCommitCounts: Record<string, number> = {};
      if (!collabs || collabs.length === 0) {
        try {
          const { getRepoCommits } = await import('../services/github.service.js');
          const commitData = await getRepoCommits(installationId as string, owner as string, repo as string, {}, 100, 1);
          if (commitData && Array.isArray(commitData.commits)) {
            commitData.commits.forEach((c: any) => {
              const login = (c.author?.login || c.author?.name || "").trim().toLowerCase();
              if (login) {
                recentCommitCounts[login] = (recentCommitCounts[login] || 0) + 1;
              }
            });
          }
        } catch (e) {
          console.warn('[Mentor Controller] Secondary fallback (commits) failed', e);
        }
      }
      
      let teamTotalCommits = 0;
      let membersData = team.members.map(member => {
        const dbUsername = (member.user.githubUsername || "").trim().toLowerCase().replace(/^@/, '');
        const userStats = collabs.find((c: any) => (c.login || "").toLowerCase() === dbUsername && dbUsername !== "");
        
        let commits = userStats?.contributions || 0;
        if (commits === 0 && recentCommitCounts[dbUsername]) {
          commits = recentCommitCounts[dbUsername];
        }
        
        teamTotalCommits += commits;
        
        return {
          name: member.user.fullName,
          username: member.user.githubUsername,
          commits,
          isActive: commits > 0
        };
      });
      
      contributions = membersData.map((m: any) => ({
        ...m,
        percentage: teamTotalCommits > 0 ? Math.round((m.commits / teamTotalCommits) * 100) : 0
      }));
    }

    const responsePayload = {
      githubConnected: true,
      projectTitle: team.projects.title,
      teamName: team.name,
      repoUrl: team.projects.githubRepo,
      insights,
      contributions,
      milestones: team.projects.milestones, 
      members: contributions,
      isPending: contributorStats.meta?.pending || false
    };

    if (!isOfficialStatsReady && contributorStats.status === 202) {
      res.status(202).json(responsePayload);
      return;
    }
    
    res.json(responsePayload);
    return;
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

    const project = team.projects;
    const repoUrl = project.githubRepo;
    const match = repoUrl?.match(/github\.com\/([^/]+)\/([^/.]+)/);
    const installationId = team.lead?.githubInstallationId;

    if (!installationId || !match) {
      res.json({
        githubConnected: false,
        logs: team.weeklyLogs
      });
      return;
    }

    const owner = match[1]!;
    const repo = match[2]!;

    // Dynamic week generation: Start from project start date
    let projectStartDate = project.startDate;
    if (!projectStartDate) {
      try {
        const repoInfo = await getRepoInfo(installationId, owner, repo);
        projectStartDate = new Date(repoInfo.created_at);
      } catch (e) {
        projectStartDate = project.createdAt;
      }
    }

    const currentWeekStart = startOfWeek(new Date(), { weekStartsOn: 0 });
    const projectWeekStart = startOfWeek(new Date(projectStartDate!), { weekStartsOn: 0 });
    
    // Calculate total weeks since project started.
    const totalWeeks = Math.min(Math.max(differenceInWeeks(currentWeekStart, projectWeekStart), 0), 156);
    const weekOffsets = Array.from({ length: totalWeeks + 1 }, (_, i) => i);

    const logPromises = weekOffsets.map(async (i) => {
      const weekDate = subWeeks(new Date(), i);
      const tempStart = startOfWeek(weekDate, { weekStartsOn: 0 });
      const weekStart = new Date(Date.UTC(tempStart.getFullYear(), tempStart.getMonth(), tempStart.getDate()));
      const weekStartStr = format(tempStart, 'yyyy-MM-dd');
      const tempEnd = endOfWeek(weekDate, { weekStartsOn: 0 });
      const weekEnd = new Date(Date.UTC(tempEnd.getFullYear(), tempEnd.getMonth(), tempEnd.getDate(), 23, 59, 59));

      // Fuzzy matching: find log within 1.5 days of calculated weekStart to recover old Monday-start data
      let log = (team.weeklyLogs as any[]).find(l => {
        const logDate = new Date(l.weekStart);
        const diffDays = Math.abs((logDate.getTime() - weekStart.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays < 1.5;
      });

      const isCurrentWeek = weekStartStr === format(currentWeekStart, 'yyyy-MM-dd');
      
      // If no log, or it's current week (so we refresh it), or it's "stale" (placeholder summary)
      const isStale = !log || !log.summary || log.summary.includes("Analysis pending");

      if (isStale || isCurrentWeek) {
        try {
          // Fetch specifically for this week's range with wide timezone coverage
          const since = new Date(weekStart.getTime() - (12 * 60 * 60 * 1000)).toISOString();
          const until = new Date(weekEnd.getTime() + (12 * 60 * 60 * 1000)).toISOString();
          
          const commitData = await getRepoCommits(installationId, owner, repo, { since, until }, 100);
          const commits = commitData.commits || [];

          if (commits.length > 0) {
            const commitsByMember: Record<string, number> = {};
            commits.forEach((c: any) => {
              const author = (c.author?.login || c.author?.name || 'Unknown').trim();
              commitsByMember[author] = (commitsByMember[author] || 0) + 1;
            });

            // We only upsert the data, keeping any existing notes/summary if it's not a fresh refresh
            return await prisma.weeklyLog.upsert({
              where: { teamId_weekStart: { teamId, weekStart } },
              update: { commits: commitsByMember as any, updatedAt: new Date() },
              create: { teamId, weekStart, summary: null, commits: commitsByMember as any, notes: "" }
            });
          } else {
            // If zero commits, we return the existing log if it exists
            if (log) return log;
            
            // If no existing log but it's the current week, return a placeholder
            if (isCurrentWeek) {
              return {
                id: `placeholder-${weekStartStr}`,
                teamId,
                weekStart,
                summary: null,
                commits: {},
                notes: "",
                createdAt: new Date(),
                updatedAt: new Date()
              };
            }
            
            return null;
          }
        } catch (error: any) {
           console.error(`[Weekly Logs] Sync error for week ${weekStartStr}:`, error.message);
           return log || null;
        }
      }
      return log;
    });

    const syncedLogs = await Promise.all(logPromises);

    const filteredLogs = syncedLogs.filter(l => {
      if (!l) return false;
      const hasCommits = Object.keys(l.commits || {}).length > 0;
      const hasNotes = l.notes && l.notes.trim() !== "";
      const hasSummary = l.summary && l.summary.trim() !== "";
      
      // Strict filter: only show if there is actually something to see (commits, notes, or summary)
      return hasCommits || hasNotes || hasSummary;
    }).sort((a, b) => new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime());

    res.json({
      logs: filteredLogs,
      githubConnected: true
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
      data: dataToUpdate,
      include: { team: true }
    });

    // Notify team lead if notes were added
    if (notes && log.team) {
      await NotificationService.createNotification({
        userId: log.team.leadId,
        title: 'New Mentor Note',
        message: `A mentor has added a note to your weekly log for "${log.team.name}".`,
        type: 'SYSTEM',
        link: '/dashboard/projects'
      });
    }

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
    const tempDate = new Date(weekStart);
    const targetWeekStart = new Date(Date.UTC(tempDate.getUTCFullYear(), tempDate.getUTCMonth(), tempDate.getUTCDate()));
    
    const weekEnd = endOfWeek(targetWeekStart, { weekStartsOn: 0 });
    const since = new Date(targetWeekStart.getTime() - (12 * 60 * 60 * 1000)).toISOString();
    const until = new Date(weekEnd.getTime() + (12 * 60 * 60 * 1000)).toISOString();
    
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
    const tempDate = new Date(weekStart);
    const targetWeekStart = new Date(Date.UTC(tempDate.getUTCFullYear(), tempDate.getUTCMonth(), tempDate.getUTCDate()));
    
    const weekEnd = endOfWeek(targetWeekStart, { weekStartsOn: 0 });
    const since = new Date(targetWeekStart.getTime() - (12 * 60 * 60 * 1000)).toISOString();
    const until = new Date(weekEnd.getTime() + (12 * 60 * 60 * 1000)).toISOString();
    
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
