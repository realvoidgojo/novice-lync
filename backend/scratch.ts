import { prisma } from './src/lib/prisma.js';

async function test() {
  const userId = '9c9b8ac8-cc07-4ab4-a5fb-c9d3d5b76e71'; // Manoj
  const repoUrl = 'https://github.com/realvoidgojo/novice-lync';
  
  const user = await prisma.user.findUnique({ where: { id: userId } });
  console.log("Manoj installation:", user?.githubInstallationId);
  
  // Find project by githubRepo
  const projects = await prisma.project.findMany({
    include: { team: { include: { lead: true, members: true } } }
  });
  
  const project = projects.find(p => p.githubRepo === repoUrl || (p as any).repository === repoUrl);
  
  console.log("Project found:", !!project);
  if (project) {
    console.log("Project ID:", project.id);
    console.log("githubRepo:", project.githubRepo);
    console.log("legacy repository:", (project as any).repository);
    console.log("Lead ID:", project.team.leadId);
    console.log("Lead installation:", project.team.lead.githubInstallationId);
    console.log("Members:", project.team.members.map(m => `${m.userId} (${m.status})`));
  }
}

test().catch(console.error).finally(() => prisma.$disconnect());
