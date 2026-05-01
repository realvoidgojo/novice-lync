import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_for_dev';

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Don't send password back
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const verifyGithub = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, expectedUsername } = req.body;
    if (!code || !expectedUsername) {
      res.status(400).json({ error: 'Code and expectedUsername are required' });
      return;
    }

    if (!process.env.GITHUB_OAUTH_CLIENT_ID || !process.env.GITHUB_OAUTH_CLIENT_SECRET) {
      console.error("[GitHub Setup Error] Missing GITHUB_OAUTH_CLIENT_ID or GITHUB_OAUTH_CLIENT_SECRET in backend environment variables.");
      res.status(500).json({ error: "Server authentication misconfigured: Missing secrets. Add GITHUB_OAUTH_CLIENT_SECRET to the Render/Server environment variables." });
      return;
    }

    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_OAUTH_CLIENT_ID,
        client_secret: process.env.GITHUB_OAUTH_CLIENT_SECRET,
        code
      })
    });

    const tokenData = await tokenResponse.json();
    if (tokenData.error) {
      console.error("[GitHub Token Error Details]:", tokenData);
      res.status(400).json({ error: tokenData.error_description || 'Invalid GitHub code' });
      return;
    }

    const { access_token } = tokenData;

    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    const userData = await userResponse.json();

    if (userData.login && userData.login.toLowerCase() === expectedUsername.toLowerCase()) {
      res.json({ verified: true, avatarUrl: userData.avatar_url });
    } else {
      res.status(400).json({ error: 'GitHub account does not match the provided username' });
    }
  } catch (error) {
    console.error('GitHub verify error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const registerStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      email, password, fullName, department, year,
      academicYearStart, academicYearEnd, primaryRole,
      interestedDomain, primarySkill, secondarySkills,
      githubUsername, githubVerified, avatar
    } = req.body;
    
    if (!email || !password || !fullName || !department || !year) {
      res.status(400).json({ error: 'Missing required student fields' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ error: 'User already exists with this email' });
      return;
    }
    
    if (githubUsername) {
      const existingGithub = await prisma.user.findFirst({ where: { githubUsername } });
      if (existingGithub) {
        res.status(400).json({ error: 'GitHub username is already linked to another account' });
        return;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const parsedSkills = typeof secondarySkills === 'string' 
      ? secondarySkills.split(',').map(s => s.trim()).filter(Boolean) 
      : (Array.isArray(secondarySkills) ? secondarySkills : []);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        fullName,
        department,
        year,
        academicYearStart: academicYearStart ? parseInt(academicYearStart) : null,
        academicYearEnd: academicYearEnd ? parseInt(academicYearEnd) : null,
        primaryRole,
        interestedDomain,
        primarySkill,
        secondarySkills: parsedSkills,
        githubUsername: githubUsername || null,
        githubVerified,
        avatar: avatar || null,
        role: 'STUDENT'
      }
    });

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({ token, user: userWithoutPassword });
  } catch (error: any) {
    console.error('Student Register error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      details: error.message,
      code: error.code
    });
  }
};

export const registerStaff = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, fullName, designation, accessCode } = req.body;
    
    if (!email || !password || !fullName || !designation) {
      res.status(400).json({ error: 'Missing required staff fields' });
      return;
    }
    
    const EXPECTED_ACCESS_CODE = process.env.STAFF_ACCESS_CODE || 'LYNC_STAFF_2026';
    if (accessCode !== EXPECTED_ACCESS_CODE) {
      res.status(403).json({ error: 'Invalid Staff Access Code' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ error: 'User already exists with this email' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        fullName,
        designation,
        role: 'INSTITUTION'
      }
    });

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({ token, user: userWithoutPassword });
  } catch (error: any) {
    console.error('Staff Register error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error',
      details: error.message,
      code: error.code
    });
  }
};

export const registerMentor = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      email, password, fullName, expertise, bio, designation,
      linkedinUrl, githubUsername, avatar
    } = req.body;

    if (!email || !password || !fullName) {
      res.status(400).json({ error: 'Missing required mentor fields' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ error: 'User already exists with this email' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const parsedExpertise = typeof expertise === 'string'
      ? expertise.split(',').map(s => s.trim()).filter(Boolean)
      : (Array.isArray(expertise) ? expertise : []);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        fullName,
        expertise: parsedExpertise,
        bio: bio || null,
        designation: designation || null,
        linkedinUrl: linkedinUrl || null,
        githubUsername: githubUsername || null,
        avatar: avatar || null,
        role: 'MENTOR',
        isVerified: false
      }
    });

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({ token, user: userWithoutPassword });
  } catch (error: any) {
    console.error('Mentor Register error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message,
      code: error.code // Prisma error codes are useful
    });
  }
};

export const getMe = async (req: any, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      res.status(400).json({ error: 'Email and new password are required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset Password Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

