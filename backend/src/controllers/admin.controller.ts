import { Request, Response } from 'express';
import { Role, CertStatus, CommunityStatus, TeamType, ProjectType } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { isUrlSafe } from '../utils/urlValidator.js';
import bcrypt from 'bcryptjs';
import { calculateProjectProgress } from '../utils/progress.js';

// POST /api/admin/users/:userId/role
export const changeUserRole = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!Object.values(Role).includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId as string },
      data: { role: role as Role },
    });

    res.json(updatedUser);
  } catch (error: any) {
    console.error('Error changing user role:', error);
    res.status(500).json({ error: 'Failed to change user role' });
  }
};



// PATCH /api/admin/communities/:communityId/approve
// Approve = keep (APPROVED). Reject = delete record.
export const approveCommunity = async (req: Request, res: Response) => {
  try {
    const { communityId } = req.params;
    const { status } = req.body;

    if (!status || !Object.values(CommunityStatus).includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be APPROVED or REJECTED' });
    }

    const community = await prisma.community.update({
      where: { id: communityId as string },
      data: { status: status as CommunityStatus },
    });

    res.json(community);
  } catch (error: any) {
    console.error('Error approving community:', error);
    res.status(500).json({ error: `Failed to update community status: ${error.message}` });
  }
};

// POST /api/admin/users/bulk-import
export const bulkImportUsers = async (req: Request, res: Response) => {
  try {
    const { users } = req.body;

    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ error: 'Invalid payload: expected non-empty array of users' });
    }

    // Hash passwords before importing
    const hashedUsers = await Promise.all(users.map(async (user: any) => {
      const { password, ...rest } = user;
      const hashedPassword = await bcrypt.hash(password || 'Lync@123', 10);
      return {
        ...rest,
        password: hashedPassword
      };
    }));

    const result = await prisma.user.createMany({
      data: hashedUsers,
      skipDuplicates: true,
    });

    res.json({ error: 'Bulk import successful', count: result.count });
  } catch (error: any) {
    console.error('Error in bulk import:', error);
    res.status(500).json({ error: `Failed to bulk import users: ${error.message}` });
  }
};

// GET /api/admin/analytics/dashboard
export const getDashboardAnalytics = async (req: any, res: Response) => {
  try {
    const adminUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { department: true }
    });

    const department = adminUser?.department;

    // Base filters for department-specific data - ONLY count ACADEMIC teams/projects
    const userFilter = department ? { department } : {};
    const teamFilter = department ? { lead: { department }, type: TeamType.ACADEMIC } : { type: TeamType.ACADEMIC };
    const projectFilter = department ? { team: { lead: { department } }, type: ProjectType.ACADEMIC } : { type: ProjectType.ACADEMIC };
    const eventFilter = department ? { creator: { department } } : {};
    
    // For communities, we'll need to check the creator's department. 
    // Since there's no direct relation in Prisma, we'll fetch department user IDs first if needed.
    let communityFilter: any = {};
    if (department) {
      const deptUserIds = await prisma.user.findMany({
        where: { department },
        select: { id: true }
      }).then(users => users.map(u => u.id));
      
      communityFilter = { creatorId: { in: deptUserIds } };
    }

    const totalUsers = await prisma.user.count({ where: userFilter });
    const totalTeams = await prisma.team.count({ where: teamFilter });
    const totalProjects = await prisma.project.count({ where: projectFilter });
    const totalCommunities = await prisma.community.count({ where: communityFilter });
    const totalEvents = await prisma.event.count({ where: eventFilter });

    // Academic Teams of the department
    const academicTeamsRaw = await prisma.team.findMany({
      where: {
        ...teamFilter,
        type: 'ACADEMIC'
      },
      include: {
        lead: {
          select: { fullName: true, email: true, department: true }
        },
        members: {
          include: {
            user: {
              select: { fullName: true, avatar: true }
            }
          }
        },
        projects: {
          include: {
            milestones: {
              include: {
                subTasks: true
              }
            }
          }
        },
        weeklyLogs: {
          select: { commits: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const academicTeams = academicTeamsRaw.map(team => {
      if (!team.projects) return team;

      const project = team.projects;
      const milestones = project.milestones || [];
      const totalSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.length || 0), 0);
      const completedSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.filter(s => s.isCompleted).length || 0), 0);

      let progress = project.progress;
      if (totalSubTasks > 0) {
        progress = Math.round((completedSubTasks / totalSubTasks) * 100);
      } else if (milestones.length > 0) {
        const completedMilestones = milestones.filter(m => m.isCompleted).length;
        progress = Math.round((completedMilestones / milestones.length) * 100);
      }

      let totalCommits = 0;
      team.weeklyLogs?.forEach((log: any) => {
        if (log.commits && typeof log.commits === 'object') {
          Object.values(log.commits).forEach((count: any) => {
            if (typeof count === 'number') totalCommits += count;
          });
        }
      });

      let status = project.status;
      if (progress === 100) {
        status = "Completed";
      } else if (progress > 0) {
        status = "In Progress";
      } else if (totalCommits > 0 && status === "Not Started") {
        status = "Started";
      }

      return {
        ...team,
        projects: {
          ...project,
          progress,
          status,
          totalCommits
        }
      };
    });

    // Academic Projects of the department
    const academicProjectsRaw = await prisma.project.findMany({
      where: {
        ...projectFilter,
        type: 'ACADEMIC'
      },
      include: {
        team: {
          include: {
            lead: {
              select: { fullName: true, department: true }
            },
            weeklyLogs: {
              select: { commits: true }
            }
          }
        },
        milestones: {
          include: {
            subTasks: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const academicProjects = academicProjectsRaw.map(project => {
      const milestones = project.milestones || [];
      const totalSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.length || 0), 0);
      const completedSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.filter(s => s.isCompleted).length || 0), 0);

      let progress = project.progress;
      if (totalSubTasks > 0) {
        progress = Math.round((completedSubTasks / totalSubTasks) * 100);
      } else if (milestones.length > 0) {
        const completedMilestones = milestones.filter(m => m.isCompleted).length;
        progress = Math.round((completedMilestones / milestones.length) * 100);
      }

      let totalCommits = 0;
      project.team?.weeklyLogs?.forEach((log: any) => {
        if (log.commits && typeof log.commits === 'object') {
          Object.values(log.commits).forEach((count: any) => {
            if (typeof count === 'number') totalCommits += count;
          });
        }
      });

      let status = project.status;
      if (progress === 100) {
        status = "Completed";
      } else if (progress > 0) {
        status = "In Progress";
      } else if (totalCommits > 0 && status === "Not Started") {
        status = "Started";
      }

      return {
        ...project,
        progress,
        status,
        totalCommits
      };
    });

    res.json({
      metrics: {
        totalUsers,
        totalTeams,
        totalProjects,
        totalCommunities,
        totalEvents,
      },
      academicTeams,
      academicProjects,
      department: department || 'All'
    });
  } catch (error: any) {
    console.error('Error fetching dashboard analytics:', error);
    res.status(500).json({ error: `Failed to fetch dashboard analytics: ${error.message}` });
  }
};

// GET /api/admin/analytics/users
export const getUserStatistics = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        department: true,
        isVerified: true,
      }
    });

    // We can also compute stats
    const verifiedUsers = users.filter((u: any) => u.isVerified).length;
    const students = users.filter((u: any) => u.role === 'STUDENT').length;
    const mentors = users.filter((u: any) => u.role === 'MENTOR').length;

    res.json({
      stats: {
        total: users.length,
        verified: verifiedUsers,
        students,
        mentors,
      },
      users
    });
  } catch (error: any) {
    console.error('Error fetching user statistics:', error);
    res.status(500).json({ error: `Failed to fetch user statistics: ${error.message}` });
  }
};

// POST /api/admin/domains
export const manageDomains = async (req: Request, res: Response) => {
  try {
    const { name, description, category } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Domain name is required' });
    }

    const newDomain = await prisma.domain.create({
      data: {
        name,
        description,
        category: category || 'Skill'
      }
    });

    res.json(newDomain);
  } catch (error: any) {
    console.error('Error managing domains:', error);
    res.status(500).json({ error: `Failed to create domain: ${error.message}` });
  }
};

// GET /api/admin/domains
export const getDomains = async (req: Request, res: Response) => {
    try {
      const domains = await prisma.domain.findMany();
      res.json(domains);
    } catch (error: any) {
      console.error('Error fetching domains:', error);
      res.status(500).json({ error: `Failed to fetch domains: ${error.message}` });
    }
};

// GET /api/admin/certifications
export const getCertifications = async (req: Request, res: Response) => {
  try {
    const currentUser = (req as any).user;
    
    const whereClause: any = {};

    const certifications = await prisma.certification.findMany({
      where: whereClause,
      include: { user: { select: { fullName: true, email: true, department: true } } },
      orderBy: { date: 'desc' }
    });
    res.json(certifications);
  } catch (error: any) {
    console.error('Error fetching certifications:', error);
    res.status(500).json({ error: `Failed to fetch certifications: ${error.message}` });
  }
};

// GET /api/admin/achievements
export const getAchievements = async (req: Request, res: Response) => {
  try {
    const currentUser = (req as any).user;
    
    const whereClause: any = {};

    const achievements = await prisma.achievement.findMany({
      where: whereClause,
      include: { user: { select: { fullName: true, email: true, department: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(achievements);
  } catch (error: any) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ error: `Failed to fetch achievements: ${error.message}` });
  }
};

// approveCertification and approveAchievement removed - zero approval system implemented

// GET /api/admin/communities
export const getCommunities = async (req: Request, res: Response) => {
  try {
    const communities = await prisma.community.findMany({
      include: { members: true },
      orderBy: { name: 'asc' }
    });
    res.json(communities);
  } catch (error: any) {
    console.error('Error fetching communities:', error);
    res.status(500).json({ error: `Failed to fetch communities: ${error.message}` });
  }
};

// Allow toggling user isVerified status
export const verifyUser = async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const { isVerified } = req.body;
  
      const updatedUser = await prisma.user.update({
        where: { id: userId as string },
        data: { isVerified: Boolean(isVerified) },
      });
  
      res.json(updatedUser);
    } catch (error: any) {
      console.error('Error verifying user:', error);
      res.status(500).json({ error: `Failed to verify user: ${error.message}` });
    }
};

// GET /api/admin/department-dashboard
export const getDepartmentDashboard = async (req: any, res: Response) => {
  try {
    const adminUser = await prisma.user.findUnique({ where: { id: req.user.id } });
    
    if (!adminUser) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    const whereClause: any = { role: 'STUDENT' };
    if (adminUser.department) {
      whereClause.department = adminUser.department;
    }

    const students = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        fullName: true,
        department: true,
        avatar: true,
        githubUsername: true,
        _count: {
          select: {
            certifications: true,
            achievements: true
          }
        }
      }
    });

    const totalStudents = students.length;
    let totalCertifications = 0;
    let totalAchievements = 0;

    students.forEach(s => {
      totalCertifications += s._count.certifications;
      totalAchievements += s._count.achievements;
    });

    res.json({
      totalStudents,
      totalCertifications,
      totalAchievements,
      students
    });

  } catch (error: any) {
    console.error('Error fetching department dashboard:', error);
    res.status(500).json({ error: `Failed to fetch dashboard data: ${error.message}` });
  }
};

export const createCommunity = async (req: any, res: Response) => {
  try {
    const adminId = req.user.id;
    const { name, description, domain, type, websiteUrl, location, socialLinks } = req.body;
    
    if (!name || !description || !domain || !type) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Safety check for website
    if (websiteUrl) {
      const isSafe = await isUrlSafe(websiteUrl);
      if (!isSafe) {
        return res.status(400).json({ error: "Malicious website URL detected." });
      }
    }

    // Safety check for social links
    if (socialLinks) {
      const links = Array.isArray(socialLinks) ? socialLinks : Object.values(socialLinks);
      for (const link of links) {
        if (typeof link === 'string' && link.startsWith('http')) {
          const isSafe = await isUrlSafe(link);
          if (!isSafe) {
            return res.status(400).json({ error: `Malicious social link detected: ${link}` });
          }
        }
      }
    }

    const newCommunity = await prisma.community.create({
      data: {
        name,
        description,
        domain,
        type: type, // LOCAL or GLOBAL
        status: 'APPROVED',
        creatorId: adminId,
        websiteUrl,
        location: Array.isArray(location) ? location : [],
        socialLinks: socialLinks || []
      }
    });

    res.status(201).json(newCommunity);
  } catch (error: any) {
    console.error('Error creating community:', error);
    res.status(500).json({ error: `Failed to create community: ${error.message}` });
  }
};

export const updateCommunity = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, domain, type, status, location, websiteUrl, socialLinks } = req.body;

    // Safety check for website
    if (websiteUrl) {
      const isSafe = await isUrlSafe(websiteUrl);
      if (!isSafe) {
        return res.status(400).json({ error: "Malicious website URL detected." });
      }
    }

    // Safety check for social links
    if (socialLinks) {
      const links = Array.isArray(socialLinks) ? socialLinks : Object.values(socialLinks);
      for (const link of links) {
        if (typeof link === 'string' && link.startsWith('http')) {
          const isSafe = await isUrlSafe(link);
          if (!isSafe) {
            return res.status(400).json({ error: `Malicious social link detected: ${link}` });
          }
        }
      }
    }

    const updatedCommunity = await prisma.community.update({
      where: { id },
      data: {
        name,
        description,
        domain,
        type,
        status,
        websiteUrl,
        location: Array.isArray(location) ? location : undefined,
        socialLinks: socialLinks || undefined
      }
    });

    res.json(updatedCommunity);
  } catch (error: any) {
    console.error('Error updating community:', error);
    res.status(500).json({ error: `Failed to update community: ${error.message}` });
  }
};

export const deleteCommunity = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    
    // First delete all members
    await prisma.communityMember.deleteMany({
      where: { communityId: id }
    });
    
    // Then delete the community
    await prisma.community.delete({
      where: { id }
    });

    res.json({ error: 'Community deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting community:', error);
    res.status(500).json({ error: `Failed to delete community: ${error.message}` });
  }
};

export const getCommunityMembers = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    
    const members = await prisma.communityMember.findMany({
      where: { communityId: id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            department: true,
            avatar: true
          }
        }
      }
    });

    res.json(members);
  } catch (error: any) {
    console.error('Error fetching community members:', error);
    res.status(500).json({ error: `Failed to fetch members: ${error.message}` });
  }
};

export const getEventAttendees = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    
    const attendees = await prisma.eventAttendee.findMany({
      where: { eventId: id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            department: true,
            avatar: true,
            year: true,
            githubUsername: true
          }
        }
      }
    });

    res.json(attendees);
  } catch (error: any) {
    console.error('Error fetching event attendees:', error);
    res.status(500).json({ error: `Failed to fetch attendees: ${error.message}` });
  }
};

export const getStudentDetails = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const student = await prisma.user.findUnique({
      where: { id: userId as string },
      select: {
        id: true,
        email: true,
        fullName: true,
        department: true,
        year: true,
        avatar: true,
        githubUsername: true,
        bio: true,
        primarySkill: true,
        secondarySkills: true,
        interestedDomain: true,
        portfolioUrl: true,
        linkedinUrl: true,
        twitterUrl: true,
        points: true,
        isVerified: true,
        role: true,
        certifications: {
          orderBy: { date: 'desc' }
        },
        achievements: {
          orderBy: { createdAt: 'desc' }
        },
        teams: {
          where: {
            team: {
              type: 'ACADEMIC'
            }
          },
          include: {
            team: {
              include: {
                projects: {
                  include: {
                    milestones: {
                      include: {
                        subTasks: true
                      }
                    }
                  }
                },
                weeklyLogs: {
                  select: { commits: true }
                }
              }
            }
          }
        },
        _count: {
          select: {
            certifications: true,
            achievements: true,
            teams: true,
            communities: true
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Process projects to calculate real-time progress and status
    const processedTeams = student.teams.map((t: any) => {
      const team = t.team;
      const project = team.projects;
      if (!project) return t;

      const milestones = project.milestones || [];
      const progress = calculateProjectProgress(milestones);
      
      let totalCommits = 0;
      team.weeklyLogs?.forEach((log: any) => {
        if (log.commits && typeof log.commits === 'object') {
          Object.values(log.commits).forEach((count: any) => {
            if (typeof count === 'number') totalCommits += count;
          });
        }
      });

      let status = project.status;
      if (progress === 100) {
        status = "Completed";
      } else if (progress > 0) {
        status = "In Progress";
      } else if (totalCommits > 0 && (status === "Not Started" || status === "Started")) {
        status = "In Progress"; // If there are commits, it's definitely in progress
      }

      return {
        ...t,
        team: {
          ...team,
          projects: {
            ...project,
            progress,
            status
          }
        }
      };
    });

    res.json({
      ...student,
      teams: processedTeams
    });
  } catch (error: any) {
    console.error('Error fetching student details:', error);
    res.status(500).json({ error: `Failed to fetch student details: ${error.message}` });
  }
};
