import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';

export const updateProfile = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;
    const { fullName, avatar, primarySkill, department, githubUsername, primaryRole, interestedDomain, secondarySkills, bio, designation, linkedinUrl } = req.body;
    
    const parsedSkills = typeof secondarySkills === 'string' 
      ? secondarySkills.split(',').map((s: string) => s.trim()).filter(Boolean) 
      : (Array.isArray(secondarySkills) ? secondarySkills : undefined);

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName,
        avatar,
        primarySkill,
        department,
        githubUsername,
        primaryRole,
        interestedDomain,
        bio,
        designation,
        linkedinUrl,
        ...(parsedSkills !== undefined && { secondarySkills: parsedSkills })
      } as any
    });
    
    res.json(user);
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const changePassword = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Missing password fields' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      res.status(401).json({ error: 'Incorrect current password' });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });

    res.json({ success: true, error: 'Password updated successfully' });
  } catch (error) {
    console.error('Change Password Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const verifyAndUpdateGithub = async (req: any, res: Response): Promise<void> => {
  try {
    const { code, redirectUri } = req.body;
    const userId = req.user.id;

    if (!code) {
      res.status(400).json({ error: 'Code is required' });
      return;
    }

    if (!process.env.GITHUB_OAUTH_CLIENT_ID || !process.env.GITHUB_OAUTH_CLIENT_SECRET) {
      res.status(500).json({ error: "GitHub OAuth secrets not configured properly" });
      return;
    }

    // Determine which credentials to use
    const isMobile = redirectUri === 'novicelync://oauth-callback';
    const clientId = isMobile 
      ? (process.env.GITHUB_MOBILE_CLIENT_ID || process.env.GITHUB_OAUTH_CLIENT_ID) 
      : process.env.GITHUB_OAUTH_CLIENT_ID;
    const clientSecret = isMobile 
      ? (process.env.GITHUB_MOBILE_CLIENT_SECRET || process.env.GITHUB_OAUTH_CLIENT_SECRET) 
      : process.env.GITHUB_OAUTH_CLIENT_SECRET;

    // 1. Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        ...(redirectUri && { redirect_uri: redirectUri })
      })
    });

    const tokenData = await tokenResponse.json();
    if (tokenData.error) {
      res.status(400).json({ error: tokenData.error_description || 'Invalid GitHub code' });
      return;
    }

    const { access_token } = tokenData;

    // 2. Get GitHub user info
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    const userData = await userResponse.json();
    const githubUsername = userData.login;
    const avatarUrl = userData.avatar_url;

    if (!githubUsername) {
      res.status(400).json({ error: 'Could not fetch GitHub user info' });
      return;
    }

    // 3. Check if this GitHub username is already linked to another person
    const existingUser = await prisma.user.findFirst({
      where: {
        githubUsername,
        id: { not: userId }
      }
    });

    if (existingUser) {
      res.status(400).json({ error: 'This GitHub account is already linked to another user' });
      return;
    }

    // 4. Update the user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        githubUsername,
        githubVerified: true,
        avatar: avatarUrl // Sync avatar as well
      }
    });

    res.json({
      success: true,
      githubUsername,
      avatar: avatarUrl,
      error: `GitHub account @${githubUsername} verified and linked successfully.`
    });

  } catch (error) {
    console.error('GitHub Verify Update Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getPublicProfile = async (req: any, res: Response): Promise<void> => {
  try {
    const { githubUsername } = req.params;

    if (!githubUsername) {
      res.status(400).json({ error: 'GitHub username is required' });
      return;
    }

    const userProfile = await prisma.user.findUnique({
      where: { githubUsername },
      select: {
        id: true,
        fullName: true,
        githubUsername: true,
        department: true,
        year: true,
        primaryRole: true,
        interestedDomain: true,
        primarySkill: true,
        secondarySkills: true,
        bio: true,
        portfolioUrl: true,
        linkedinUrl: true,
        twitterUrl: true,
        avatar: true,
        points: true,
        certifications: {
          where: {
            status: { not: 'REJECTED' }
          },
          select: {
            id: true,
            name: true,
            issuer: true,
            date: true,
            status: true,
            credentialId: true,
            verificationUrl: true
          } as any
        },
        achievements: {
          where: {
            status: { not: 'REJECTED' }
          },
          select: {
            id: true,
            eventName: true,
            organizationName: true,
            tags: true,
            status: true,
            points: true
          }
        },
        _count: {
          select: {
            teams: true,
            communities: true,
            sentRequests: true,
            receivedRequests: true
          }
        }
      }
    });

    if (!userProfile) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(userProfile);
  } catch (error) {
    console.error('Get Public Profile Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updatePublicKey = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = req.user.id;
    const { publicKey } = req.body;

    if (!publicKey) {
      res.status(400).json({ error: 'Public key is required' });
      return;
    }

    await prisma.user.update({
      where: { id: userId },
      data: { publicKey }
    });

    res.json({ success: true, message: 'Public key updated successfully' });
  } catch (error) {
    console.error('Update Public Key Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
