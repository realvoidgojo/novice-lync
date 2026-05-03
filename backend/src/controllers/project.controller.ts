import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { supabase } from '../lib/supabase.js';
import { getRepoContributorStats } from '../services/github.service.js';

export const getProjectTeamStats = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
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

    const installationId = project.team.lead.githubInstallationId || req.user.githubInstallationId;
    if (!installationId) {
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

    const stats = await getRepoContributorStats(installationId as string, owner as string, repo as string);
    
    // Calculate total LOC (Lines of Code) for all members across the repo
    const totalLoc = stats.data.reduce((sum: number, ghUser: any) => {
      const a = ghUser?.weeks?.reduce((s: number, w: any) => s + (w.a || 0), 0) || 0;
      const d = ghUser?.weeks?.reduce((s: number, w: any) => s + (w.d || 0), 0) || 0;
      return sum + a + d;
    }, 0);
    
    const members = allTeamMembers.map((m: any) => {
      const ghUser = stats.data.find((c: any) => 
        c.author?.login?.toLowerCase() === m.user.githubUsername?.toLowerCase()
      );
      
      const commits = ghUser?.total || 0;
      // 'weeks' is an array of { w: timestamp, a: additions, d: deletions, c: commits }
      const additions = ghUser?.weeks?.reduce((sum: number, w: any) => sum + (w.a || 0), 0) || 0;
      const deletions = ghUser?.weeks?.reduce((sum: number, w: any) => sum + (w.d || 0), 0) || 0;
      const loc = additions + deletions;
      
      return {
        name: m.user.fullName,
        githubUsername: m.user.githubUsername,
        avatar: m.user.avatar,
        contribPercentage: totalLoc > 0 ? Math.round((loc / totalLoc) * 100) : 0,
        additions,
        deletions,
        commits
      };
    });

    res.json({ members });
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
      include: { team: true }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });
    const isLead = project.team.leadId === userId;
    const isMentor = project.team.mentorId === userId;

    if (!isLead && !isMentor) {
      return res.status(403).json({ error: 'Only the Team Lead or Mentor can update tasks.' });
    }

    const currentAnalytics: any = project.analytics || {};
    const updatedAnalytics = { ...currentAnalytics, tasks };

    const updated = await prisma.project.update({
      where: { id },
      data: { analytics: updatedAnalytics }
    });

    res.json(updated);
  } catch (error: any) {
    console.error('Update Tasks Error:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};
