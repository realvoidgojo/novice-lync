
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
} as any);

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function cleanup() {
  const mentorId = "dc149fc3-1e06-4ff3-812f-bb6e1ed36504";
  
  const logs = await prisma.weeklyLog.findMany({
    where: { team: { mentorId } },
    orderBy: { weekStart: 'desc' }
  });
  
  const seenWeeks = new Set<string>();
  const toDelete: string[] = [];
  
  const getNormalizedDay = (date: Date) => {
    // Add 6 hours to handle the 18:30 (IST) vs 00:00 (UTC) shift
    return new Date(date.getTime() + 6 * 60 * 60 * 1000).toISOString().split('T')[0];
  };

  // Identify logs with notes first
  logs.filter(l => l.notes && l.notes.trim() !== "").forEach(l => {
    seenWeeks.add(getNormalizedDay(l.weekStart));
  });
  
  for (const log of logs) {
    const day = getNormalizedDay(log.weekStart);
    const hasNotes = log.notes && log.notes.trim() !== "";
    
    if (seenWeeks.has(day) && !hasNotes) {
      toDelete.push(log.id);
    } else if (!hasNotes) {
      // Check for other no-note logs for the same normalized day
      const duplicates = logs.filter(other => 
        other.id !== log.id && 
        getNormalizedDay(other.weekStart) === day &&
        (!other.notes || other.notes.trim() === "")
      );
      
      if (duplicates.length > 0) {
        // Keep only one. Delete the one with the non-zero hour if multiple exist.
        if (log.weekStart.getUTCHours() !== 0) {
          toDelete.push(log.id);
        } else {
          // If this is the 00:00 one, mark day as seen so others are deleted
          seenWeeks.add(day);
        }
      }
    }
  }
  
  if (toDelete.length > 0) {
    const result = await prisma.weeklyLog.deleteMany({
      where: { id: { in: toDelete } }
    });
    console.log(`Deleted ${result.count} duplicate logs.`);
  } else {
    console.log("No duplicates found.");
  }
  
  await pool.end();
}

cleanup();
