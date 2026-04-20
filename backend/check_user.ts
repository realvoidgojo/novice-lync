import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { fullName: 'HARISH S' },
        { githubUsername: 'realvoidgojo' },
        { email: 'sec22cb104@sairamtap.edu.in' }
      ]
    }
  });
  console.log(JSON.stringify(users, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
