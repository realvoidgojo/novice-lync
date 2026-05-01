
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import 'dotenv/config';

async function updateInstallationId() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const username = 'realvoidgojo';
  const newId = '123086651';
  
  const user = await prisma.user.findFirst({
    where: { 
      OR: [
        { githubUsername: username },
        { fullName: { contains: 'Harish', mode: 'insensitive' } }
      ]
    }
  });

  if (!user) {
    console.log('User not found');
    await prisma.$disconnect();
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { githubInstallationId: newId }
  });

  console.log(`SUCCESS: Updated ${user.fullName} (${user.githubUsername}) with Installation ID: ${newId}`);
  await prisma.$disconnect();
}

updateInstallationId().catch(console.error);
