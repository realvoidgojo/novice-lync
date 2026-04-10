import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import dns from 'node:dns';
import apiRoutes from './routes.js';

// Force DNS to prefer IPv4 over IPv6 to avoid ENETUNREACH errors on Render/Vercel
dns.setDefaultResultOrder('ipv4first');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: [
    'http://localhost:5173',
    /\.vercel\.app$/, // Allow all Vercel deployments
    'https://lync-spark-connect.vercel.app' // Optional: explicit production URL
  ],
  credentials: true
}));
app.use(express.json());

// Main API Router
app.use('/api', apiRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
