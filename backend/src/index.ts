import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import apiRoutes from './routes.js';
import { handleGithubCallback } from './controllers/github.controller.js';
import { prisma } from './lib/prisma.js';

const app = express();
const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:8080',
  'http://localhost:8081',
  /\.vercel\.app$/, // Allow all Vercel deployments
  /\.netlify\.app$/, // Allow all Netlify deployments
  'https://lync-spark-connect.vercel.app' // Optional: explicit production URL
];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());

// Main API Router
app.use('/api', apiRoutes);

// Socket.io Setup
export const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    credentials: true
  }
});

// Map to structure userId -> socketId
export const userSocketMap = new Map<string, string>();

io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId as string;

  if (userId && userId !== "undefined") {
    userSocketMap.set(userId, socket.id);
    console.log(`[Socket] User ${userId} connected (${socket.id})`);
    
    // Broadcast updated online users list
    io.emit('online_users', Array.from(userSocketMap.keys()));
  }

  socket.on('disconnect', () => {
    if (userId) {
      // Only delete if this specific socket is the one currently mapped
      // This prevents race conditions where a fast reconnect (e.g. React Strict Mode) 
      // connects a new socket before the old one fully disconnects
      if (userSocketMap.get(userId) === socket.id) {
        userSocketMap.delete(userId);
        console.log(`[Socket] User ${userId} disconnected`);
        
        // Broadcast updated online users list
        io.emit('online_users', Array.from(userSocketMap.keys()));
      }
    }
  });
});

// Proxy for GitHub redirect URL (if configured without /api)
app.get('/auth/github/callback', handleGithubCallback);

app.get('/', (req, res) => {
  res.status(200).json({ status: '200 OK', message: 'Backend is running smoothly' });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.get('/api/debug-github', async (req, res) => {
  const projects = await prisma.project.findMany({
    include: { team: { include: { lead: true } } }
  });
  const users = await prisma.user.findMany({
    where: { githubInstallationId: { not: null } }
  });
  res.json({ projects: projects.map(p => ({ title: p.title, repo: p.githubRepo, lead: p.team.lead.fullName, leadInst: p.team.lead.githubInstallationId })), users: users.map(u => ({ name: u.fullName, inst: u.githubInstallationId })) });
});

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
 
 
