
import { Routes, Route } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import DashboardHome from "@/components/dashboard/DashboardHome";
import ConnectPage from "@/components/dashboard/ConnectPage";
import EventsPage from "@/components/dashboard/EventsPage";
import TeamsPage from "@/components/dashboard/TeamsPage";
import ProjectsPage from "@/components/dashboard/ProjectsPage";
import ProjectDashboard from "@/components/dashboard/ProjectDashboard";
import SettingsPage from "@/components/dashboard/SettingsPage";
import CommunitiesPage from "@/components/dashboard/CommunitiesPage";
import CommunityDetail from "@/components/dashboard/communities/CommunityDetail";
import AchievementsPage from "@/components/dashboard/achievements/AchievementsPage";

const Dashboard = () => {
  return (
    <DashboardLayout>
      <Routes>
        <Route path="/" element={<DashboardHome />} />
        <Route path="/connect" element={<ConnectPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/teams" element={<TeamsPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectDashboard />} />
        <Route path="/communities" element={<CommunitiesPage />} />
        <Route path="/communities/:communityId" element={<CommunityDetail />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </DashboardLayout>
  );
};

export default Dashboard;
