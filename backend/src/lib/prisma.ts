import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dns from 'node:dns';

// Force DNS to prefer IPv4 over IPv6 at the earliest possible moment
dns.setDefaultResultOrder('ipv4first');

let connectionString = process.env.DATABASE_URL || '';

const pool = new pg.Pool({
    connectionString,
    family: 4, // Force IPv4 to avoid ENETUNREACH errors on Render/Vercel
    ssl: { rejectUnauthorized: false }
} as any);

const adapter = new PrismaPg(pool);

/**
 * Shared Prisma client instance (Singleton pattern)
 */
export const prisma = new PrismaClient({ adapter });
