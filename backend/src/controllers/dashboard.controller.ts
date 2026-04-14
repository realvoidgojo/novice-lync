import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getRepoInsights } from '../services/github.service.js';

export const getStats = async (req: any, res: Response): Promise<void> => {
  try {
    const userCount = await prisma.user.count();
    const projectCount = await prisma.project.count();
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { points: true }
    });
    
    const mockActivityScore = 85; 

    res.json({
      connectedStudents: userCount,
      activeProjects: projectCount,
      activityScore: mockActivityScore,
      points: user?.points || 0
    });
  } catch (error) {
    console.error('Dashboard Stats Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getActivity = async (req: Request, res: Response): Promise<void> => {
  // Generate some mock activity for the calendar using past 60 days
  const activityData = [];
  for (let i = 0; i < 60; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    activityData.push({
      date: d.toISOString().split('T')[0],
      count: Math.floor(Math.random() * 10)
    });
  }
  
  res.json(activityData);
};

export const getProjects = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;
    // Get projects from teams the user belongs to or leads
    const projects = await prisma.project.findMany({
      where: {
        team: {
          OR: [
            { leadId: userId },
            { members: { some: { userId: userId } } }
          ]
        }
      },
      include: {
        team: true
      }
    });
    
    res.json(projects);
  } catch (error) {
    console.error('Dashboard Projects Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}

export const getEvents = async (req: any, res: Response): Promise<void> => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { date: 'asc' }
    });
    res.json(events);
  } catch (error) {
    console.error('Events Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getProjectById = async (req: any, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: { team: { include: { members: { include: { user: true } } } } }
    });
    
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    
    // Map team structure to UI expectations if we had to, but our JSON analytics handles it for now
    res.json(project);
  } catch (error) {
    console.error('Project Details Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateProject = async (req: any, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { repository, analytics, progress } = req.body;
    
    // Ensure project exists
    const project = await prisma.project.findUnique({
      where: { id },
    });
    
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    
    const dataToUpdate: any = {};
    if (repository !== undefined) dataToUpdate.repository = repository;
    if (analytics !== undefined) dataToUpdate.analytics = analytics;
    if (progress !== undefined) dataToUpdate.progress = progress;

    const updated = await prisma.project.update({
      where: { id },
      data: dataToUpdate
    });
    
    res.json(updated);
  } catch (error) {
    console.error('Update Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createProject = async (req: any, res: Response): Promise<void> => {
  const { title, description, repository, techStack, startDate, deadline } = req.body;
  const userId = req.user.id;
  
  if (!title || !description) {
    res.status(400).json({ error: "Title and description are required" });
    return;
  }
  
  try {
    // Auto-create a team tied to this project
    // Removing the invalid description field from team creation
    const newTeam = await prisma.team.create({
      data: {
        name: `${title} Builders`,
        leadId: userId,
        members: {
          create: {
            userId: userId
          }
        }
      }
    });

    let initialAnalytics = null;

    // Grab the repo stats and show them add to db immediately
    if (repository) {
      try {
        const match = repository.match(/github\.com\/([^/]+)\/([^/.]+)/);
        if (match) {
          const [, owner, repo] = match;
          const user = await prisma.user.findUnique({ where: { id: userId } });
          if (user && user.githubInstallationId) {
            initialAnalytics = await getRepoInsights(user.githubInstallationId, owner, repo);
          }
        }
      } catch (err) {
        console.error("Failed to fetch initial insights for new project", err);
      }
    }

    const project = await prisma.project.create({
      data: {
        title,
        description,
        repository: repository || null,
        requiredRoles: techStack ? techStack.split(',').map((s: string) => s.trim()).filter(Boolean) : [],
        teamId: newTeam.id,
        startDate: startDate ? new Date(startDate) : undefined,
        deadline: deadline ? new Date(deadline) : new Date(new Date().setMonth(new Date().getMonth() + 3)),
        status: "In Progress",
        analytics: initialAnalytics ? initialAnalytics : undefined
      }
    });
    
    res.status(201).json(project);
  } catch (error) {
    console.error('Create Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteProject = async (req: any, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if project exists and user has permission (is lead of the team associated with the project)
    const project = await prisma.project.findUnique({
      where: { id },
      include: { team: true }
    });

    if (!project) {
       res.status(404).json({ error: "Project not found" });
       return;
    }

    // Only the team lead can delete the project
    if (project.team.leadId !== userId) {
      res.status(403).json({ error: "Only the team leader can delete this project" });
      return;
    }

    const teamId = project.teamId;

    // Delete the project
    await prisma.project.delete({
      where: { id }
    });

    // Check if the team has any other projects
    const otherProjectsCount = await prisma.project.count({
      where: { teamId }
    });

    // If no other projects, we can safely delete the team and its members
    if (otherProjectsCount === 0) {
      // Delete team members first
      await prisma.teamMember.deleteMany({
        where: { teamId }
      });
      // Then delete the team
      await prisma.team.delete({
        where: { id: teamId }
      });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete Project Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
