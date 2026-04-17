import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getProjects = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    // Projects where user is lead or an accepted member of the team
    const projects = await prisma.project.findMany({
      where: {
        team: {
          OR: [
            { leadId: userId },
            { members: { some: { userId: userId, status: 'ACCEPTED' } } }
          ]
        }
      },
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
    
    const isMember = project.team.leadId === userId || project.team.members.some(m => m.userId === userId && m.status === 'ACCEPTED');
    if (!isMember) return res.status(403).json({ error: 'Access denied' });
    
    res.json(project);
  } catch (error) {
    console.error('Get Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createProject = async (req: any, res: Response) => {
  try {
    const { title, name, description, githubRepo, type, teamId, techStack, startDate, targetDeadline } = req.body;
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
    
    const project = await prisma.project.create({
      data: {
        title,
        name,
        description,
        githubRepo,
        type,
        teamId,
        techStack,
        startDate: startDate ? new Date(startDate) : null,
        targetDeadline: targetDeadline ? new Date(targetDeadline) : null
      },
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
    const { title, name, description, githubRepo, techStack, startDate, targetDeadline } = req.body;
    const userId = req.user.id;
    
    const project = await prisma.project.findUnique({
      where: { id },
      include: { team: true }
    });
    
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    if (project.team.leadId !== userId) {
      return res.status(403).json({ error: 'Only the Team Lead can edit project details.' });
    }
    
    const updated = await prisma.project.update({
      where: { id },
      data: {
        title: title || project.title,
        name: name || project.name,
        description: description || project.description,
        githubRepo: githubRepo || project.githubRepo,
        techStack: techStack || project.techStack,
        startDate: startDate ? new Date(startDate) : project.startDate,
        targetDeadline: targetDeadline ? new Date(targetDeadline) : project.targetDeadline
      }
    });
    
    res.json(updated);
  } catch (error) {
    console.error('Update Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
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
