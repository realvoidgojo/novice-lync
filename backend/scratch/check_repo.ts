
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkProject() {
  const projectId = '9af955f9-c7ce-445d-ae20-38ad6d23e716';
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
    return;
  }

  console.log('PROJECT DATA:');
  console.log('Title:', project.title);
  console.log('GitHub Repo URL:', project.githubRepo);
  console.log('Lead GitHub Installation ID:', project.team?.lead?.githubInstallationId);
}

checkProject().catch(console.error).finally(() => prisma.$disconnect());
