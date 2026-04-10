import { prisma } from '../src/lib/prisma.js';

async function checkUsers() {
  const users = await prisma.user.findMany({
    where: { githubInstallationId: { not: null } },
    select: { id: true, email: true, githubInstallationId: true }
  });
  console.log('Users with GitHub connected:', JSON.stringify(users, null, 2));
}

checkUsers().catch(console.error);
