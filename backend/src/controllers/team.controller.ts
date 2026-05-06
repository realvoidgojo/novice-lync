import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { NotificationService } from '../services/notification.service.js';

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
        mentor: true,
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
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const skip = (page - 1) * limit;

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lead: true,
          mentor: true,
          members: { include: { user: true } },
          projects: true
        }
      }),
      prisma.team.count()
    ]);

    res.json({
      teams,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Teams Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getMentors = async (req: any, res: Response) => {
  try {
    const mentors = await prisma.user.findMany({
      where: { role: 'MENTOR' },
      select: { id: true, fullName: true, email: true, avatar: true }
    });
    res.json(mentors);
  } catch (error) {
    console.error('Get Mentors Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createTeam = async (req: any, res: Response) => {
  try {
    const { name, type, mentorId, memberIds } = req.body;
    const userId = req.user.id;
    
    if (type === 'ACADEMIC') {
      // Check if user already is in an ACADEMIC team
      const existingAcademicTeam = await prisma.team.findFirst({
        where: {
          type: 'ACADEMIC',
          OR: [
            { leadId: userId },
            { members: { some: { userId: userId, status: 'ACCEPTED' } } }
          ]
        }
      });
      
      if (existingAcademicTeam) {
        return res.status(400).json({ error: 'You can only be part of ONE Academic Team.' });
      }
      
      if (!mentorId) {
        return res.status(400).json({ error: 'Mentor is required for an Academic Team.' });
      }

      // Check if any members are already in an ACADEMIC team
      if (memberIds && memberIds.length > 0) {
        const membersInAcademicTeam = await prisma.teamMember.findFirst({
          where: {
            userId: { in: memberIds },
            status: 'ACCEPTED',
            team: { type: 'ACADEMIC' }
          },
          include: { user: true }
        });
        
        if (membersInAcademicTeam) {
          return res.status(400).json({ error: `${membersInAcademicTeam.user.fullName || 'One of the members'} is already part of an Academic Team.` });
        }
      }
    }
    
    // Verify connections
    if (memberIds && memberIds.length > 0) {
      const connections = await prisma.connectionRequest.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [
            { senderId: userId, receiverId: { in: memberIds } },
            { receiverId: userId, senderId: { in: memberIds } }
          ]
        }
      });
      // In a strict implementation, we would check if all memberIds are in connections
      // but for simplicity we will just add them as PENDING
    }
    
    const team = await prisma.team.create({
      data: {
        name,
        type,
        leadId: userId,
        mentorId: type === 'ACADEMIC' ? mentorId : null,
        members: {
          create: [
            { userId: userId, status: 'ACCEPTED' }, // Lead is automatically accepted
            ...(memberIds || []).map((id: string) => ({ userId: id, status: 'PENDING' }))
          ]
        }
      },
      include: {
        lead: true,
        mentor: true,
        members: { include: { user: true } }
      }
    });

    // Create notifications for team members
    const lead = await prisma.user.findUnique({ where: { id: userId } });
    for (const mId of (memberIds || [])) {
      await NotificationService.createNotification({
        userId: mId,
        title: 'Team Invitation',
        message: `${lead?.fullName || 'Someone'} invited you to join the team "${name}".`,
        type: 'REQUEST',
        link: '/dashboard/teams'
      });
    }
    
    res.json(team);
  } catch (error) {
    console.error('Create Team Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteTeam = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) return res.status(404).json({ error: 'Team not found' });
    
    if (team.leadId !== userId) {
      return res.status(403).json({ error: 'Only the team lead can delete the team.' });
    }
    
    if (team.type === 'ACADEMIC') {
      return res.status(400).json({ error: 'Academic teams cannot be deleted.' });
    }
    
    await prisma.team.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete Team Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const acceptInvite = async (req: any, res: Response) => {
  try {
    const { teamId } = req.params;
    const userId = req.user.id;
    
    const teamMember = await prisma.teamMember.findFirst({
      where: { teamId, userId, status: 'PENDING' }
    });
    
    if (!teamMember) return res.status(404).json({ error: 'Invite not found' });
    
    // If it's an academic team, check if user is already in another academic team
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (team?.type === 'ACADEMIC') {
      const existingAcademicTeam = await prisma.team.findFirst({
        where: {
          type: 'ACADEMIC',
          OR: [
            { leadId: userId },
            { members: { some: { userId: userId, status: 'ACCEPTED' } } }
          ]
        }
      });
      if (existingAcademicTeam) {
        return res.status(400).json({ error: 'You are already in an Academic Team.' });
      }
    }
    
    const updated = await prisma.teamMember.update({
      where: { id: teamMember.id },
      data: { status: 'ACCEPTED' }
    });

    // Notify team lead
    if (team) {
      const joiningUser = await prisma.user.findUnique({ where: { id: userId } });
      await NotificationService.createNotification({
        userId: team.leadId,
        title: 'Team Member Joined',
        message: `${joiningUser?.fullName || 'A member'} has accepted the invite to join "${team.name}".`,
        type: 'SYSTEM',
        link: '/dashboard/teams'
      });
    }
    
    res.json(updated);
  } catch (error) {
    console.error('Accept Invite Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
