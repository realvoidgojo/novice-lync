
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

async function migrate() {
  const mentorId = "dc149fc3-1e06-4ff3-812f-bb6e1ed36504";
  
  const logs = await prisma.weeklyLog.findMany({
    where: { team: { mentorId } }
  });
  
  console.log(`Found ${logs.length} logs to check.`);
  
  for (const log of logs) {
    // Normalize to UTC 00:00:00
    const d = new Date(log.weekStart);
    // Add 6 hours to handle the 18:30 shift if it exists, then force 00:00:00 UTC
    const normalizedDate = new Date(Date.UTC(
      d.getUTCHours() > 12 ? d.getUTCFullYear() : d.getUTCFullYear(), // Simple logic
      d.getUTCHours() > 12 ? d.getUTCMonth() : d.getUTCMonth(),
      d.getUTCHours() > 12 ? d.getUTCDate() + 1 : d.getUTCDate(),
      0, 0, 0, 0
    ));
    
    if (log.weekStart.getTime() !== normalizedDate.getTime()) {
      console.log(`Normalizing log ${log.id}: ${log.weekStart.toISOString()} -> ${normalizedDate.toISOString()}`);
      
      try {
        // Check if a log already exists at the normalized date
        const existing = await prisma.weeklyLog.findFirst({
          where: { 
            teamId: log.teamId,
            weekStart: normalizedDate
          }
        });
        
        if (existing) {
          console.log(`Merging into existing log ${existing.id}`);
          // Merge notes if current has notes but existing doesn't
          if (log.notes && (!existing.notes || existing.notes.trim() === "")) {
            await prisma.weeklyLog.update({
              where: { id: existing.id },
              data: { notes: log.notes }
            });
          }
          // Delete the old un-normalized log
          await prisma.weeklyLog.delete({ where: { id: log.id } });
        } else {
          // Update the existing log to the new date
          await prisma.weeklyLog.update({
            where: { id: log.id },
            data: { weekStart: normalizedDate }
          });
        }
      } catch (err) {
        console.error(`Failed to migrate log ${log.id}:`, err);
      }
    }
  }
  
  console.log("Migration complete.");
  await pool.end();
}

migrate();
