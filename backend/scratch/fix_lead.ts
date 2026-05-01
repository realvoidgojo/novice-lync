
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import 'dotenv/config';

async function fixProjectLead() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const projectId = '9af955f9-c7ce-445d-ae20-38ad6d23e716';
  const newId = '123086651';
  
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      team: {
        include: {
          lead: true
        }
      }
    }
  });

  if (!project) {
    console.log('Project not found');
    await prisma.$disconnect();
    return;
  }

  const lead = project.team.lead;
  console.log(`Current Project: ${project.title}`);
  console.log(`Current Lead: ${lead.fullName} (ID: ${lead.id})`);
  console.log(`Lead's Current GitHub ID in DB: ${lead.githubInstallationId}`);

  if (lead.githubInstallationId !== newId) {
    await prisma.user.update({
      where: { id: lead.id },
      data: { githubInstallationId: newId }
    });
    console.log(`SUCCESS: Updated Lead's GitHub Installation ID to ${newId}`);
  } else {
    console.log(`Lead already has the correct ID. No update needed.`);
  }

  await prisma.$disconnect();
}

fixProjectLead().catch(console.error);
