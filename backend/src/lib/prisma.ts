import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

let connectionString = process.env.DATABASE_URL || '';
if (connectionString.includes('?')) {
    connectionString = connectionString.split('?')[0] || ''; 
}

const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

const adapter = new PrismaPg(pool);

/**
 * Shared Prisma client instance (Singleton pattern)
 */
export const prisma = new PrismaClient({ adapter });
