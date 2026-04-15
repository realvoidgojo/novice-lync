import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getRecommendedConnections = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    
    // Fetch all students and their team history
    const allStudents = await prisma.user.findMany({
      where: { role: "STUDENT" },
      include: { 
        teams: true,
        sentRequests: true,
        receivedRequests: true
      }
    });

    if (allStudents.length <= 1) {
      res.json([]);
      return;
    }

    const currentUser = allStudents.find(u => u.id === userId);
    if (!currentUser) {
      res.json([]);
      return;
    }

    // Exclude users who already have a connection or pending request
    const existingConnections = allStudents.filter(u => {
      const hasSent = u.receivedRequests.some(r => r.senderId === userId);
      const hasReceived = u.sentRequests.some(r => r.receiverId === userId);
      return hasSent || hasReceived;
    }).map(u => u.id);

    // Filter out existing connections and the current user
    const potentialUsers = allStudents.filter(u => u.id !== userId && !existingConnections.includes(u.id));

    // Calculate Compatibility Score
    const scoredUsers = potentialUsers.map(user => {
      let score = 0;

      // Skill Overlap (+3 points per matching skill)
      if (user.secondarySkills && currentUser.secondarySkills) {
        const commonSkills = user.secondarySkills.filter((skill: string) => currentUser.secondarySkills.includes(skill));
        score += commonSkills.length * 3;
      }

      // Primary Skill Match (+5 points)
      if (user.primarySkill && currentUser.primarySkill && user.primarySkill === currentUser.primarySkill) {
        score += 5;
      }

      // Shared Teams (+4 points per shared team)
      if (user.teams && currentUser.teams) {
        const currentUserTeamIds = currentUser.teams.map(t => t.teamId);
        const sharedTeams = user.teams.filter(t => currentUserTeamIds.includes(t.teamId));
        score += sharedTeams.length * 4;
      }

      // Random Factor (+0 to 2 points)
      score += Math.random() * 2;

      return {
        id: user.id,
        name: user.fullName || "Unknown",
        avatar: user.avatar,
        location: user.department || "Unknown Location",
        githubUsername: user.githubUsername,
        primarySkill: user.primarySkill || "Student",
        skills: user.secondarySkills ? user.secondarySkills.map((s: string) => ({ id: s, name: s })) : [],
        timeAgo: "Recently active",
        score: score
      };
    });

    // Sort descending by score
    scoredUsers.sort((a, b) => b.score - a.score);
    
    // Slice top 10
    const topRecommendations = scoredUsers.slice(0, 10);

    res.json(topRecommendations);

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
        name: req.sender.fullName || "Unknown",
        avatar: req.sender.avatar,
        location: req.sender.department || "Unknown Location",
        githubUsername: req.sender.githubUsername,
        primarySkill: req.sender.primarySkill || "Student",
        skills: req.sender.secondarySkills.map((s: string) => ({ id: s, name: s })),
        timeAgo: "2 hours ago",
        type: "incoming"
      })),
      ...outgoing.map(req => ({
        id: req.id,
        name: req.receiver.fullName || "Unknown",
        avatar: req.receiver.avatar,
        location: req.receiver.department || "Unknown Location",
        githubUsername: req.receiver.githubUsername,
        primarySkill: req.receiver.primarySkill || "Student",
        skills: req.receiver.secondarySkills.map((s: string) => ({ id: s, name: s })),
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
    
    console.log(`[Connection Debug] Request from ${senderId} to ${receiverId}`);

    if (!receiverId) {
      console.log(`[Connection Debug] Rejected: Missing receiverId`);
      res.status(400).json({ error: "Receiver ID is required" });
      return;
    }

    if (senderId === receiverId) {
      console.log(`[Connection Debug] Rejected: Self-connection attempt`);
      res.status(400).json({ error: "You cannot connect with yourself" });
      return;
    }

    // Check if receiver exists
    const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
    if (!receiver) {
      console.log(`[Connection Debug] Rejected: User ${receiverId} not found`);
      res.status(404).json({ error: "Receiver not found" });
      return;
    }
    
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
      console.log(`[Connection Debug] Rejected: Request already exists (Status: ${existing.status})`);
      res.status(400).json({ error: "Connection request or friendship already exists" });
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
        id: { not: userId },
        role: "STUDENT"
      }
    });
    
    const allUsers = users.map(user => ({
      id: user.id,
      name: user.fullName || "Unknown",
      avatar: user.avatar,
      location: user.department || "Unknown Location",
      githubUsername: user.githubUsername,
      primarySkill: user.primarySkill || "Student",
      skills: user.secondarySkills.map((s: string) => ({ id: s, name: s })),
      timeAgo: "Joined recently"
    }));
    
    res.json(allUsers);
  } catch (error) {
    console.error('GetAllUsers Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getFriends = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    
    // Get requests where we are sender or receiver and status is ACCEPTED
    const incoming = await prisma.connectionRequest.findMany({
      where: { receiverId: userId, status: "ACCEPTED" },
      include: { sender: true }
    });
    
    const outgoing = await prisma.connectionRequest.findMany({
      where: { senderId: userId, status: "ACCEPTED" },
      include: { receiver: true }
    });
    
    const friends = [
      ...incoming.map(req => ({
        id: req.sender.id,
        name: req.sender.fullName || "Unknown",
        avatar: req.sender.avatar,
        location: req.sender.department || "Unknown Location",
        githubUsername: req.sender.githubUsername,
        primarySkill: req.sender.primarySkill || "Student",
        skills: req.sender.secondarySkills.map((s: string) => ({ id: s, name: s }))
      })),
      ...outgoing.map(req => ({
        id: req.receiver.id,
        name: req.receiver.fullName || "Unknown",
        avatar: req.receiver.avatar,
        location: req.receiver.department || "Unknown Location",
        githubUsername: req.receiver.githubUsername,
        primarySkill: req.receiver.primarySkill || "Student",
        skills: req.receiver.secondarySkills.map((s: string) => ({ id: s, name: s }))
      }))
    ];
    
    res.json(friends);
  } catch (error) {
    console.error('GetFriends Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getMessages = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { friendId } = req.params;
    
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: friendId },
          { senderId: friendId, receiverId: userId }
        ]
      },
      orderBy: { createdAt: 'asc' }
    });
    
    res.json(messages);
  } catch (error) {
    console.error('GetMessages Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const sendMessage = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { friendId } = req.params;
    const { content } = req.body;
    
    if (!content) {
      res.status(400).json({ error: "Content is required" });
      return;
    }

    const message = await prisma.message.create({
      data: {
        senderId: userId,
        receiverId: friendId,
        content
      }
    });
    
    res.json(message);
  } catch (error) {
    console.error('SendMessage Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
