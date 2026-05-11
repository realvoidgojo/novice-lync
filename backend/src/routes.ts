import { Router } from 'express';
import { matchProjects } from './controllers/match.controller.js';
import { authMiddleware, optionalAuth } from './middleware/auth.middleware.js';
import { login, registerStudent, registerStaff, registerMentor, verifyGithub, getMe } from './controllers/auth.controller.js';
import { getStats, getActivity } from './controllers/dashboard.controller.js';
import { getProjects, getProjectById, updateProject, createProject, deleteProject, updateProjectMilestones, updateProjectTasks, getProjectTeamStats, getProjectWeeklyLogs } from './controllers/project.controller.js';
import { getAllEvents, createEvent, deleteEvent, joinEvent } from './controllers/event.controller.js';
import { getRecommendedConnections, getPendingRequests, getAllUsers, getFriends, getMessages, sendMessage, markViewOnceRead, markMessagesAsRead, deleteMessage } from './controllers/connection.controller.js';
import { getMyCommunities, getExploreCommunities, joinCommunity, submitCommunity, updateCommunityStatus, getCommunityById } from './controllers/community.controller.js';
import { getAchievements, createCertification, createAchievement, getRankings, deleteCertification, deleteAchievement, updateCertification, updateAchievement } from './controllers/achievement.controller.js';
import { getMyTeams, getAllTeams, createTeam, deleteTeam, acceptInvite, getMentors } from './controllers/team.controller.js';
import { requestConnection, acceptConnection, declineConnection, getUserById } from './controllers/connection.controller.js';
import { updateProfile, changePassword, verifyAndUpdateGithub, getPublicProfile, updatePublicKey } from './controllers/user.controller.js';
import { handleGithubCallback, saveGithubInstallation, deleteGithubInstallation, getStudentInsights, handleGithubWebhook, syncGithubInstallation, getProjectCommits, getProjectBranches, getProjectCollaborators, getProjectContributorStats } from './controllers/github.controller.js';
import { getMentees, submitReview, getMentorAnalytics, getMentorRecommendations, getTeamProjectOverview, getWeeklyLogs, updateWeeklyLogNote, generateWeeklySummaryForTeam, generateMentorReviewForTeam } from './controllers/mentor.controller.js';
import { changeUserRole, approveCommunity, bulkImportUsers, getDashboardAnalytics, getUserStatistics, getDepartmentDashboard, manageDomains, getDomains, verifyUser, getCertifications, getCommunities, getAchievements as adminGetAchievements, createCommunity, updateCommunity, deleteCommunity, getCommunityMembers, getEventAttendees, getStudentDetails } from './controllers/admin.controller.js';
import { getMilestones, createMilestone, toggleMilestone, toggleSubMilestone, deleteMilestone } from './controllers/milestone.controller.js';
import { validateCertificateHandler } from './controllers/certificationValidator.controller.js';
import { roleMiddleware } from './middleware/role.middleware.js';
import { registerDeviceKey, saveKeyBackup, getKeyBackup } from './controllers/e2e.controller.js';
import { getNotifications, markAsRead, markAllAsRead, clearAllNotifications, deleteNotification } from './controllers/notification.controller.js';

const router = Router();

router.post('/auth/login', login);

router.post('/auth/register/student', registerStudent);
router.post('/auth/register/staff', registerStaff);
router.post('/auth/register/mentor', registerMentor);
router.post('/auth/github/verify', verifyGithub);
router.get('/users/me', authMiddleware, getMe);

router.get('/dashboard/stats', authMiddleware, getStats);
router.get('/dashboard/activity', authMiddleware, getActivity);
router.get('/dashboard/projects', authMiddleware, getProjects);
router.post('/dashboard/projects', authMiddleware, createProject);
router.get('/dashboard/projects/:id', authMiddleware, getProjectById);
router.get('/dashboard/projects/:id/weekly-logs', authMiddleware, getProjectWeeklyLogs);
router.patch('/dashboard/projects/:id', authMiddleware, updateProject);
router.patch('/dashboard/projects/:id/milestones', authMiddleware, updateProjectMilestones);
router.patch('/dashboard/projects/:id/tasks', authMiddleware, updateProjectTasks);
router.delete('/dashboard/projects/:id', authMiddleware, deleteProject);
router.get('/projects/:id/team-stats', authMiddleware, getProjectTeamStats);

// Milestone Routes
router.get('/projects/:projectId/milestones', authMiddleware, getMilestones);
router.post('/projects/:projectId/milestones', authMiddleware, createMilestone);
router.patch('/milestones/:id/toggle', authMiddleware, toggleMilestone);
router.patch('/submilestones/:id/toggle', authMiddleware, toggleSubMilestone);
router.delete('/milestones/:id', authMiddleware, deleteMilestone);

// Event Routes
router.get('/events', optionalAuth, getAllEvents);
router.post('/events', authMiddleware, createEvent);
router.post('/events/:id/join', authMiddleware, joinEvent);
router.delete('/events/:id', authMiddleware, deleteEvent);

// New Student Persona Routes
router.get('/dashboard/connections/recommended', authMiddleware, getRecommendedConnections);
router.get('/dashboard/connections/all', authMiddleware, getAllUsers);
router.get('/dashboard/connections/pending', authMiddleware, getPendingRequests);
router.get('/dashboard/connections/friends', authMiddleware, getFriends);
router.get('/dashboard/connections/chat/:friendId', authMiddleware, getMessages);
router.post('/dashboard/connections/chat/:friendId', authMiddleware, sendMessage);
router.patch('/dashboard/connections/chat/message/:id/view', authMiddleware, markViewOnceRead);
router.patch('/dashboard/connections/chat/:friendId/read', authMiddleware, markMessagesAsRead);
router.delete('/dashboard/connections/chat/message/:messageId', authMiddleware, deleteMessage);
router.post('/dashboard/connections/request', authMiddleware, requestConnection);
router.post('/dashboard/connections/accept', authMiddleware, acceptConnection);
router.post('/dashboard/connections/decline', authMiddleware, declineConnection);
router.get('/dashboard/connections/user/:userId', authMiddleware, getUserById);
router.get('/dashboard/communities/mine', authMiddleware, getMyCommunities);
router.get('/dashboard/communities/explore', authMiddleware, getExploreCommunities);
router.get('/dashboard/communities/:id', authMiddleware, getCommunityById);
router.post('/dashboard/communities/join', authMiddleware, joinCommunity);
router.post('/dashboard/communities/submit', authMiddleware, submitCommunity);
router.patch('/dashboard/communities/status', authMiddleware, updateCommunityStatus);
router.get('/dashboard/achievements', authMiddleware, getAchievements);
router.post('/dashboard/achievements/certifications', authMiddleware, createCertification);
router.post('/dashboard/achievements/certifications/validate', authMiddleware, validateCertificateHandler);
router.post('/dashboard/achievements/competitive', authMiddleware, createAchievement);
router.get('/dashboard/achievements/rankings', authMiddleware, getRankings);

// Team Routes
router.get('/dashboard/teams/mine', authMiddleware, getMyTeams);
router.get('/dashboard/teams/all', authMiddleware, getAllTeams);
router.get('/dashboard/teams/mentors', authMiddleware, getMentors);
router.post('/dashboard/teams/create', authMiddleware, createTeam);
router.delete('/dashboard/teams/:id', authMiddleware, deleteTeam);
router.post('/dashboard/teams/:teamId/accept', authMiddleware, acceptInvite);

// User Profile Routes
router.patch('/users/profile', authMiddleware, updateProfile);
router.patch('/users/public-key', authMiddleware, updatePublicKey);
router.post('/users/change-password', authMiddleware, changePassword);
router.post('/users/verify-github', authMiddleware, verifyAndUpdateGithub);
router.get('/users/profile/:githubUsername', getPublicProfile);

// E2E Routes
router.post('/e2e/device/register', authMiddleware, registerDeviceKey);
router.post('/e2e/backup', authMiddleware, saveKeyBackup);
router.get('/e2e/backup', authMiddleware, getKeyBackup);

// Secure the match route with the Auth Middleware
router.post('/match/projects', authMiddleware, matchProjects);

// Notification Routes
router.get('/notifications', authMiddleware, getNotifications);
router.patch('/notifications/:id/read', authMiddleware, markAsRead);
router.post('/notifications/read-all', authMiddleware, markAllAsRead);
router.delete('/notifications', authMiddleware, clearAllNotifications);
router.delete('/notifications/:id', authMiddleware, deleteNotification);

// GitHub Integration Routes
router.get('/github/callback', handleGithubCallback);
router.post('/github/installation', authMiddleware, saveGithubInstallation);
router.delete('/github/installation', authMiddleware, deleteGithubInstallation);
router.get('/github/sync', authMiddleware, syncGithubInstallation);
router.get('/github/insights', authMiddleware, getStudentInsights);
router.get('/github/commits', authMiddleware, getProjectCommits);
router.get('/github/branches', authMiddleware, getProjectBranches);
router.get('/github/collaborators', authMiddleware, getProjectCollaborators);
router.get('/github/stats', authMiddleware, getProjectContributorStats);
router.post('/github/webhook', handleGithubWebhook);

// Mentor Specific Routes
router.get('/mentor/mentees', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), getMentees);
router.post('/mentor/review/:teamId', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), submitReview);
router.get('/mentor/analytics', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), getMentorAnalytics);
router.get('/mentor/recommendations', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), getMentorRecommendations);
router.get('/mentor/team/:teamId/overview', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), getTeamProjectOverview);
router.get('/mentor/team/:teamId/weekly-logs', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), getWeeklyLogs);
router.post('/mentor/team/:teamId/weekly-logs/generate', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), generateWeeklySummaryForTeam);
router.post('/mentor/team/:teamId/weekly-logs/generate-review', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), generateMentorReviewForTeam);
router.patch('/mentor/weekly-logs/:logId/notes', authMiddleware, roleMiddleware(['MENTOR', 'ADMIN']), updateWeeklyLogNote);
// Mentor routes cleaned up to remove redundant approval system


// Admin / Institution Routes
router.post('/admin/users/:userId/role', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), changeUserRole);
router.patch('/admin/users/:userId/verify', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), verifyUser);
router.get('/admin/certifications', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getCertifications);
router.get('/admin/achievements', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), adminGetAchievements);
router.delete('/admin/certifications/:id', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), deleteCertification);
router.delete('/admin/achievements/:id', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), deleteAchievement);
router.patch('/admin/certifications/:id', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), updateCertification);
router.patch('/admin/achievements/:id', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), updateAchievement);
router.get('/admin/communities', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getCommunities);
router.patch('/admin/communities/:communityId/approve', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), approveCommunity);
router.post('/admin/users/bulk-import', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), bulkImportUsers);
router.get('/admin/analytics/dashboard', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getDashboardAnalytics);
router.get('/admin/analytics/users', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getUserStatistics);
router.get('/admin/department-dashboard', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getDepartmentDashboard);
router.post('/admin/communities', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), createCommunity);
router.get('/admin/communities/:id/members', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getCommunityMembers);
router.patch('/admin/communities/:id', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), updateCommunity);
router.delete('/admin/communities/:id', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), deleteCommunity);
router.get('/admin/events/:id/attendees', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getEventAttendees);
router.post('/admin/domains', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), manageDomains);
router.get('/admin/domains', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getDomains);
router.get('/admin/students/:userId', authMiddleware, roleMiddleware(['ADMIN', 'INSTITUTION']), getStudentDetails);

export default router;
