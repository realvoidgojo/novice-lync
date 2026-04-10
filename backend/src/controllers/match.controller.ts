import type { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { generateEmbedding } from '../services/ai.service.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

export const matchProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { skills, query } = req.body;

    if (!skills || !Array.isArray(skills)) {
      res.status(400).json({ error: 'Skills array is required for matching' });
      return;
    }

    const matchContext = `Skills: ${skills.join(', ')}. Query Context: ${query || ''}`;
    const userVector = await generateEmbedding(matchContext);
    const formattedVector = `[${userVector.join(',')}]`;

    // Prisma 7+ with pgvector support
    const projects: any[] = await prisma.$queryRaw`
      SELECT 
        id, 
        title, 
        description, 
        "requiredRoles", 
        "teamId",
        1 - (embedding <=> ${formattedVector}::vector) as similarity
      FROM "Project"
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> ${formattedVector}::vector
      LIMIT 10;
    `;

    res.status(200).json({
      success: true,
      data: projects
    });
  } catch (error) {
    console.error('Smart Match Error:', error);
    res.status(500).json({ error: 'Internal server error while matching projects.' });
  }
};
