
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkLogs() {
  const mentorId = "dc149fc3-1e06-4ff3-812f-bb6e1ed36504"; // From logs
  const logs = await prisma.weeklyLog.findMany({
    where: {
      team: { mentorId }
    },
    select: {
      id: true,
      weekStart: true,
      summary: true,
      notes: true,
      isStarred: true,
      team: { select: { name: true } }
    }
  });
  console.log(JSON.stringify(logs, null, 2));
}

checkLogs();
