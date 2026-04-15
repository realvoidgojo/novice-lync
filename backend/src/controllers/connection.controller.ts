import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

    // Exclude users who already have a connection or pending request
    const existingConnections = allStudents.filter(u => {
      const hasSent = u.receivedRequests.some(r => r.senderId === userId);
      const hasReceived = u.sentRequests.some(r => r.receiverId === userId);
      return hasSent || hasReceived;
    }).map(u => u.id);

    // Prepare data for Python engine
    const inputData = {
      currentUserId: userId,
      users: allStudents.map(u => ({
        id: u.id,
        skills: u.skills,
        primarySkill: u.primarySkill,
        teams: u.teams.map(t => t.teamId)
      }))
    };

    // Run Python recommendation engine
    const scriptPath = path.join(__dirname, '../scripts/recommend_engine.py');
    const pythonProcess = spawn('python', [scriptPath]);

    let outputData = '';
    let errorData = '';

    pythonProcess.stdin.write(JSON.stringify(inputData));
    pythonProcess.stdin.end();

    pythonProcess.stdout.on('data', (data) => {
      outputData += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorData += data.toString();
    });

    pythonProcess.on('close', async (code) => {
      if (code !== 0) {
        console.error('Python Script Error:', errorData);
        return res.status(500).json({ error: 'Recommendation Engine Error' });
      }

      try {
        const recommendations = JSON.parse(outputData);
        
        // recommendations is an array of {id, final_score, ...}
        // Filter out existing connections and current user
        const recommendedIds = recommendations
          .filter((rec: any) => rec.id !== userId && !existingConnections.includes(rec.id))
          .map((rec: any) => rec.id);

        // Fetch full data for these IDs in the correct order
        const recommendedUsers = await Promise.all(
          recommendedIds.map(async (id: string) => {
            const user = allStudents.find(u => u.id === id);
            if (!user) return null;
            return {
              id: user.id,
              name: user.name,
              avatar: user.avatar,
              location: user.location || "Unknown Location",
              primarySkill: user.primarySkill || "Student",
              skills: user.skills.map(s => ({ id: s, name: s })),
              timeAgo: "Recently active",
              score: recommendations.find((r: any) => r.id === id)?.final_score
            };
          })
        );

        res.json(recommendedUsers.filter(u => u !== null).slice(0, 10));
      } catch (parseError) {
        console.error('JSON Parse Error:', parseError, outputData);
        res.status(500).json({ error: 'Failed to parse recommendations' });
      }
    });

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
        name: req.sender.name,
        avatar: req.sender.avatar,
        location: req.sender.location || "Unknown Location",
        primarySkill: req.sender.primarySkill || "Student",
        skills: req.sender.skills.map(s => ({ id: s, name: s }))
      })),
      ...outgoing.map(req => ({
        id: req.receiver.id,
        name: req.receiver.name,
        avatar: req.receiver.avatar,
        location: req.receiver.location || "Unknown Location",
        primarySkill: req.receiver.primarySkill || "Student",
        skills: req.receiver.skills.map(s => ({ id: s, name: s }))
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
