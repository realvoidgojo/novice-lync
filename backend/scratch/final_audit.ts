
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import 'dotenv/config';

async function finalAudit() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  console.log('--- STARTING TOTAL DATABASE AUDIT ---');
  
  const allUsers = await prisma.user.findMany({
    select: { id: true, fullName: true, githubUsername: true, githubInstallationId: true, email: true }
  });

  console.log(`Found ${allUsers.length} total users.`);
  
  const brokenUsers = allUsers.filter(u => u.githubInstallationId === '124641536');
  
  if (brokenUsers.length === 0) {
    console.log('CRITICAL: No users found with 124641536 in THIS database.');
    console.log('Checking for partial matches or different IDs...');
    allUsers.forEach(u => {
       if (u.githubInstallationId) console.log(`User: ${u.fullName} | ID: ${u.githubInstallationId}`);
    });
  } else {
    console.log(`FOUND ${brokenUsers.length} BROKEN USERS. FIXING...`);
    for (const user of brokenUsers) {
      await prisma.user.update({
        where: { id: user.id },
        data: { githubInstallationId: '123086651' }
      });
      console.log(`FIXED: ${user.fullName}`);
    }
  }

  await prisma.$disconnect();
}

finalAudit().catch(console.error);
