import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { supabase } from '../lib/supabase.js';
import { getRepoContributorStats } from '../services/github.service.js';
import { io } from '../index.js';
import { NotificationService } from '../services/notification.service.js';
import { clearDashboardCache } from './dashboard.controller.js';

export const getProjectTeamStats = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const refresh = req.query.refresh === 'true';

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        team: {
          include: {
            lead: true,
            members: { include: { user: true } }
          }
        }
      }
    });
    
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    // Auth check
    const isAuthorized = 
      req.user.role === 'ADMIN' || 
      req.user.role === 'INSTITUTION' ||
      project.team.leadId === userId || 
      project.team.mentorId === userId || 
      project.team.members.some(m => m.userId === userId && m.status === 'ACCEPTED');
    
    if (!isAuthorized) return res.status(403).json({ error: 'Access denied' });

    // Combine lead and members into a single list for stats (avoiding duplicates)
    const membersOnly = project.team.members.filter(m => m.status === 'ACCEPTED' && m.userId !== project.team.leadId);
    const allTeamMembers = [
      { user: project.team.lead },
      ...membersOnly
    ];

    if (!project.githubRepo) {
      return res.json({ 
        members: allTeamMembers.map(m => ({
          name: m.user.fullName,
          githubUsername: m.user.githubUsername,
          avatar: m.user.avatar,
          contribPercentage: 0,
          additions: 0,
          deletions: 0,
          commits: 0
        })) 
      });
    }

    // Extract owner/repo
    const match = project.githubRepo.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (!match) return res.status(400).json({ error: 'Invalid GitHub URL' });
    const [, owner, repo] = match;

    const installationId = project.team.lead.githubInstallationId;
    if (!installationId) {
      console.warn(`[Project Stats] No GitHub App installation found for Team Lead of project ${id}`);
      return res.json({ 
        members: allTeamMembers.map(m => ({
          name: m.user.fullName,
          githubUsername: m.user.githubUsername,
          avatar: m.user.avatar,
          contribPercentage: 0,
          additions: 0,
          deletions: 0,
          commits: 0
        })) 
      });
    }

    try {
      const stats = await getRepoContributorStats(installationId as string, owner as string, repo as string);
      
      // If GitHub is still compiling (202), and we have NO data (not even reliable fallback), inform the frontend
      const isPending = stats.status === 202 || stats.meta?.pending;
      const isReliable = stats.meta?.reliable;
      const hasData = stats.data && Array.isArray(stats.data) && stats.data.length > 0;

      if (isPending && !isReliable && !hasData) {
        return res.status(202).json({ 
          pending: true,
          stale: stats.meta?.stale || false,
          members: allTeamMembers.map(m => ({
            name: m.user.fullName,
            githubUsername: m.user.githubUsername,
            avatar: m.user.avatar,
            contribPercentage: 0,
            additions: 0,
            deletions: 0,
            commits: 0
          })) 
        });
      }

      // Fallback Algorithm: Only if GitHub explicitly returns 200 but with empty or invalid data (truly empty repo)
      if (!stats.data || !Array.isArray(stats.data) || stats.data.length === 0) {
        console.log(`[Project Service] Empty or invalid data for ${owner}/${repo}, triggering fallback to /commits`);
        const { getRepoCommits } = await import('../services/github.service.js');
        const commitData = await getRepoCommits(installationId as string, owner as string, repo as string, {}, 100, 1);
        
        const commitsByUsername: Record<string, number> = {};
        commitData.commits.forEach((c: any) => {
          const username = (c.author?.login || '').trim().toLowerCase();
          if (username) {
            commitsByUsername[username] = (commitsByUsername[username] || 0) + 1;
          }
        });

        const totalCommits = commitData.commits.length;

        const members = allTeamMembers.map((m: any) => {
          const dbUsername = (m.user.githubUsername || "").trim().toLowerCase().replace(/^@/, '');
          const commits = commitsByUsername[dbUsername] || 0;
          return {
            name: m.user.fullName,
            githubUsername: m.user.githubUsername,
            avatar: m.user.avatar,
            contribPercentage: totalCommits > 0 ? Number(((commits / totalCommits) * 100).toFixed(1)) : 0,
            additions: 0,
            deletions: 0,
            commits
          };
        });

        const result = { members };
        return res.json(result);
      }

      // Calculate total LOC (Lines of Code) for all members across the repo
      const totalLoc = stats.data.reduce((sum: number, ghUser: any) => {
        const a = ghUser?.weeks?.reduce((s: number, w: any) => s + (w.a || 0), 0) || 0;
        const d = ghUser?.weeks?.reduce((s: number, w: any) => s + (w.d || 0), 0) || 0;
        return sum + a + d;
      }, 0);
      
      console.log(`[Project Stats] Matching ${allTeamMembers.length} team members against ${stats.data.length} GitHub contributors for ${owner}/${repo}`);
      
      const members = allTeamMembers.map((m: any) => {
        const dbUsername = (m.user.githubUsername || "").trim().toLowerCase().replace(/^@/, '');
        
        const ghUser = stats.data.find((c: any) => {
          const ghLogin = (c.author?.login || "").trim().toLowerCase();
          return ghLogin === dbUsername && dbUsername !== "";
        });
        
        if (ghUser) {
          console.log(`[Project Stats] Match found for ${m.user.fullName} (${dbUsername})`);
        } else {
          console.log(`[Project Stats] No match for ${m.user.fullName} (${dbUsername})`);
        }

        const commits = ghUser?.total || 0;
        const additions = ghUser?.weeks?.reduce((sum: number, w: any) => sum + (w.a || 0), 0) || 0;
        const deletions = ghUser?.weeks?.reduce((sum: number, w: any) => sum + (w.d || 0), 0) || 0;
        const loc = additions + deletions;
        
        return {
          name: m.user.fullName,
          githubUsername: m.user.githubUsername,
          avatar: m.user.avatar,
          contribPercentage: totalLoc > 0 ? Number(((loc / totalLoc) * 100).toFixed(1)) : 0,
          additions,
          deletions,
          commits
        };
      });

      const result = { members };
      res.json(result);
    } catch (err: any) {
      if (err.message?.includes('compiling stats') || err.message?.includes('202')) {
        console.log(`[Project Service] GitHub still compiling stats for ${owner}/${repo}, triggering fallback to /commits`);
        const { getRepoCommits } = await import('../services/github.service.js');
        const commitData = await getRepoCommits(installationId as string, owner as string, repo as string, {}, 100, 1);
        
        const commitsByUsername: Record<string, number> = {};
        commitData.commits.forEach((c: any) => {
          const username = (c.author?.login || '').trim().toLowerCase();
          if (username) {
            commitsByUsername[username] = (commitsByUsername[username] || 0) + 1;
          }
        });

        const totalCommits = commitData.commits.length;

        const members = allTeamMembers.map((m: any) => {
          const dbUsername = (m.user.githubUsername || "").trim().toLowerCase().replace(/^@/, '');
          const commits = commitsByUsername[dbUsername] || 0;
          return {
            name: m.user.fullName,
            githubUsername: m.user.githubUsername,
            avatar: m.user.avatar,
            contribPercentage: totalCommits > 0 ? Number(((commits / totalCommits) * 100).toFixed(1)) : 0,
            additions: 0,
            deletions: 0,
            commits
          };
        });

        const result = { members };
        return res.json(result);
      }
      throw err;
    }
  } catch (error: any) {
    console.error('Get Team Stats Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getProjects = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const targetUserId = req.query.userId as string;

    let where: any = {};
    
    if (role === 'MENTOR') {
      where = {
        type: 'ACADEMIC',
        team: { mentorId: userId }
      };
    } else if (role === 'ADMIN' || role === 'INSTITUTION') {
      if (targetUserId) {
        where = {
          team: {
            OR: [
              { leadId: targetUserId },
              { members: { some: { userId: targetUserId, status: 'ACCEPTED' } } }
            ]
          }
        };
      } else {
        where = {}; // All projects
      }
    } else {
      where = {
        team: {
          OR: [
            { leadId: userId },
            { mentorId: userId },
            { members: { some: { userId: userId, status: 'ACCEPTED' } } }
          ]
        }
      };
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        team: {
          include: {
            lead: true,
            mentor: true,
            members: { include: { user: true } }
          }
        }
      }
    });
    
    res.json(projects);
  } catch (error) {
    console.error('Get Projects Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getProjectById = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        team: {
          include: {
            lead: true,
            mentor: true,
            members: { include: { user: true } }
          }
        }
      }
    });
    
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    const isMember = 
      req.user.role === 'ADMIN' || 
      req.user.role === 'INSTITUTION' ||
      project.team.leadId === userId || 
      project.team.mentorId === userId || 
      project.team.members.some(m => m.userId === userId && m.status === 'ACCEPTED');
    
    if (!isMember) return res.status(403).json({ error: 'Access denied' });
    
    res.json(project);
  } catch (error) {
    console.error('Get Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createProject = async (req: any, res: Response) => {
  try {
    const { title, name, description, githubRepo, website, documentation, type, teamId, techStack, startDate, targetDeadline } = req.body;
    const userId = req.user.id;
    
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) return res.status(404).json({ error: 'Team not found' });
    
    if (team.leadId !== userId) {
      return res.status(403).json({ error: 'Only the Team Lead can create a project.' });
    }
    
    if (type === 'ACADEMIC' && team.type !== 'ACADEMIC') {
      return res.status(400).json({ error: 'Academic projects can only be created for Academic teams.' });
    }
    
    if (type === 'ACADEMIC') {
      const existingProject = await prisma.project.findFirst({
        where: { teamId, type: 'ACADEMIC' }
      });
      if (existingProject) {
        return res.status(400).json({ error: 'This Academic Team already has an Academic Project.' });
      }
    }
    
    // GitHub URL Validation
    if (githubRepo) {
      const githubRegex = /^https?:\/\/(www\.)?github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)\/?$/;
      const match = githubRepo.match(githubRegex);
      
      if (!match) {
        return res.status(400).json({ error: 'Invalid GitHub repository URL format.' });
      }

      const repoOwner = match[2];
      const teamWithLead = await prisma.team.findUnique({
        where: { id: teamId },
        include: { lead: true }
      });

      if (!teamWithLead) return res.status(404).json({ error: 'Team not found' });

      if (repoOwner.toLowerCase() !== teamWithLead.lead.githubUsername?.toLowerCase()) {
        return res.status(400).json({ 
          error: `Repository owner must match the Team Lead's GitHub username (@${teamWithLead.lead.githubUsername}).` 
        });
      }
    }

    const project = await prisma.project.create({
      data: {
        title,
        name,
        description,
        githubRepo,
        website,
        documentation,
        type,
        techStack,
        startDate: startDate ? new Date(startDate) : null,
        targetDeadline: targetDeadline ? new Date(targetDeadline) : null,
        team: { connect: { id: teamId } }
      } as any,
      include: {
        team: true
      }
    });
    
    res.json(project);
  } catch (error) {
    console.error('Create Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateProject = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { title, name, description, githubRepo, website, documentation, techStack, startDate, targetDeadline, analytics, progress, status } = req.body;
    const userId = req.user.id;
    
    const project = await prisma.project.findUnique({
      where: { id },
      include: { team: { include: { lead: true } } }
    });
    
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    if (project.team.leadId !== userId) {
      return res.status(403).json({ error: 'Only the Team Lead can edit project details.' });
    }
    
    // Build update data - only include fields that are explicitly provided
    const updateData: any = {};
    if (title !== undefined) updateData.title = title || project.title;
    if (name !== undefined) updateData.name = name || (project as any).name;
    if (description !== undefined) updateData.description = description || project.description;
    
    // Sync githubRepo
    if (githubRepo !== undefined) {
      if (githubRepo) {
        const githubRegex = /^https?:\/\/(www\.)?github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)\/?$/;
        const match = githubRepo.match(githubRegex);
        
        if (!match) {
          return res.status(400).json({ error: 'Invalid GitHub repository URL format.' });
        }

        const repoOwner = match[2];
        if (repoOwner.toLowerCase() !== project.team.lead.githubUsername?.toLowerCase()) {
          return res.status(400).json({ 
            error: `Repository owner must match the Team Lead's GitHub username (@${project.team.lead.githubUsername}).` 
          });
        }
      }
      updateData.githubRepo = githubRepo || project.githubRepo;
    }
    
    if (website !== undefined) updateData.website = website || null;
    
    if (documentation !== undefined) {
      // If we are replacing an existing document, delete the old one from storage
      if (project.documentation && project.documentation !== documentation) {
        try {
          // Extract file path from Supabase URL
          // Format: https://.../storage/v1/object/public/project-documents/FILENAME
          const url = project.documentation;
          if (url.includes('project-documents/')) {
            const fileName = url.split('project-documents/').pop();
            if (fileName) {
              console.log(`[Storage] Deleting old file: ${fileName}`);
              await supabase.storage.from('project-documents').remove([fileName]);
            }
          }
        } catch (storageError) {
          console.error('[Storage] Failed to delete old documentation:', storageError);
        }
      }
      updateData.documentation = documentation || null;
    }
    if (techStack !== undefined) updateData.techStack = techStack || project.techStack;

    // Safe Date conversions
    const parseDate = (val: any, fallback: any) => {
      if (!val) return fallback;
      const d = new Date(val);
      return isNaN(d.getTime()) ? fallback : d;
    };

    if (startDate !== undefined) updateData.startDate = parseDate(startDate, project.startDate);
    if (targetDeadline !== undefined) updateData.targetDeadline = parseDate(targetDeadline, project.targetDeadline);

    // Analytics fields
    if (analytics !== undefined) updateData.analytics = analytics;
    if (progress !== undefined) updateData.progress = progress;
    if (status !== undefined) updateData.status = status;

    console.log(`[Project] Updating project ${id}:`, updateData);

    const updated = await prisma.project.update({
      where: { id },
      data: updateData
    });

    // Record progress snapshot if progress was updated
    if (progress !== undefined) {
      await prisma.progressSnapshot.create({
        data: {
          projectId: id,
          progress: progress
        }
      });
    }
    
    res.json(updated);
  } catch (error: any) {
    console.error('Update Project Error (Detailed):', {
      error: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack
    });
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message,
      code: error.code 
    });
  }
};

export const deleteProject = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const project = await prisma.project.findUnique({
      where: { id },
      include: { team: true }
    });
    
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    if (project.team.leadId !== userId) {
      return res.status(403).json({ error: 'Only the Team Lead can delete this project.' });
    }
    
    if (project.type === 'ACADEMIC') {
      return res.status(400).json({ error: 'Academic projects cannot be deleted freely.' });
    }
    
    await prisma.project.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateProjectMilestones = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { milestones, progress } = req.body;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { team: true }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.team.leadId !== userId) {
      return res.status(403).json({ error: 'Only the Team Lead can update milestones.' });
    }

    const currentAnalytics: any = project.analytics || {};
    const updatedAnalytics = { ...currentAnalytics, milestones };

    const updated = await prisma.project.update({
      where: { id },
      data: { 
        analytics: updatedAnalytics,
        progress: progress !== undefined ? progress : project.progress
      }
    });

    // Record progress snapshot if progress changed or was explicitly provided
    if (progress !== undefined || project.progress !== updated.progress) {
      await prisma.progressSnapshot.create({
        data: {
          projectId: id,
          progress: updated.progress
        }
      });
    }

    res.json(updated);
  } catch (error: any) {
    console.error('Update Milestones Error:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};

export const updateProjectTasks = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { tasks } = req.body;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { 
        team: {
          include: {
            lead: true,
            members: { include: { user: true } }
          }
        }
      }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });
    const isLead = project.team.leadId === userId;
    const isMentor = project.team.mentorId === userId;
    const isMember = project.team.members.some((m: any) => m.userId === userId && m.status === 'ACCEPTED');

    if (!isLead && !isMentor && !isMember) {
      return res.status(403).json({ error: 'Only team members, the Lead, or the Mentor can update tasks.' });
    }

    const currentAnalytics: any = project.analytics || {};
    const updatedAnalytics = { ...currentAnalytics, tasks };

    const updated = await prisma.project.update({
      where: { id },
      data: { analytics: updatedAnalytics }
    });

    // Detect new assignments for notifications
    try {
      const oldTasks = (project.analytics as any)?.tasks || [];
      const newTasks = tasks || [];
      
      const team = project.team;


      if (team) {
        const nameToId: Record<string, string> = {};
        nameToId[team.lead.fullName || ""] = team.leadId;
        team.members.forEach(m => {
          if (m.status === 'ACCEPTED' && m.user.fullName) {
            nameToId[m.user.fullName] = m.userId;
          }
        });

        for (const task of newTasks) {
          if (!task.assignee || task.assignee === 'Unassigned') continue;

          const oldTask = oldTasks.find((t: any) => t.id === task.id);
          const isNewAssignment = !oldTask || oldTask.assignee !== task.assignee;

          if (isNewAssignment) {
            const assigneeId = nameToId[task.assignee];
            if (assigneeId && assigneeId !== userId) { // Don't notify self
              await NotificationService.createNotification({
                userId: assigneeId,
                title: 'New Task Assigned',
                message: `You have been assigned to task: ${task.name} in project "${project.title}"`,
                type: 'ASSIGNMENT',
                link: `/dashboard/projects/${id}`
              });
            }
          }
        }
      }
    } catch (notifyError) {
      console.error('[Notification] Failed to process task assignment notifications:', notifyError);
    }

    // Emit socket event for real-time team sync
    io.emit('tasksUpdated', { projectId: id, tasks });
    
    // Clear dashboard cache for all involved users
    await clearDashboardCache(project.team.leadId);
    if (project.team.members) {
      for (const m of project.team.members) {
        await clearDashboardCache(m.userId);
      }
    }

    res.json(updated);
  } catch (error: any) {
    console.error('Update Tasks Error:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};
export const getProjectWeeklyLogs = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const project = await prisma.project.findUnique({
      where: { id },
      include: { 
        team: { 
          include: { 
            lead: true,
            members: { include: { user: true } },
            weeklyLogs: { orderBy: { weekStart: 'desc' } }
          } 
        } 
      }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    // Auth check
    const isMember = 
      req.user.role === 'ADMIN' || 
      req.user.role === 'INSTITUTION' ||
      project.team.leadId === userId || 
      project.team.mentorId === userId || 
      project.team.members.some(m => m.userId === userId && m.status === 'ACCEPTED');
    
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    const team = project.team;
    const teamId = team.id;
    const repoUrl = project.githubRepo;
    const match = repoUrl?.match(/github\.com\/([^/]+)\/([^/.]+)/);
    const installationId = team.lead.githubInstallationId;

    if (!installationId || !match) {
      return res.json({
        githubConnected: false,
        logs: team.weeklyLogs
      });
    }

    const owner = match[1]!;
    const repo = match[2]!;

    const { startOfWeek, endOfWeek, subWeeks, format, differenceInWeeks } = await import('date-fns');
    const { getRepoCommits, getRepoInfo } = await import('../services/github.service.js');

    // Dynamic week generation: Start from the project's start date, the repo's creation date, or our record's creation date
    let projectStartDate = project.startDate;
    if (!projectStartDate) {
      try {
        const repoInfo = await getRepoInfo(installationId, owner, repo);
        projectStartDate = new Date(repoInfo.created_at);
      } catch (e) {
        projectStartDate = project.createdAt;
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
            if (log && (log.notes || log.summary)) {
              return log;
            }
            return null;
          }
        } catch (error: any) {
           console.error(`[Weekly Logs] Sync error for week ${weekStartStr}:`, error.message);
        }
      }
      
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
    console.error('Get Project Weekly Logs Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

