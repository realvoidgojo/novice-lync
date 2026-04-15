import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const updateProfile = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { fullName, avatar, primarySkill, department, githubUsername } = req.body;
    
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName,
        avatar,
        primarySkill,
        department,
        githubUsername
      }
    });
    
    res.json(user);
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
