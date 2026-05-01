import * as dotenv from 'dotenv';
dotenv.config();
process.env.DATABASE_URL = process.env.DIRECT_URL;
import { prisma } from './src/lib/prisma.js';

async function main() {
  console.log('--- USERS ---');
  const users = await prisma.user.findMany({
    where: { githubInstallationId: { not: null } },
    select: { id: true, fullName: true, githubUsername: true, githubInstallationId: true }
  });
  users.forEach(u => console.log(JSON.stringify(u)));

  console.log('\n--- PROJECTS ---');
  const projects = await prisma.project.findMany({
    include: { team: { include: { lead: true } } }
  });
  projects.forEach(p => {
    console.log(`Project: ${p.title} (${p.id})`);
    console.log(`Repo: ${p.githubRepo}`);
    console.log(`Lead: ${p.team.lead.fullName} (ID: ${p.team.lead.id}, Inst: ${p.team.lead.githubInstallationId})`);
  });
}
main().finally(() => prisma.$disconnect());
