import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const githubUsername = 'realvoidgojo'; // Test with a real user
    const userProfile = await prisma.user.findUnique({
      where: { githubUsername },
      select: {
        id: true,
        fullName: true,
        githubUsername: true,
        department: true,
        year: true,
        primaryRole: true,
        interestedDomain: true,
        primarySkill: true,
        secondarySkills: true,
        bio: true,
        portfolioUrl: true,
        linkedinUrl: true,
        twitterUrl: true,
        avatar: true,
        points: true,
        certifications: true,
        achievements: true,
        _count: {
          select: {
            teams: true,
            communities: true,
            sentRequests: true,
            receivedRequests: true
          }
        }
      }
    });

    console.log('User Profile:', JSON.stringify(userProfile, null, 2));
  } catch (err) {
    console.error('Prisma Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
