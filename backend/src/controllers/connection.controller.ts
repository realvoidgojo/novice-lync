import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { io, userSocketMap } from '../index.js';
import { NotificationService } from '../services/notification.service.js';
export const getRecommendedConnections = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    
    // Fetch current user details for comparison
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { teams: true }
    });

    if (!currentUser) {
      res.json([]);
      return;
    }

    // Fetch potential students directly with filtering at DB level
    const potentialUsers = await prisma.user.findMany({
      where: { 
        role: "STUDENT",
        id: { not: userId },
        // Exclude those with existing active requests (PENDING or ACCEPTED)
        sentRequests: { none: { receiverId: userId, status: { in: ["PENDING", "ACCEPTED"] } } },
        receivedRequests: { none: { senderId: userId, status: { in: ["PENDING", "ACCEPTED"] } } }
      },
      include: { 
        teams: true
      },
      take: 100 // Fetch a bounded pool for scoring
    });

    if (potentialUsers.length === 0) {
      res.json([]);
      return;
    }

    // Calculate Compatibility Score and unread counts
    const scoredUsers = await Promise.all(potentialUsers.map(async user => {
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

      const unreadCount = await (prisma as any).message.count({
        where: {
          senderId: user.id,
          receiverId: userId,
          isRead: false
        }
      });

      return {
        id: user.id,
        name: user.fullName || "Unknown",
        avatar: user.avatar,
        location: user.department || "Unknown Location",
        githubUsername: user.githubUsername,
        primarySkill: user.primarySkill || "Student",
        skills: user.secondarySkills ? user.secondarySkills.map((s: string) => ({ id: s, name: s })) : [],
        timeAgo: "Recently active",
        score: score,
        unreadCount
      };
    }));

    // Sort descending by score
    scoredUsers.sort((a, b) => b.score - a.score);
    
    // Pagination from the scored pool
    const paginatedRecommendations = scoredUsers.slice(skip, skip + limit);

    res.json(paginatedRecommendations);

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
    const userId = req.user.id;

    const request = await prisma.connectionRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      res.status(404).json({ error: 'Connection request not found' });
      return;
    }

    if (request.receiverId !== userId) {
      res.status(403).json({ error: 'You are not authorized to accept this request' });
      return;
    }

    const updatedRequest = await prisma.connectionRequest.update({
      where: { id: requestId },
      data: { status: "ACCEPTED" }
    });

    // Notify the sender
    const accepter = await prisma.user.findUnique({ where: { id: userId } });
    await NotificationService.createNotification({
      userId: request.senderId,
      title: 'Connection Accepted',
      message: `${accepter?.fullName || 'Someone'} accepted your connection request.`,
      type: 'SYSTEM',
      link: '/dashboard/connections/friends'
    });

    res.json(updatedRequest);
  } catch (error) {
    console.error('Accept Connection Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// markMessageViewed removed as it is replaced by markViewOnceRead with permanent deletion logic

export const declineConnection = async (req: any, res: Response) => {
  try {
    const { requestId } = req.body;
    const userId = req.user.id;

    const request = await prisma.connectionRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      res.status(404).json({ error: 'Connection request not found' });
      return;
    }

    if (request.receiverId !== userId && request.senderId !== userId) {
      res.status(403).json({ error: 'You are not authorized to manage this request' });
      return;
    }

    await prisma.connectionRequest.update({
      where: { id: requestId },
      data: { status: "REJECTED" }
    });
    res.json({ error: "Request declined" });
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
      if (existing.status === "REJECTED") {
        console.log(`[Connection Debug] Re-activating rejected request ${existing.id}`);
        const updatedRequest = await prisma.connectionRequest.update({
          where: { id: existing.id },
          data: {
            senderId,
            receiverId,
            status: "PENDING",
            createdAt: new Date()
          }
        });

        // Create Notification
        const sender = await prisma.user.findUnique({ where: { id: senderId } });
        await NotificationService.createNotification({
          userId: receiverId,
          title: 'New Connection Request',
          message: `${sender?.fullName || 'Someone'} wants to connect with you.`,
          type: 'REQUEST',
          link: '/dashboard/connections'
        });

        res.json(updatedRequest);
        return;
      }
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

    // Create Notification
    const sender = await prisma.user.findUnique({ where: { id: senderId } });
    await NotificationService.createNotification({
      userId: receiverId,
      title: 'New Connection Request',
      message: `${sender?.fullName || 'Someone'} wants to connect with you.`,
      type: 'REQUEST',
      link: '/dashboard/connections'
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
    const { cursor, limit = 10, search, skill } = req.query;
    const take = parseInt(limit as string) || 10;

    const whereClause: any = {
      id: { not: userId },
      role: "STUDENT"
    };

    if (search) {
      whereClause.OR = [
        { fullName: { contains: String(search), mode: "insensitive" } },
        { department: { contains: String(search), mode: "insensitive" } },
        { primarySkill: { contains: String(search), mode: "insensitive" } },
        { githubUsername: { contains: String(search), mode: "insensitive" } }
      ];
    }

    if (skill) {
      // Postgres array contains or simply string filtering
      whereClause.secondarySkills = {
        has: String(skill)
      };
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      take: take + 1, // Fetch one extra to know if there's a next page
      ...(cursor ? { cursor: { id: String(cursor) }, skip: 1 } : {}),
      orderBy: { id: 'asc' },
      include: {
        receivedRequests: {
          where: { senderId: userId }
        },
        sentRequests: {
          where: { receiverId: userId }
        }
      }
    });
    
    let nextCursor: string | undefined = undefined;
    if (users.length > take) {
      const nextItem = users.pop();
      nextCursor = nextItem?.id;
    }

    const data = await Promise.all(users.map(async user => {
      const requestSentByMe = user.receivedRequests[0];
      const requestSentByThem = user.sentRequests[0];
      const request = requestSentByMe || requestSentByThem;
      
      const unreadCount = await (prisma as any).message.count({
        where: {
          senderId: user.id,
          receiverId: userId,
          isRead: false
        }
      });

      return {
        id: user.id,
        name: user.fullName || "Unknown",
        avatar: user.avatar,
        location: user.department || "Unknown Location",
        githubUsername: user.githubUsername,
        primarySkill: user.primarySkill || "Student",
        skills: user.secondarySkills?.map((s: string) => ({ id: s, name: s })) || [],
        timeAgo: "Joined recently",
        connectionStatus: request ? request.status : null,
        isFriend: request?.status === "ACCEPTED",
        isPending: request?.status === "PENDING",
        unreadCount
      };
    }));
    
    res.json({
      data,
      meta: {
        nextCursor
      }
    });
  } catch (error) {
    console.error('GetAllUsers Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getFriends = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { cursor, limit = 10, search, skill } = req.query;
    const take = parseInt(limit as string) || 10;
    
    // For friends, we get connection requests.
    // Simplifying: we fetch accepted requests and then filter in memory if there is a search/skill, 
    // because Prisma doesn't support complex union cursor pagination natively easily.
    // Assuming friends list is typically < 1000 users, finding all requests first is ok for free tier,
    // but the user wants actual pagination. We will cursor over ConnectionRequest.
    const requests = await prisma.connectionRequest.findMany({
      where: {
        status: "ACCEPTED",
        OR: [
          { receiverId: userId },
          { senderId: userId }
        ]
      },
      take: take + 1,
      ...(cursor ? { cursor: { id: String(cursor) }, skip: 1 } : {}),
      orderBy: { id: 'asc' },
      include: {
        sender: {
          include: {
            teams: {
              include: {
                team: true
              }
            }
          }
        },
        receiver: {
          include: {
            teams: {
              include: {
                team: true
              }
            }
          }
        }
      }
    });

    let nextCursor: string | undefined = undefined;
    if (requests.length > take) {
      const nextItem = requests.pop();
      nextCursor = nextItem?.id;
    }

    let friends = await Promise.all(requests.map(async req => {
      const friend = req.senderId === userId ? req.receiver : req.sender;
      const hasAcademicTeam = friend.teams?.some((tm: any) => 
        tm.team.type === 'ACADEMIC' && tm.status === 'ACCEPTED'
      );

      const unreadCount = await (prisma as any).message.count({
        where: {
          senderId: friend.id,
          receiverId: userId,
          isRead: false
        }
      });

      return {
        id: friend.id,
        name: friend.fullName || "Unknown",
        email: friend.email,
        avatar: friend.avatar,
        location: friend.department || "Unknown Location",
        githubUsername: friend.githubUsername,
        primarySkill: friend.primarySkill || "Student",
        skills: friend.secondarySkills?.map((s: string) => ({ id: s, name: s })) || [],
        publicKey: (friend as any).publicKey,
        hasAcademicTeam: !!hasAcademicTeam,
        unreadCount
      };
    }));

    // Client-side small filtering since Prisma schema doesn't allow easy nested conditional OR queries efficiently on relations
    if (search) {
      const s = String(search).toLowerCase();
      friends = friends.filter(f => 
        f.name.toLowerCase().includes(s) || 
        f.location.toLowerCase().includes(s) || 
        f.primarySkill.toLowerCase().includes(s) ||
        (f.githubUsername && f.githubUsername.toLowerCase().includes(s))
      );
    }

    if (skill) {
      const sk = String(skill);
      friends = friends.filter(f => f.skills.some((skObj: any) => skObj.id === sk));
    }

    res.json({
      data: friends,
      meta: { nextCursor }
    });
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
      include: {
        sender: {
          select: { publicKey: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });
    
    const formattedMessages = messages
      .filter((msg: any) => !msg.deletedBy.includes(userId)) // Filter out messages deleted for this user
      .map((msg: any) => ({
        ...msg,
        senderPublicKey: msg.senderPublicKeyAtSend || msg.sender?.publicKey
      }));
    
    res.json(formattedMessages);
  } catch (error) {
    console.error('GetMessages Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const sendMessage = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { friendId } = req.params;
    const { content, isViewOnce, senderDeviceId, receiverDeviceId } = req.body;
    
    if (!content) {
      res.status(400).json({ error: "Content is required" });
      return;
    }

    // Security Check: Verify that an ACCEPTED connection exists between users
    const connection = await prisma.connectionRequest.findFirst({
      where: {
        status: "ACCEPTED",
        OR: [
          { senderId: userId, receiverId: friendId },
          { senderId: friendId, receiverId: userId }
        ]
      }
    });

    if (!connection) {
      res.status(403).json({ error: "You can only send messages to accepted connections" });
      return;
    }

    // Fetch device public keys at send time
    let senderPublicKeyAtSend = null;
    let receiverPublicKeyAtSend = null;

    if (senderDeviceId) {
      const sDevice = await (prisma as any).userDeviceKey.findUnique({
        where: { userId_deviceId: { userId, deviceId: senderDeviceId } }
      });
      senderPublicKeyAtSend = sDevice?.publicKey;
    }

    if (receiverDeviceId) {
      const rDevice = await (prisma as any).userDeviceKey.findUnique({
        where: { userId_deviceId: { userId: friendId, deviceId: receiverDeviceId } }
      });
      receiverPublicKeyAtSend = rDevice?.publicKey;
    }

    const message = await prisma.message.create({
      data: {
        senderId: userId,
        receiverId: friendId,
        content,
        isViewOnce: isViewOnce === true,
        senderDeviceId,
        receiverDeviceId,
        senderPublicKeyAtSend,
        receiverPublicKeyAtSend,
        encryptionVersion: 2 // Upgraded version for multi-device
      } as any,
      include: {
        sender: {
          select: { publicKey: true }
        }
      }
    });

    const formattedMessage = {
      ...(message as any),
      senderPublicKey: (message as any).senderPublicKeyAtSend || (message as any).sender?.publicKey
    };

    // Emit via Socket.io if the receiver is connected
    const receiverSocketId = userSocketMap.get(friendId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('new_message', formattedMessage);
    }

    // Create Notification
    const sender = await prisma.user.findUnique({ where: { id: userId } });
    await NotificationService.createNotification({
      userId: friendId,
      title: 'New Message',
      message: `You have a new message from ${sender?.fullName || 'a friend'}.`,
      type: 'MESSAGE',
      link: `/dashboard/connect/${userId}`
    });
    
    res.json(formattedMessage);
  } catch (error) {
    console.error('SendMessage Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const markViewOnceRead = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const message = await prisma.message.findUnique({
      where: { id }
    });

    if (!message) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    if (message.receiverId !== userId) {
      res.status(403).json({ error: 'Unauthorized to read this message' });
      return;
    }

    if (!(message as any).isViewOnce) {
      res.status(400).json({ error: 'Message is not a view-once message' });
      return;
    }

    await prisma.message.delete({
      where: { id }
    });

    // Optionally notify the sender that it was read
    const senderSocketId = userSocketMap.get(message.senderId);
    if (senderSocketId) {
      io.to(senderSocketId).emit('message_read', { messageId: id });
    }

    res.json({ success: true, message: "View-once message marked as read and deleted permanently" });
  } catch (error) {
    console.error('MarkViewOnceRead Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const markMessagesAsRead = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { friendId } = req.params;

    await (prisma as any).message.updateMany({
      where: {
        senderId: friendId,
        receiverId: userId,
        isRead: false
      },
      data: { isRead: true }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('MarkMessagesAsRead Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getUserById = async (req: any, res: Response) => {
  try {
    const { userId } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        teams: {
          include: {
            team: true
          }
        }
      }
    });

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const hasAcademicTeam = user.teams?.some((tm: any) => 
      tm.team.type === 'ACADEMIC' && tm.status === 'ACCEPTED'
    );

    const formattedUser = {
      id: user.id,
      name: user.fullName || "Unknown",
      email: user.email,
      avatar: user.avatar,
      location: user.department || "Unknown Location",
      githubUsername: user.githubUsername,
      primarySkill: user.primarySkill || "Student",
      skills: user.secondarySkills?.map((s: string) => ({ id: s, name: s })) || [],
      publicKey: (user as any).publicKey,
      hasAcademicTeam: !!hasAcademicTeam
    };

    res.json(formattedUser);
  } catch (error) {
    console.error('GetUserById Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteMessage = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { messageId } = req.params;
    const { type } = req.body; // 'me' or 'everyone'

    const message = await prisma.message.findUnique({
      where: { id: messageId }
    });

    if (!message) {
      res.status(404).json({ error: "Message not found" });
      return;
    }

    if (message.senderId !== userId && message.receiverId !== userId) {
      res.status(403).json({ error: "Unauthorized" });
      return;
    }

    if (type === 'everyone') {
      if (message.senderId !== userId) {
        res.status(403).json({ error: "Only sender can delete for everyone" });
        return;
      }

      // Time limit check (recently sent) - e.g. 1 hour
      const now = new Date();
      const messageDate = new Date(message.createdAt);
      const diffMinutes = (now.getTime() - messageDate.getTime()) / (1000 * 60);
      
      if (diffMinutes > 60) {
        res.status(400).json({ error: "Time limit exceeded for deleting for everyone (limit: 60 mins)" });
        return;
      }
      
      await (prisma.message as any).update({
        where: { id: messageId },
        data: { isDeletedForEveryone: true, content: "This message was deleted" }
      });

      // Notify the receiver via socket
      const receiverSocketId = userSocketMap.get(message.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message_deleted_everyone', { messageId });
      }
      
      res.json({ success: true, messageId, isDeletedForEveryone: true });
    } else {
      // Delete for me
      await (prisma.message as any).update({
        where: { id: messageId },
        data: {
          deletedBy: {
            push: userId
          }
        }
      });
      res.json({ success: true, messageId, deletedForMe: true });
    }
  } catch (error) {
    console.error('DeleteMessage Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
