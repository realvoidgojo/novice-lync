import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoContributorStats } from '../services/github.service.js';
import { generateWeeklySummary } from '../services/ai.service.js';
import { startOfWeek, endOfWeek, subWeeks, format, subMonths, startOfMonth } from 'date-fns';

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

    // Recalculate progress for each project to ensure it's accurate
    const teamsWithAccurateProgress = teams.map(team => {
      if (!team.projects) return team;

      const project = team.projects;
      const milestones = project.milestones || [];
      const totalSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.length || 0), 0);
      const completedSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.filter(s => s.isCompleted).length || 0), 0);

      let progress = 0;
      if (totalSubTasks > 0) {
        progress = Math.round((completedSubTasks / totalSubTasks) * 100);
      } else if (milestones.length > 0) {
        const completedMilestones = milestones.filter(m => m.isCompleted).length;
        progress = Math.round((completedMilestones / milestones.length) * 100);
      } else {
        progress = project.progress; // Fallback to DB value if no milestones
      }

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

    // Calculate accurate progress for analytics
    const teamsWithProgress = teams.map(t => {
      if (!t.projects) return { ...t, calculatedProgress: 0 };
      
      const milestones = t.projects.milestones || [];
      const totalSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.length || 0), 0);
      const completedSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.filter(s => s.isCompleted).length || 0), 0);

      let progress = 0;
      if (totalSubTasks > 0) {
        progress = Math.round((completedSubTasks / totalSubTasks) * 100);
      } else if (milestones.length > 0) {
        const completedMilestones = milestones.filter(m => m.isCompleted).length;
        progress = Math.round((completedMilestones / milestones.length) * 100);
      } else {
        progress = t.projects.progress;
      }
      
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

    // 1. Calculate Student Satisfaction (Average rating from MentorReviews)
    const allRatings = teams.flatMap(t => t.mentorReviews.map(r => r.rating).filter(r => r !== null) as number[]);
    const studentSatisfaction = allRatings.length > 0 
      ? Number((allRatings.reduce((acc, curr) => acc + curr, 0) / allRatings.length).toFixed(1))
      : 5.0; // Default if no reviews

    // 2. Calculate Retention Rate (% of members in ACCEPTED status)
    const allMembers = teams.flatMap(t => t.members);
    const acceptedMembers = allMembers.filter(m => m.status === 'ACCEPTED').length;
    const retentionRate = allMembers.length > 0 
      ? Math.round((acceptedMembers / allMembers.length) * 100) 
      : 100;

    // 3. Team Performance (Current progress per team)
    const teamPerformance = teamsWithProgress.map(t => ({
      name: t.name,
      score: t.calculatedProgress
    }));

    const averageProgress = teamsWithProgress.reduce((acc, t) => acc + t.calculatedProgress, 0) / (totalTeams || 1);

    // 4. Monthly Progress (Real historical data from ProgressSnapshots)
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
      
      // Get snapshots for this month
      const monthSnapshots = snapshots.filter((s: any) => 
        s.recordedAt >= monthStart && s.recordedAt <= monthEnd
      );

      let avgProg = 0;
      if (monthSnapshots.length > 0) {
        avgProg = Math.round(monthSnapshots.reduce((acc: number, s: any) => acc + s.progress, 0) / monthSnapshots.length);
      } else if (i === 0) {
        // If current month has no snapshots, use current average progress
        avgProg = Math.round(averageProgress);
      } else {
        // Fallback for previous months if no snapshots exist (show trend based on current)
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

    // Recommendation logic: find students whose interested domain matches mentor's expertise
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

    // Graceful degradation if GitHub is not connected or URL is invalid
    if (!installationId || !match) {
      // Return existing logs or empty logs if no GitHub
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

    // Calculate contribution %
    const statsData = Array.isArray(contributorStats.data) ? contributorStats.data as any[] : [];
    const totalCommits = statsData.reduce((acc, curr) => acc + (curr.total || 0), 0);
    
    const contributions = team.members.map(member => {
      const userStats = statsData.find(s => s.author?.login?.toLowerCase() === member.user.githubUsername?.toLowerCase());
      return {
        name: member.user.fullName,
        username: member.user.githubUsername,
        commits: userStats?.total || 0,
        percentage: totalCommits > 0 ? Math.round(((userStats?.total || 0) / totalCommits) * 100) : 0,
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
      // Return existing logs or empty logs if no GitHub
      res.json({
        githubConnected: false,
        logs: team.weeklyLogs
      });
      return;
    }

    const owner = match[1]!;
    const repo = match[2]!;

    // Process last 4 weeks in parallel
    console.log(`Fetching logs for team ${teamId}, current date: ${new Date().toISOString()}`);

    // Process last 4 weeks in parallel
    const weekOffsets = [0, 1, 2, 3];
    const logPromises = weekOffsets.map(async (i) => {
      const weekDate = subWeeks(new Date(), i);
      const tempStart = startOfWeek(weekDate, { weekStartsOn: 1 });
      const weekStart = new Date(Date.UTC(tempStart.getFullYear(), tempStart.getMonth(), tempStart.getDate()));
      const weekEnd = endOfWeek(weekDate, { weekStartsOn: 1 });

      let log = (team.weeklyLogs as any[]).find(l => 
        new Date(l.weekStart).toISOString().split('T')[0] === weekStart.toISOString().split('T')[0]
      );

      const FAILED_SUMMARY_MARKERS = [
        "Summary generation failed",
        "Failed to fetch activity from GitHub.",
      ];

      const isStaleLog = (l: any) => l && FAILED_SUMMARY_MARKERS.some(m => l.summary?.includes(m));

      if (!log || isStaleLog(log)) {
        try {
          const commitData = await getRepoCommits(installationId, owner, repo, {
            since: weekStart.toISOString(),
            until: weekEnd.toISOString()
          });

          const commits = commitData.commits;

          if (commits.length > 0) {
            const summary = await generateWeeklySummary(commits);
            
            const commitsByMember: Record<string, number> = {};
            commits.forEach((c: any) => {
              const author = c.author?.login || 'Unknown';
              commitsByMember[author] = (commitsByMember[author] || 0) + 1;
            });

            return await prisma.weeklyLog.upsert({
              where: { teamId_weekStart: { teamId, weekStart } },
              update: { summary, commits: commitsByMember as any },
              create: { teamId, weekStart, summary, commits: commitsByMember as any }
            });
          } else {
            return {
              id: `empty-${i}-${teamId}`,
              weekStart,
              summary: "No activity recorded this week.",
              commits: {},
              notes: ""
            } as any;
          }
        } catch (githubError: any) {
          return {
            id: `error-${i}-${teamId}`,
            weekStart,
            summary: "Failed to fetch activity from GitHub.",
            commits: {},
            notes: "Error: " + githubError.message
          } as any;
        }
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

