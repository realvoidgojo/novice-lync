import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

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
