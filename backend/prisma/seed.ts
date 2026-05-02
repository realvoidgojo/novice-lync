import 'dotenv/config';
import { Role, Year, RequestStatus, TeamType, ProjectType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

async function main() {
  console.log('Seeding database...');

  // ── Clear Storage ─────────────────────────────────────────────────────────
  console.log('Purging project-documents storage...');
  try {
    const { data: files, error: listError } = await supabase.storage
      .from('project-documents')
      .list();

    if (listError) throw listError;

    if (files && files.length > 0) {
      const { error: deleteError } = await supabase.storage
        .from('project-documents')
        .remove(files.map(f => f.name));

      if (deleteError) throw deleteError;
      console.log(`Successfully deleted ${files.length} files from storage.`);
    } else {
      console.log('Storage is already empty.');
    }
  } catch (err: any) {
    console.warn('Note: Could not purge storage (likely bucket is empty or permissions issue). Skipping...');
  }

  // Clear existing data (order matters due to foreign keys)
  console.log('Purging existing data...');
  await prisma.weeklyLog.deleteMany();
  await prisma.mentorReview.deleteMany();
  await prisma.communityMember.deleteMany();
  await prisma.community.deleteMany();
  await prisma.connectionRequest.deleteMany();
  await prisma.certification.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.message.deleteMany();
  await prisma.eventAttendee.deleteMany();
  await prisma.event.deleteMany();
  await prisma.project.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.domain.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('pass123', 10);

  console.log('Creating users...');
  const manoj = await prisma.user.create({
    data: {
      id: '9c9b8ac8-cc07-4ab4-a5fb-c9d3d5b76e71',
      email: 'sec22cb073@sairamtap.edu.in',
      password: defaultPassword,
      fullName: 'MANOJ V',
      role: Role.STUDENT,
      department: 'CSBS',
      year: Year.IV,
      academicYearStart: 2022,
      academicYearEnd: 2026,
      primaryRole: 'Web Developer',
      interestedDomain: 'Cyber Security',
      primarySkill: 'C++',
      secondarySkills: ['UI', 'UX', 'Design', 'Vibe Coding'],
      githubUsername: 'SPARKY-manoj',
      githubVerified: true,
      githubInstallationId: "124641536",
      avatar: 'https://avatars.githubusercontent.com/u/110444861?v=4',
    },
  });


  const harish = await prisma.user.create({
    data: {
      id: "e637baf2-b8bb-4b98-9d02-7711daade111",
      email: 'sec22cb104@sairamtap.edu.in',
      password: defaultPassword,
      fullName: 'HARISH S',
      role: Role.STUDENT,
      department: 'CSBS',
      year: Year.IV,
      academicYearStart: 2022,
      academicYearEnd: 2026,
      primaryRole: 'Backend Developer',
      interestedDomain: 'Cyber Security',
      primarySkill: 'Typescript',
      secondarySkills: ['Python', 'Flask', 'Express'],
      githubUsername: 'realvoidgojo',
      githubVerified: true,
      githubInstallationId: "123086651",
      avatar: 'https://avatars.githubusercontent.com/u/88236519?v=4',
    },
  });


  const janesh = await prisma.user.create({
    data: {
      id: "7eece6bf-d7af-4099-8085-70b29c261a48",
      email: 'sec22cb115@sairamtap.edu.in',
      password: defaultPassword,
      fullName: 'JANESH E',
      role: Role.STUDENT,
      department: 'CSBS',
      year: Year.IV,
      academicYearStart: 2022,
      academicYearEnd: 2026,
      primaryRole: 'ML Developer',
      interestedDomain: 'AI/Machine Learning',
      primarySkill: 'AIML',
      secondarySkills: ["Python", "Java"],
      githubUsername: 'Janesh-e',
      githubVerified: true,
      avatar: 'https://avatars.githubusercontent.com/u/133851848?v=4',
    },
  });


  // ── Mentor ────────────────────────────────────────────────────────────────
  const mentor = await prisma.user.create({
    data: {
      email: 'mentor@novicelync.com',
      password: defaultPassword,
      fullName: 'Saraswathy S',
      role: Role.MENTOR,
      designation: 'Assistant Professor',
    },
  });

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

  console.log('Creating teams and projects...');
  const team1 = await prisma.team.create({
    data: {
      name: 'Cyber Sentinel',
      leadId: harish.id,
      mentorId: mentor.id,
      type: TeamType.ACADEMIC,
      members: {
        create: [
          { userId: harish.id, status: RequestStatus.ACCEPTED },
          { userId: manoj.id, status: RequestStatus.ACCEPTED },
          { userId: janesh.id, status: RequestStatus.REJECTED }
        ]
      }
    }
  });

  const project1 = await prisma.project.create({
    data: {
      title: 'Decentralized Identity Vault',
      name: 'DIV',
      description: 'A secure, decentralized platform for managing digital identities using zero-knowledge proofs.',
      githubRepo: 'https://github.com/realvoidgojo/identity-vault',
      teamId: team1.id,
      type: ProjectType.ACADEMIC,
      progress: 75,
      status: 'In Progress',
      techStack: 'React, Node.js, Solidity'
    }
  });

  console.log('Adding milestones...');
  await prisma.milestone.create({
    data: {
      projectId: project1.id,
      title: 'Smart Contract Architecture',
      isCompleted: true,
      targetDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      subTasks: {
        create: [
          { title: 'Define interface', isCompleted: true },
          { title: 'Implement security checks', isCompleted: true }
        ]
      }
    }
  });

  await prisma.milestone.create({
    data: {
      projectId: project1.id,
      title: 'Frontend Integration',
      isCompleted: false,
      targetDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      subTasks: {
        create: [
          { title: 'Connect Wallet provider', isCompleted: true },
          { title: 'Build dashboard UI', isCompleted: false }
        ]
      }
    }
  });

  console.log('Recording progress snapshots...');
  const now = new Date();
  for (let i = 4; i >= 0; i--) {
    await prisma.progressSnapshot.create({
      data: {
        projectId: project1.id,
        progress: 75 - (i * 15),
        recordedAt: new Date(now.getFullYear(), now.getMonth() - i, 15)
      }
    });
  }

  console.log('Adding mentor reviews...');
  await prisma.mentorReview.create({
    data: {
      mentorId: mentor.id,
      teamId: team1.id,
      content: 'Excellent progress on the backend security. Focus on the frontend integration next.',
      rating: 5
    }
  });

  console.log('Seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });