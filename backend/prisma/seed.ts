import 'dotenv/config';
import { Role, Year } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  console.log('Seeding database...');

  // Clear existing data (order matters due to foreign keys)
  await prisma.communityMember.deleteMany();
  await prisma.community.deleteMany();
  await prisma.connectionRequest.deleteMany();
  await prisma.certification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.project.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('pass123', 10);

  // ── Staff / Admin ─────────────────────────────────────────────────────────
  const admin = await prisma.user.create({
    data: {
      email: 'admin@novicelync.com',
      password: defaultPassword,
      fullName: 'Admin',
      role: Role.INSTITUTION,
      designation: 'Admin',
      secondarySkills: [],
    },
  });

  console.log('Seeding completed successfully.');
  console.log('─────────────────────────────────────────────');
  console.log('Admin    → admin@novicelync.com          | pass123');
  console.log('─────────────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });