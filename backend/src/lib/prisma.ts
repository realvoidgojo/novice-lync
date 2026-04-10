import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

// Setup the PostgreSQL connection pool
const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL
});

// Setup the Prisma Driver Adapter for Prisma 7 compatibility
const adapter = new PrismaPg(pool);

/**
 * Shared Prisma client instance (Singleton pattern)
 * Initialized with the Prisma 7 Driver Adapter.
 */
export const prisma = new PrismaClient({ adapter });
