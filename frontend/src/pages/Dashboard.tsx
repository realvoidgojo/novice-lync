
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

const DashboardHome = lazy(() => import("@/components/dashboard/DashboardHome"));
const ConnectPage = lazy(() => import("@/components/dashboard/ConnectPage"));
const EventsPage = lazy(() => import("@/components/dashboard/EventsPage"));
const TeamsPage = lazy(() => import("@/components/dashboard/TeamsPage"));
const ProjectsPage = lazy(() => import("@/components/dashboard/ProjectsPage"));
const ProjectDashboard = lazy(() => import("@/components/dashboard/ProjectDashboard"));
const SettingsPage = lazy(() => import("@/components/dashboard/SettingsPage"));
const CommunitiesPage = lazy(() => import("@/components/dashboard/CommunitiesPage"));
const CommunityDetail = lazy(() => import("@/components/dashboard/communities/CommunityDetail"));
const AchievementsPage = lazy(() => import("@/components/dashboard/achievements/AchievementsPage"));

const PageLoader = () => (
  <div className="flex items-center justify-center h-[60vh]">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary"></div>
  </div>
);

const Dashboard = () => {
  return (
    <DashboardLayout>
      <Suspense fallback={<PageLoader />}>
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
      </Suspense>
    </DashboardLayout>
  );
};

export default Dashboard;
