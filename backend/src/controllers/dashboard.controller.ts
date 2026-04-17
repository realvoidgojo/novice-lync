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

