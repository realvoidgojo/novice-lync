import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const updateProfile = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { name, avatar, primarySkill, location, bio } = req.body;
    
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        avatar,
        primarySkill,
        location,
        // bio is not in schema yet, but we can add it or ignore it for now
      }
    });
    
    res.json(user);
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
