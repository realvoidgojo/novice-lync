import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getAchievements = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { 
        certifications: true,
        achievements: true
      }
    });
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const response = {
      name: user.fullName || "User",
      level: Math.floor(user.points / 500) + 1,
      rank: "Rising Star",
      totalPoints: user.points,
      pointsToNextLevel: 500 - (user.points % 500),
      certifications: user.certifications.map(c => ({
        id: c.id,
        name: c.name,
        issuer: c.issuer,
        date: c.date.toISOString().split('T')[0],
        status: c.status.toLowerCase(),
        score: c.points,
        credentialId: c.credentialId,
        type: 'certification'
      })),
      achievements: user.achievements.map(a => ({
        id: a.id,
        eventName: a.eventName,
        organizationName: a.organizationName,
        tags: a.tags,
        date: a.createdAt.toISOString().split('T')[0],
        status: a.status.toLowerCase(),
        score: a.points,
        type: 'achievement'
      }))
    };
    
    res.json(response);
  } catch (error) {
    console.error('Get Achievement Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createCertification = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { name, issuer, date, credentialId } = req.body;
    
    const certification = await prisma.certification.create({
      data: {
        name,
        issuer,
        date: new Date(date),
        credentialId,
        userId,
        status: 'PENDING',
        points: 10
      }
    });

    // Update user points
    await prisma.user.update({
      where: { id: userId },
      data: { points: { increment: 10 } }
    });
    
    res.status(201).json(certification);
  } catch (error) {
    console.error('Create Certification Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createAchievement = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { eventName, organizationName, tags } = req.body;
    
    const achievement = await prisma.achievement.create({
      data: {
        eventName,
        organizationName,
        tags,
        userId,
        status: 'PENDING',
        points: 50
      }
    });

    // Update user points
    await prisma.user.update({
      where: { id: userId },
      data: { points: { increment: 50 } }
    });
    
    res.status(201).json(achievement);
  } catch (error) {
    console.error('Create Achievement Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
export const getRankings = async (req: any, res: Response) => {
  try {
    const rankings = await prisma.user.findMany({
      where: {
        role: 'STUDENT'
      },
      select: {
        id: true,
        fullName: true,
        githubUsername: true,
        avatar: true,
        points: true,
        department: true,
        year: true
      },
      orderBy: {
        points: 'desc'
      }
    });

    res.json(rankings);
  } catch (error) {
    console.error('Get Rankings Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
