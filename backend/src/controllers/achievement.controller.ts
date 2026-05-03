import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { isUrlSafe } from '../utils/urlValidator.js';

export const getAchievements = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    console.log(`[Backend DEBUG] Fetching achievements for userId: "${userId}"`);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, fullName: true, githubUsername: true, email: true }
    });

    if (!user) {
      console.error(`[Backend DEBUG] CRITICAL: User with id "${userId}" NOT FOUND in database!`);
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`[Backend DEBUG] User found: Name="${user.fullName}", Email="${user.email}", GitHub="${user.githubUsername}"`);

    const [certifications, achievements] = await Promise.all([
      prisma.certification.findMany({ where: { userId: user.id }, orderBy: { date: 'desc' } }),
      prisma.achievement.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } })
    ]);

    console.log(`[Backend DEBUG] Query complete. Found ${certifications.length} certifications and ${achievements.length} achievements for userId "${user.id}"`);

    if (certifications.length > 0 && certifications[0]) {
      console.log(`[Backend DEBUG] Sample Cert Name: "${certifications[0].name}", Status: "${certifications[0].status}"`);
    }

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
    console.error('[Backend DEBUG] Get Achievement Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createCertification = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { name, issuer, date, credentialId, domain, verificationUrl } = req.body;

    // Safety check for verification URL
    if (verificationUrl) {
      const isSafe = await isUrlSafe(verificationUrl);
      if (!isSafe) {
        return res.status(400).json({ error: 'The verification URL provided is flagged as malicious by Google Safe Browsing.' });
      }
    }

    // Automated Verification Logic (Trust-but-Verify)
    let status: 'PENDING' | 'APPROVED' = 'PENDING';
    let points = 0;

    if (verificationUrl) {
      const url = verificationUrl.toLowerCase();

      // 1. Udemy Validation
      if (issuer === 'Udemy' && (url.includes('udemy.com/certificate/') || url.includes('ude.my/'))) {
        status = 'APPROVED';
        points = 50; // Standard points for verified course
      }

      // 2. NPTEL Validation
      else if (issuer === 'NPTEL' && (url.includes('nptel.ac.in') || url.includes('swayam.gov.in'))) {
        status = 'APPROVED';
        points = 100; // Higher points for NPTEL/Swayam
      }

      // 3. Credly / Acclaim Validation
      else if (issuer === 'Credly' && (url.includes('credly.com/badges/') || url.includes('youracclaim.com'))) {
        status = 'APPROVED';
        points = 75;
      }

      // 4. Tech Giants (Google/Microsoft)
      else if ((issuer === 'Google' || issuer === 'Microsoft') && verificationUrl) {
        // Basic check for these as well if they provide standard links
        if (url.includes('google.com') || url.includes('microsoft.com') || url.includes('certiport.com')) {
          status = 'APPROVED';
          points = 100;
        }
      }
    }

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

    // If auto-approved, update user points
    if (status === 'APPROVED' && points > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: { points: { increment: points } }
      });
    }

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
        status: 'APPROVED',
        points: 0 // User requested zero validation, so points can be handled manually or kept at 0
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

    res.status(200).json({ message: 'Certification deleted successfully' });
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

    res.status(200).json({ message: 'Achievement deleted successfully' });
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
