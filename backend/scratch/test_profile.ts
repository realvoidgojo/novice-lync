
import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log('No users found in database');
    return;
  }
  console.log('Testing profile for user:', user.githubUsername);
  const response = await fetch(`http://localhost:5000/api/users/profile/${user.githubUsername}`);
  console.log('Status:', response.status);
  const data = await response.json();
  console.log('Data:', JSON.stringify(data, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
