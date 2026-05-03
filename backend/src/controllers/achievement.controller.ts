import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { isUrlSafe } from '../utils/urlValidator.js';

export const getAchievements = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, fullName: true, githubUsername: true, email: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [certifications, achievements] = await Promise.all([
      prisma.certification.findMany({ where: { userId: user.id }, orderBy: { date: 'desc' } }),
      prisma.achievement.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } })
    ]);

    const response = {
      name: user.fullName || "User",
      certifications: certifications.map(c => ({
        id: c.id,
        name: c.name,
        issuer: c.issuer,
        date: c.date ? c.date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        status: (c.status || 'PENDING').toLowerCase(),
        domain: c.domain,
        credentialId: c.credentialId,
        verificationUrl: (c as any).verificationUrl,
        type: 'certification'
      })),
      achievements: achievements.map(a => ({
        id: a.id,
        eventName: a.eventName,
        organizationName: a.organizationName,
        tags: a.tags,
        date: a.createdAt ? a.createdAt.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        status: (a.status || 'PENDING').toLowerCase(),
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
    const { name, issuer, date, credentialId, domain, verificationUrl } = req.body;

    if (verificationUrl) {
      const isSafe = await isUrlSafe(verificationUrl);
      if (!isSafe) {
        return res.status(400).json({ error: 'The verification URL provided is flagged as malicious by Google Safe Browsing.' });
      }
    }

    // Auto-approve by default
    const status = 'APPROVED';
    const points = 0; 

    const certification = await prisma.certification.create({
      data: {
        name,
        issuer,
        date: new Date(date),
        credentialId,
        verificationUrl,
        domain: domain || 'Technology',
        userId,
        status: status as any,
        points
      } as any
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

    const points = 0; 

    // Default to PENDING - requires approval from admin or mentor
    const achievement = await prisma.achievement.create({
      data: {
        eventName,
        organizationName,
        tags,
        userId,
        status: 'APPROVED',
        points
      }
    });

    res.status(201).json(achievement);
  } catch (error) {
    console.error('Create Achievement Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteCertification = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;

    if (userRole !== 'ADMIN' && userRole !== 'INSTITUTION') {
      return res.status(403).json({ error: 'Unauthorized to delete certifications' });
    }

    await prisma.certification.delete({
      where: { id }
    });

    res.status(200).json({ error: 'Certification deleted successfully' });
  } catch (error) {
    console.error('Delete Certification Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteAchievement = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;

    if (userRole !== 'ADMIN' && userRole !== 'INSTITUTION') {
      return res.status(403).json({ error: 'Unauthorized to delete achievements' });
    }

    await prisma.achievement.delete({
      where: { id }
    });

    res.status(200).json({ error: 'Achievement deleted successfully' });
  } catch (error) {
    console.error('Delete Achievement Error:', error);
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

export const updateCertification = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { name, issuer, date, credentialId, domain, verificationUrl } = req.body;
    const userRole = req.user.role;

    if (userRole !== 'ADMIN' && userRole !== 'INSTITUTION') {
      return res.status(403).json({ error: 'Unauthorized to update certifications' });
    }

    if (verificationUrl) {
      const isSafe = await isUrlSafe(verificationUrl);
      if (!isSafe) {
        return res.status(400).json({ error: 'The verification URL provided is flagged as malicious by Google Safe Browsing.' });
      }
    }

    const certification = await prisma.certification.update({
      where: { id },
      data: {
        name,
        issuer,
        date: date ? new Date(date) : undefined,
        credentialId,
        verificationUrl,
        domain
      }
    });

    res.json(certification);
  } catch (error) {
    console.error('Update Certification Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateAchievement = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { eventName, organizationName, tags } = req.body;
    const userRole = req.user.role;

    if (userRole !== 'ADMIN' && userRole !== 'INSTITUTION') {
      return res.status(403).json({ error: 'Unauthorized to update achievements' });
    }

    const achievement = await prisma.achievement.update({
      where: { id },
      data: {
        eventName,
        organizationName,
        tags
      }
    });

    res.json(achievement);
  } catch (error) {
    console.error('Update Achievement Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
