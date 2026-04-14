import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getRecommendedConnections = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    // Simple recommendation: anyone who is not the user
    const users = await prisma.user.findMany({
      where: {
        id: { not: userId },
        role: "STUDENT"
      },
      take: 10
    });
    
    const recommendations = users.map(user => ({
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      location: user.location || "Unknown Location",
      primarySkill: user.primarySkill || "Student",
      skills: user.skills.map(s => ({ id: s, name: s })),
      timeAgo: "1 hour ago"
    }));
    
    res.json(recommendations);
  } catch (error) {
    console.error('Connection Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getPendingRequests = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    
    const incoming = await prisma.connectionRequest.findMany({
      where: { receiverId: userId, status: "PENDING" },
      include: { sender: true }
    });
    
    const outgoing = await prisma.connectionRequest.findMany({
      where: { senderId: userId, status: "PENDING" },
      include: { receiver: true }
    });
    
    const requests = [
      ...incoming.map(req => ({
        id: req.id,
        name: req.sender.name,
        avatar: req.sender.avatar,
        location: req.sender.location || "Unknown Location",
        primarySkill: req.sender.primarySkill || "Student",
        skills: req.sender.skills.map(s => ({ id: s, name: s })),
        timeAgo: "2 hours ago",
        type: "incoming"
      })),
      ...outgoing.map(req => ({
        id: req.id,
        name: req.receiver.name,
        avatar: req.receiver.avatar,
        location: req.receiver.location || "Unknown Location",
        primarySkill: req.receiver.primarySkill || "Student",
        skills: req.receiver.skills.map(s => ({ id: s, name: s })),
        timeAgo: "2 hours ago",
        type: "outgoing"
      }))
    ];
    
    res.json(requests);
  } catch (error) {
    console.error('Connection Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const acceptConnection = async (req: any, res: Response) => {
  try {
    const { requestId } = req.body;
    const request = await prisma.connectionRequest.update({
      where: { id: requestId },
      data: { status: "ACCEPTED" }
    });
    res.json(request);
  } catch (error) {
    console.error('Accept Connection Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const declineConnection = async (req: any, res: Response) => {
  try {
    const { requestId } = req.body;
    await prisma.connectionRequest.update({
      where: { id: requestId },
      data: { status: "REJECTED" }
    });
    res.json({ message: "Request declined" });
  } catch (error) {
    console.error('Decline Connection Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const requestConnection = async (req: any, res: Response) => {
  try {
    const { receiverId } = req.body;
    const senderId = req.user.id;
    
    // Check if already exists
    const existing = await prisma.connectionRequest.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId }
        ]
      }
    });

    if (existing) {
      res.status(400).json({ error: "Request already exists" });
      return;
    }

    const request = await prisma.connectionRequest.create({
      data: {
        senderId,
        receiverId,
        status: "PENDING"
      }
    });
    
    res.json(request);
  } catch (error) {
    console.error('Request Connection Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getAllUsers = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const users = await prisma.user.findMany({
      where: {
        id: { not: userId }
      }
    });
    
    const allUsers = users.map(user => ({
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      location: user.location || "Unknown Location",
      primarySkill: user.primarySkill || "Student",
      skills: user.skills.map(s => ({ id: s, name: s })),
      timeAgo: "Joined recently"
    }));
    
    res.json(allUsers);
  } catch (error) {
    console.error('GetAllUsers Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
