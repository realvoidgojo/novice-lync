import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getMyTeams = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const teams = await prisma.team.findMany({
      where: {
        OR: [
          { leadId: userId },
          { members: { some: { userId: userId } } }
        ]
      },
      include: {
        lead: true,
        members: { include: { user: true } },
        projects: true
      }
    });
    
    res.json(teams);
  } catch (error) {
    console.error('Teams Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getAllTeams = async (req: any, res: Response) => {
  try {
    const teams = await prisma.team.findMany({
      include: {
        lead: true,
        members: { include: { user: true } },
        projects: true
      }
    });
    res.json(teams);
  } catch (error) {
    console.error('Teams Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const joinTeam = async (req: any, res: Response) => {
  try {
    const { teamId } = req.body;
    const userId = req.user.id;
    
    const teamMember = await prisma.teamMember.create({
      data: {
        userId,
        teamId
      }
    });
    
    res.json(teamMember);
  } catch (error) {
    console.error('Join Team Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createTeam = async (req: any, res: Response) => {
  try {
    const { name } = req.body;
    const userId = req.user.id;
    
    const team = await prisma.team.create({
      data: {
        name,
        leadId: userId,
        members: {
          create: {
            userId
          }
        }
      }
    });
    
    res.json(team);
  } catch (error) {
    console.error('Create Team Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
