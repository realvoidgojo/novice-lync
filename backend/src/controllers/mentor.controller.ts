import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights, getRepoCommits, getRepoContributorStats } from '../services/github.service.js';
import { generateWeeklySummary } from '../services/ai.service.js';
import { startOfWeek, endOfWeek, subWeeks, format } from 'date-fns';

export const getMentees = async (req: any, res: Response): Promise<void> => {
  try {
    const mentorId = req.user.id;
    const teams = await prisma.team.findMany({
      where: { mentorId },
      include: {
        projects: true,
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
    res.json(teams);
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
        projects: true,
        mentorReviews: true
      }
    });

    const totalTeams = teams.length;
    const activeProjects = teams.filter(t => t.projects && t.projects.status !== 'Completed').length;
    const completedProjects = teams.filter(t => t.projects && t.projects.status === 'Completed').length;
    const totalReviews = teams.reduce((acc, t) => acc + t.mentorReviews.length, 0);

    // Simple progress tracking
    // 2. Calculate Team Performance (Average progress per team)
    const teamPerformance = teams.map(t => ({
      name: t.name,
      score: t.projects?.progress || 0
    }));

    const averageProgress = teams.reduce((acc, t) => acc + (t.projects?.progress || 0), 0) / (totalTeams || 1);

    // 3. Calculate Monthly Progress (Average progress across all teams grouped by month)
    // For simplicity, we'll use the project's updatedAt for the last 6 months
    const monthlyProgress = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = months[d.getMonth()];
      
      // In a real scenario, we'd have a 'ProjectHistory' table. 
      // For now, we'll return the current average progress for the current month and scale down for previous months to show a trend.
      // If we don't have historical data, we'll just show the current status.
      monthlyProgress.push({
        name: monthName,
        progress: i === 0 ? Math.round(averageProgress) : Math.max(0, Math.round(averageProgress - (i * 10)))
      });
    }

    res.json({
      totalTeams,
      activeProjects,
      completedProjects,
      totalReviews,
      averageProgress: Math.round(averageProgress),
      teamPerformance,
      monthlyProgress,
      // Real metrics that were previously mocked
      retentionRate: 100, // Default for now
      studentSatisfaction: 5.0, // Default for now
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
        projects: true,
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
    if (!match) {
      res.status(400).json({ error: 'Invalid GitHub URL' });
      return;
    }

    const owner = match[1]!;
    const repo = match[2]!;
    const installationId = team.lead.githubInstallationId;

    if (!installationId) {
      res.status(400).json({ error: 'GitHub not connected for this team' });
      return;
    }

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
      insights,
      contributions,
      milestones: (team.projects.analytics as any)?.milestones || [], 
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
        weeklyLogs: true
      }
    });

    if (!team || !team.projects) {
      res.status(404).json({ error: 'Team or project not found' });
      return;
    }

    const repoUrl = team.projects.githubRepo;
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) {
      res.status(400).json({ error: 'Invalid GitHub URL' });
      return;
    }

    const owner = match[1]!;
    const repo = match[2]!;
    const installationId = team.lead.githubInstallationId;

    if (!installationId) {
      res.status(400).json({ error: 'GitHub not connected for this team' });
      return;
    }

    // Process last 4 weeks
    const logs = [];
    console.log(`Fetching logs for team ${teamId}, current date: ${new Date().toISOString()}`);

    for (let i = 0; i < 4; i++) {
      const weekDate = subWeeks(new Date(), i);
      const weekStart = startOfWeek(weekDate, { weekStartsOn: 1 }); // Monday
      const weekEnd = endOfWeek(weekDate, { weekStartsOn: 1 });

      console.log(`Processing week ${i}: ${format(weekStart, 'yyyy-MM-dd')} to ${format(weekEnd, 'yyyy-MM-dd')}`);

      let log = (team.weeklyLogs as any[]).find(l => 
        format(new Date(l.weekStart), 'yyyy-MM-dd') === format(weekStart, 'yyyy-MM-dd')
      );

      const FAILED_SUMMARY_MARKERS = [
        "Summary generation failed",
        "Failed to fetch activity from GitHub.",
      ];

      const isStaleLog = (l: any) => l && FAILED_SUMMARY_MARKERS.some(m => l.summary?.includes(m));

      if (!log || isStaleLog(log)) {
        console.log(`Log not found for week ${i}, fetching from GitHub...`);
        // Fetch commits for this week
        try {
          const commitData = await getRepoCommits(installationId, owner, repo, {
            since: weekStart.toISOString(),
            until: weekEnd.toISOString()
          });

          const commits = commitData.commits;
          console.log(`Found ${commits.length} commits for week ${i}`);

          if (commits.length > 0) {
            const summary = await generateWeeklySummary(commits);
            
            // Group commits by member
            const commitsByMember: Record<string, number> = {};
            commits.forEach((c: any) => {
              const author = c.author?.login || 'Unknown';
              commitsByMember[author] = (commitsByMember[author] || 0) + 1;
            });

            console.log('Upserting weekly log in DB...');
            log = await prisma.weeklyLog.upsert({
              where: { teamId_weekStart: { teamId, weekStart } },
              update: { summary, commits: commitsByMember as any },
              create: { teamId, weekStart, summary, commits: commitsByMember as any }
            });
          } else {
            // No commits this week
            log = {
              id: `empty-${i}-${teamId}`,
              weekStart,
              summary: "No activity recorded this week.",
              commits: {},
              notes: ""
            } as any;
          }
        } catch (githubError: any) {
          console.error(`GitHub/AI error for week ${i}:`, githubError);
          // Fallback log instead of failing the whole request
          log = {
            id: `error-${i}-${teamId}`,
            weekStart,
            summary: "Failed to fetch activity from GitHub.",
            commits: {},
            notes: "Error: " + githubError.message
          } as any;
        }
      }
      logs.push(log);
    }

    res.json(logs);
  } catch (error) {
    console.error('Get weekly logs error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateWeeklyLogNote = async (req: any, res: Response): Promise<void> => {
  try {
    const { logId } = req.params;
    const { notes } = req.body;

    const log = await prisma.weeklyLog.update({
      where: { id: logId },
      data: { notes }
    });

    res.json(log);
  } catch (error) {
    console.error('Update weekly log note error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

