import { prisma } from '../src/lib/prisma.js';

async function main() {
  try {
    // Test 1: Check if isStarred field exists by doing a count
    const count = await prisma.weeklyLog.count({
      where: { isStarred: false }
    });
    console.log('✅ isStarred field works. Unstarred logs:', count);

    // Test 2: Check analytics query - count pending reviews for a mentor
    // First find a team with a mentor
    const team = await prisma.team.findFirst({
      where: { mentorId: { not: null } },
      include: { weeklyLogs: true }
    });
    console.log('Team with mentor:', team?.id, 'Mentor:', team?.mentorId);
    if (team?.mentorId) {
      const pendingReviews = await prisma.weeklyLog.count({
        where: {
          team: { mentorId: team.mentorId },
          isStarred: false,
          summary: { not: null }
        }
      });
      console.log('✅ Pending reviews query works:', pendingReviews);
    }
  } catch (err: any) {
    console.error('❌ Error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
