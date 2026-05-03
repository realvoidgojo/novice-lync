
import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log('No users found in database');
    return;
  }
  console.log('Testing prisma query for user:', user.githubUsername);
  try {
    const userProfile = await prisma.user.findUnique({
      where: { githubUsername: user.githubUsername },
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
        certifications: {
          where: {
            status: { not: 'REJECTED' }
          },
          select: {
            id: true,
            name: true,
            issuer: true,
            date: true,
            status: true,
            credentialId: true,
            verificationUrl: true
          }
        },
        achievements: {
          where: {
            status: { not: 'REJECTED' }
          },
          select: {
            id: true,
            eventName: true,
            organizationName: true,
            tags: true,
            status: true,
            points: true
          }
        },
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
    console.log('Query successful');
    // console.log(userProfile);
  } catch (error: any) {
    console.error('Query failed:', error.message);
    if (error.code) console.error('Error code:', error.code);
    console.error(error);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
