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

const FRONTEND_URL = process.env.FRONTEND_URL || 'https://novicelync.netlify.app';
const allowedOrigins = [
  FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:8080',
  'http://localhost:8081',
  'http://localhost', // Android Capacitor
  'capacitor://localhost', // iOS Capacitor
  'http://10.0.2.2', // Android Emulator
  'http://192.168.0.124:5173', // Local dev IP
  /\.netlify\.app$/, // Allow all Netlify deployments
  'https://novicelync.netlify.app/' // Explicit production URL
];

// Add custom origins from env if provided
if (process.env.ALLOWED_ORIGINS) {
  const customOrigins = process.env.ALLOWED_ORIGINS.split(',');
  allowedOrigins.push(...customOrigins);
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed instanceof RegExp) return allowed.test(origin);
      return allowed === origin;
    });

    if (isAllowed) {
      callback(null, true);
    } else {
      console.warn(`[CORS] Origin ${origin} not allowed`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Use raw parser for GitHub webhooks to verify HMAC
app.use('/api/github/webhook', express.raw({ type: 'application/json' }));

// Use JSON parser for all other routes
app.use((req, res, next) => {
  if (req.path === '/api/github/webhook') {
    return next();
  }
  express.json()(req, res, next);
});

// Main API Router
app.use('/api', apiRoutes);

// Socket.io Setup
export const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isAllowed = allowedOrigins.some(allowed => {
        if (allowed instanceof RegExp) return allowed.test(origin);
        return allowed === origin;
      });
      if (isAllowed) callback(null, true);
      else callback(new Error('Not allowed by CORS'));
    },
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



httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});


