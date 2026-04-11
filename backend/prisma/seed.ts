import 'dotenv/config';
import { Role, EventType, RequestStatus, CertStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  console.log('Seeding database with full student persona...');
  
  // Clear existing data
  await prisma.communityMember.deleteMany();
  await prisma.community.deleteMany();
  await prisma.connectionRequest.deleteMany();
  await prisma.certification.deleteMany();
  await prisma.project.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('password123', 10);

  const student = await prisma.user.create({
    data: {
      email: 'student@university.edu',
      password: defaultPassword,
      name: 'Alice Student',
      role: Role.STUDENT,
      avatar: 'https://i.pravatar.cc/150?u=alice',
      location: 'San Francisco, USA',
      primarySkill: 'Frontend Development',
      points: 1450,
      skills: ['React', 'TypeScript', 'Node.js', 'Figma'],
      githubUsername: 'alicestudent'
    }
  });

  const mentor = await prisma.user.create({
    data: {
      email: 'mentor@university.edu',
      password: defaultPassword,
      name: 'Bob Mentor',
      role: Role.MENTOR,
      avatar: 'https://i.pravatar.cc/150?u=bob',
      location: 'New York, USA',
      primarySkill: 'System Design',
      skills: ['Architecture', 'System Design', 'Python'],
      githubUsername: 'bobmentor'
    }
  });

  const peer1 = await prisma.user.create({
    data: {
      email: 'john@university.edu',
      password: defaultPassword,
      name: 'John Raymond',
      role: Role.STUDENT,
      avatar: 'https://i.pravatar.cc/150?u=john',
      location: 'New York, USA',
      primarySkill: 'Web Development',
      skills: ['React', 'JavaScript', 'Node.js']
    }
  });

  const peer2 = await prisma.user.create({
    data: {
      email: 'lily@university.edu',
      password: defaultPassword,
      name: 'Lily Renard',
      role: Role.STUDENT,
      avatar: 'https://i.pravatar.cc/150?u=lily',
      location: 'Paris, France',
      primarySkill: 'UI/UX Design',
      skills: ['Figma', 'Adobe XD', 'Sketch']
    }
  });

  const peer3 = await prisma.user.create({
    data: {
      email: 'manoj@university.edu',
      password: defaultPassword,
      name: 'Manoj Kumar',
      role: Role.STUDENT,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Manoj',
      location: 'Hyderabad, India',
      primarySkill: 'Full Stack Development',
      skills: ['Vue.js', 'PostgreSQL', 'Docker'],
      githubUsername: 'manojkumar'
    }
  });

  const institution = await prisma.user.create({
    data: {
      email: 'admin@university.edu',
      password: defaultPassword,
      name: 'Admin Institution',
      role: Role.INSTITUTION,
      skills: []
    }
  });

  // Seeds connections
  await prisma.connectionRequest.create({
    data: {
      senderId: peer1.id,
      receiverId: student.id,
      status: RequestStatus.PENDING
    }
  });

  await prisma.connectionRequest.create({
    data: {
      senderId: student.id,
      receiverId: peer2.id,
      status: RequestStatus.PENDING
    }
  });

  // Seed communities
  const community = await prisma.community.create({
    data: {
      name: 'Web Development Society',
      description: 'A community for front-end and back-end web developers to share resources.',
      domain: 'Web Development'
    }
  });

  await prisma.communityMember.create({
    data: {
      userId: student.id,
      communityId: community.id
    }
  });

  // Seed Certifications
  await prisma.certification.create({
    data: {
      name: 'AWS Certified Cloud Practitioner',
      issuer: 'Amazon Web Services',
      date: new Date('2024-01-15T00:00:00Z'),
      status: CertStatus.APPROVED,
      points: 500,
      userId: student.id
    }
  });

  await prisma.certification.create({
    data: {
      name: 'Advanced React Patterns',
      issuer: 'Frontend Masters',
      date: new Date('2025-02-15T00:00:00Z'),
      status: CertStatus.PENDING,
      points: 200,
      userId: student.id
    }
  });

  // Create a team
  const team = await prisma.team.create({
    data: {
      name: 'Alpha Innovators',
      leadId: student.id,
      mentorId: mentor.id,
      members: {
        create: [
          { userId: student.id },
          { userId: peer1.id },
          { userId: peer3.id }
        ]
      }
    }
  });

  // Mock complex analytics JSON matching ProjectDashboard.tsx
  const mockAnalytics = {
    team: [
      { id: student.id, name: "Alice Student", role: "Lead Developer", avatar: "https://i.pravatar.cc/150?u=alice", contribution: 60 },
      { id: peer1.id, name: "John Raymond", role: "UI Designer", avatar: "https://i.pravatar.cc/150?u=john", contribution: 40 }
    ],
    milestones: [
      { id: "ms-1", name: "Project Setup", deadline: "2026-02-15", completed: true, progress: 100 },
      { id: "ms-2", name: "Core Application Logic", deadline: "2026-06-30", completed: false, progress: 40 }
    ],
    activities: [
      { date: new Date().toISOString(), user: "Alice Student", action: "Pushed schema migrations" },
      { date: new Date(Date.now() - 86400000).toISOString(), user: "John Raymond", action: "Designed new authentication flow" }
    ],
    codeContribution: [
      { name: "Alice Student", additions: 8500, deletions: 1200, commits: 54 },
      { name: "John Raymond", additions: 3200, deletions: 800, commits: 25 }
    ],
    weeklyActivity: [
      { week: "Week 1", commits: 15, issues: 5 },
      { week: "Week 2", commits: 25, issues: 8 },
      { week: "Week 3", commits: 12, issues: 3 }
    ],
    tasks: [
      { id: "task-1", name: "Setup Postgres Database", assignee: "Alice Student", status: "Completed", priority: "High" },
      { id: "task-2", name: "Design Dashboard UI", assignee: "John Raymond", status: "In Progress", priority: "Medium" }
    ]
  };

  // Create a project
  await prisma.project.create({
    data: {
      title: 'AI Driven Educational Platform',
      description: 'A platform to match students and mentors using LLMs. Features extensive analytics and gamified progression.',
      requiredRoles: ['Frontend Developer', 'Backend Developer', 'UI/UX Designer'],
      status: 'In Progress',
      progress: 55,
      startDate: new Date('2026-01-01T00:00:00Z'),
      deadline: new Date('2026-12-31T00:00:00Z'),
      repository: 'https://github.com/alicestudent/ai-platform',
      website: 'https://ai-platform.example.com',
      analytics: mockAnalytics,
      teamId: team.id
    }
  });

  // Create an event
  await prisma.event.create({
    data: {
      name: 'Spring Hackathon 2026',
      date: new Date('2026-05-01T00:00:00Z'),
      type: EventType.HACKATHON
    }
  });

  console.log('Database seeding completed. Use email: student@university.edu | password: password123');
  console.log('Added test user Manoj: manoj@university.edu | password: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
