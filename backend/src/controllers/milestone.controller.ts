import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { io } from '../index.js';
import { clearDashboardCache } from './dashboard.controller.js';
import { calculateProjectProgress } from '../utils/progress.js';
import { NotificationService } from '../services/notification.service.js';

const emitProjectUpdate = async (projectId: string) => {
  // 1. Calculate new progress
  const milestones = await prisma.milestone.findMany({
    where: { projectId },
    include: { subTasks: true }
  });

  const progress = calculateProjectProgress(milestones);

  // 2. Determine status
  let status = "Not Started";
  if (progress === 100) {
    status = "Completed";
  } else if (progress > 0) {
    status = "In Progress";
  }

  // 3. Update Project
  await prisma.project.update({
    where: { id: projectId },
    data: { progress, status }
  });

  // 4. Create Progress Snapshot for historical tracking
  await prisma.progressSnapshot.create({
    data: {
      projectId,
      progress
    }
  });

  // 5. Emit socket event with updated data
  io.emit('milestoneUpdated', { projectId, progress, status });
  
  // 6. Clear dashboard cache for involved users
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { team: { include: { members: true } } }
  });
  
  if (project) {
    await clearDashboardCache(project.team.leadId);
    for (const m of project.team.members) {
      await clearDashboardCache(m.userId);
    }
  }
};

export const getMilestones = async (req: any, res: Response) => {
  const { projectId } = req.params;

  try {
    const milestones = await prisma.milestone.findMany({
      where: { projectId },
      include: {
        subTasks: true
      },
      orderBy: {
        targetDate: 'asc'
      }
    });

    res.json(milestones);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createMilestone = async (req: any, res: Response) => {
  const { projectId } = req.params;
  const { title, targetDate, subTasks = [] } = req.body;
  const userId = req.user.id;

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { team: { include: { members: true } } }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    const isMember = project.team.members.some((m: any) => m.userId === userId && m.status === 'ACCEPTED');
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    const milestone = await prisma.milestone.create({
      data: {
        projectId,
        title,
        targetDate: new Date(targetDate),
        subTasks: {
          create: subTasks.map((st: any) => ({ 
            title: typeof st === 'string' ? st : st.title 
          }))
        }
      },
      include: {
        subTasks: true
      }
    });

    // Create notifications for team members
    const creator = await prisma.user.findUnique({ where: { id: userId } });
    const teamMembers = project.team.members;
    const leadId = project.team.leadId;

    const recipients = [...teamMembers.map(m => m.userId), leadId].filter(id => id !== userId);
    
    for (const recipientId of recipients) {
      await NotificationService.createNotification({
        userId: recipientId,
        title: 'New Project Task',
        message: `${creator?.fullName || 'A team member'} added a new milestone: ${title}`,
        type: 'ASSIGNMENT',
        link: `/dashboard/projects/${projectId}`
      });
    }

    emitProjectUpdate(projectId);
    res.status(201).json(milestone);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleMilestone = async (req: any, res: Response) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: { project: { include: { team: { include: { members: true } } } } }
    });

    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const isMember = milestone.project.team.members.some((m: any) => m.userId === userId && m.status === 'ACCEPTED');
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    const updated = await prisma.milestone.update({
      where: { id },
      data: { isCompleted: !milestone.isCompleted }
    });

    emitProjectUpdate(milestone.projectId);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleSubMilestone = async (req: any, res: Response) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const subMilestone = await prisma.subMilestone.findUnique({
      where: { id },
      include: { milestone: { include: { project: { include: { team: { include: { members: true } } } } } } }
    });

    if (!subMilestone) return res.status(404).json({ error: 'Sub-milestone not found' });

    const isMember = subMilestone.milestone.project.team.members.some((m: any) => m.userId === userId && m.status === 'ACCEPTED');
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    const updated = await prisma.subMilestone.update({
      where: { id },
      data: { isCompleted: !subMilestone.isCompleted }
    });

    emitProjectUpdate(subMilestone.milestone.projectId);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteMilestone = async (req: any, res: Response) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: { project: { include: { team: { include: { members: true } } } } }
    });

    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    const isLead = milestone.project.team.leadId === userId;
    if (!isLead) return res.status(403).json({ error: 'Only team lead can delete milestones' });

    await prisma.milestone.delete({
      where: { id }
    });

    emitProjectUpdate(milestone.projectId);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
