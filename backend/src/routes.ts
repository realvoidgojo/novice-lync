import { Router } from 'express';
import { matchProjects } from './controllers/match.controller.js';
import { authMiddleware } from './middleware/auth.middleware.js';
import { login, registerStudent, registerStaff, verifyGithub, getMe } from './controllers/auth.controller.js';
import { getStats, getActivity } from './controllers/dashboard.controller.js';
import { getProjects, getProjectById, updateProject, createProject, deleteProject, updateProjectMilestones, updateProjectTasks } from './controllers/project.controller.js';
import { getAllEvents, createEvent, deleteEvent } from './controllers/event.controller.js';
import { getRecommendedConnections, getPendingRequests, getAllUsers, getFriends, getMessages, sendMessage } from './controllers/connection.controller.js';
import { getMyCommunities, getExploreCommunities, joinCommunity, submitCommunity, updateCommunityStatus } from './controllers/community.controller.js';
import { getAchievements, createCertification, createAchievement, getRankings } from './controllers/achievement.controller.js';
import { getMyTeams, getAllTeams, createTeam, deleteTeam, acceptInvite, getMentors } from './controllers/team.controller.js';
import { requestConnection, acceptConnection, declineConnection } from './controllers/connection.controller.js';
import { updateProfile, changePassword, verifyAndUpdateGithub, getPublicProfile } from './controllers/user.controller.js';
import { handleGithubCallback, saveGithubInstallation, deleteGithubInstallation, getStudentInsights, handleGithubWebhook, syncGithubInstallation, getProjectCommits, getProjectBranches, getProjectCollaborators, getProjectContributorStats } from './controllers/github.controller.js';

const router = Router();

router.post('/auth/login', login);
router.post('/auth/register/student', registerStudent);
router.post('/auth/register/staff', registerStaff);
router.post('/auth/github/verify', verifyGithub);
router.get('/users/me', authMiddleware, getMe);

router.get('/dashboard/stats', authMiddleware, getStats);
router.get('/dashboard/activity', authMiddleware, getActivity);
router.get('/dashboard/projects', authMiddleware, getProjects);
router.post('/dashboard/projects', authMiddleware, createProject);
router.get('/dashboard/projects/:id', authMiddleware, getProjectById);
router.patch('/dashboard/projects/:id', authMiddleware, updateProject);
router.patch('/dashboard/projects/:id/milestones', authMiddleware, updateProjectMilestones);
router.patch('/dashboard/projects/:id/tasks', authMiddleware, updateProjectTasks);
router.delete('/dashboard/projects/:id', authMiddleware, deleteProject);

// Event Routes
router.get('/events', getAllEvents);
router.post('/events', authMiddleware, createEvent);
router.delete('/events/:id', authMiddleware, deleteEvent);

// New Student Persona Routes
router.get('/dashboard/connections/recommended', authMiddleware, getRecommendedConnections);
router.get('/dashboard/connections/all', authMiddleware, getAllUsers);
router.get('/dashboard/connections/pending', authMiddleware, getPendingRequests);
router.get('/dashboard/connections/friends', authMiddleware, getFriends);
router.get('/dashboard/connections/chat/:friendId', authMiddleware, getMessages);
router.post('/dashboard/connections/chat/:friendId', authMiddleware, sendMessage);
router.post('/dashboard/connections/request', authMiddleware, requestConnection);
router.post('/dashboard/connections/accept', authMiddleware, acceptConnection);
router.post('/dashboard/connections/decline', authMiddleware, declineConnection);
router.get('/dashboard/communities/mine', authMiddleware, getMyCommunities);
router.get('/dashboard/communities/explore', authMiddleware, getExploreCommunities);
router.post('/dashboard/communities/join', authMiddleware, joinCommunity);
router.post('/dashboard/communities/submit', authMiddleware, submitCommunity);
router.patch('/dashboard/communities/status', authMiddleware, updateCommunityStatus);
router.get('/dashboard/achievements', authMiddleware, getAchievements);
router.post('/dashboard/achievements/certifications', authMiddleware, createCertification);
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
router.post('/users/change-password', authMiddleware, changePassword);
router.post('/users/verify-github', authMiddleware, verifyAndUpdateGithub);
router.get('/users/profile/:githubUsername', getPublicProfile);

// Secure the match route with the Auth Middleware
router.post('/match/projects', authMiddleware, matchProjects);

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

export default router;
