import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes.js';
import { handleGithubCallback } from './controllers/github.controller.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:8080',
    'http://localhost:8081',
    /\.vercel\.app$/, // Allow all Vercel deployments
    'https://lync-spark-connect.vercel.app' // Optional: explicit production URL
  ],
  credentials: true
}));
app.use(express.json());

// Main API Router
app.use('/api', apiRoutes);

// Proxy for GitHub redirect URL (if configured without /api)
app.get('/auth/github/callback', handleGithubCallback);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
