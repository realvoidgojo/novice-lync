import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getMyCommunities = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const communities = await prisma.communityMember.findMany({
      where: { userId },
      include: { community: { include: { members: true } } }
    });
    
    const mapped = communities.map(cm => ({
      id: cm.community.id,
      name: cm.community.name,
      description: cm.community.description,
      memberCount: cm.community.members.length,
      postCount: 0,
      banner: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop",
      topics: [cm.community.domain],
      isJoined: true
    }));
    
    res.json(mapped);
  } catch (error) {
    console.error('Community Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getExploreCommunities = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const myCommunityIds = (await prisma.communityMember.findMany({ where: { userId } })).map(cm => cm.communityId);
    
    const explore = await prisma.community.findMany({
      where: { id: { notIn: myCommunityIds } },
      include: { members: true }
    });
    
    const mapped = explore.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      memberCount: c.members.length,
      postCount: 0,
      banner: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop",
      topics: [c.domain],
      isJoined: false
    }));
    
    res.json(mapped);
  } catch (error) {
    console.error('Community Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const joinCommunity = async (req: any, res: Response) => {
  try {
    const { communityId } = req.body;
    const userId = req.user.id;
    
    const member = await prisma.communityMember.create({
      data: {
        userId,
        communityId
      }
    });
    
    res.json(member);
  } catch (error) {
    console.error('Join Community Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
