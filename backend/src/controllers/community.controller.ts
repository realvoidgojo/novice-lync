import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { isUrlSafe } from '../utils/urlValidator.js';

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
  } catch (error: any) {
    console.error('getMyCommunities Error:', error.message, error.stack);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};

export const getExploreCommunities = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { type, search } = req.query;
    
    const myCommunityIds = (await prisma.communityMember.findMany({ where: { userId } })).map(cm => cm.communityId);
    
    const explore = await prisma.community.findMany({
      where: { 
        id: { notIn: myCommunityIds },
        status: 'APPROVED',
        ...(type ? { type: type.toUpperCase() as any } : {}),
        ...(search ? {
          OR: [
            { name: { contains: search as string, mode: 'insensitive' } },
            { description: { contains: search as string, mode: 'insensitive' } },
            { location: { hasSome: [search as string] } }
          ]
        } : {})
      },
      include: { members: true }
    });
    
    const mapped = explore.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      memberCount: c.members.length,
      postCount: 0,
      banner: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop",
      topics: [c.domain, ...c.location],
      type: c.type,
      websiteUrl: c.websiteUrl,
      socialLinks: c.socialLinks,
      isJoined: false
    }));
    
    res.json(mapped);
  } catch (error: any) {
    console.error('getExploreCommunities Error:', error.message, error.stack);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};

export const submitCommunity = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { name, description, domain, websiteUrl, location, socialLinks } = req.body;
    
    // Safety check for main website
    if (websiteUrl) {
      const isSafe = await isUrlSafe(websiteUrl);
      if (!isSafe) {
        return res.status(400).json({ error: 'The website URL provided is flagged as malicious by Google Safe Browsing.' });
      }
    }

    // Safety check for social links
    if (socialLinks) {
      const links = Array.isArray(socialLinks) ? socialLinks : Object.values(socialLinks);
      for (const link of links) {
        if (typeof link === 'string' && link.startsWith('http')) {
          const isSafe = await isUrlSafe(link);
          if (!isSafe) {
            return res.status(400).json({ error: `The social link "${link}" is flagged as malicious.` });
          }
        }
      }
    }

    const community = await prisma.community.create({
      data: {
        name,
        description,
        domain,
        websiteUrl,
        location: Array.isArray(location) ? location : [],
        socialLinks: socialLinks || {},
        type: 'LOCAL',
        status: 'APPROVED',
        creatorId: userId
      }
    });
    
    res.status(201).json(community);
  } catch (error: any) {
    console.error('submitCommunity Error:', error.message, error.stack);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};

export const updateCommunityStatus = async (req: any, res: Response) => {
  try {
    const { communityId, status } = req.body;
    const userRole = req.user.role;

    if (userRole !== 'ADMIN' && userRole !== 'STAFF') {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const community = await prisma.community.update({
      where: { id: communityId },
      data: { status }
    });
    
    res.json(community);
  } catch (error) {
    console.error('Update Community Status Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const joinCommunity = async (req: any, res: Response) => {
  try {
    const { communityId } = req.body;
    const userId = req.user.id;

    // Check if community exists and is approved or global
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community || (community.type === 'LOCAL' && community.status !== 'APPROVED')) {
      return res.status(404).json({ error: 'Community not found or not available' });
    }
    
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

export const getCommunityById = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const community = await prisma.community.findUnique({
      where: { id },
      include: { 
        members: {
          include: {
            user: {
              select: { id: true, fullName: true, avatar: true }
            }
          }
        }
      }
    });
    
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    
    const isJoined = community.members.some(m => m.userId === userId);
    
    res.json({
      id: community.id,
      name: community.name,
      description: community.description,
      domain: community.domain,
      type: community.type,
      location: community.location,
      websiteUrl: community.websiteUrl,
      socialLinks: community.socialLinks,
      memberCount: community.members.length,
      postCount: 0,
      banner: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop",
      topics: [community.domain, ...community.location],
      members: community.members.map(m => m.user),
      isJoined
    });
  } catch (error: any) {
    console.error('getCommunityById Error:', error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
