import { Router } from 'express';
import { matchProjects } from './controllers/match.controller.js'; // Added .js extension
import { authMiddleware } from './middleware/auth.middleware.js'; // Added .js extension

const router = Router();

// Secure the match route with the Supabase Auth Middleware
router.post('/match/projects', authMiddleware, matchProjects);

export default router;
