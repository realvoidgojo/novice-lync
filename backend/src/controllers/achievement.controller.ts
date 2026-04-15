import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getAchievements = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { certifications: true }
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
        score: c.points
      }))
    };
    
    res.json(response);
  } catch (error) {
    console.error('Achievement Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
