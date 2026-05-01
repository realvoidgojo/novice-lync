
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import 'dotenv/config';

async function globalUpdate() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const oldId = '124641536';
  const newId = '123086651';
  
  // Update ALL users that have the old ID
  const result = await prisma.user.updateMany({
    where: { githubInstallationId: oldId },
    data: { githubInstallationId: newId }
  });

  // Also ensure 'realvoidgojo' specifically is updated even if they had a null ID
  const specific = await prisma.user.updateMany({
    where: { 
      githubUsername: 'realvoidgojo',
      NOT: { githubInstallationId: newId }
    },
    data: { githubInstallationId: newId }
  });

  console.log(`GLOBAL UPDATE SUCCESS:`);
  console.log(`- Fixed ${result.count} users with the old ID.`);
  console.log(`- Ensured 'realvoidgojo' is up to date.`);
  
  await prisma.$disconnect();
}

globalUpdate().catch(console.error);
