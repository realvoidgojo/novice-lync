
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import 'dotenv/config';

async function totalScrub() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const oldId = '124641536';
  const newId = '123086651';
  
  const usersWithOldId = await prisma.user.findMany({
    where: { githubInstallationId: oldId }
  });

  console.log(`Found ${usersWithOldId.length} users with the old ID.`);
  
  for (const user of usersWithOldId) {
    await prisma.user.update({
      where: { id: user.id },
      data: { githubInstallationId: newId }
    });
    console.log(`Updated user: ${user.fullName} (${user.email})`);
  }

  await prisma.$disconnect();
}

totalScrub().catch(console.error);
