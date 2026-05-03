import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

const MentorDashboard = lazy(() => import("@/components/mentor/MentorDashboard"));
const TeamReview = lazy(() => import("@/components/mentor/TeamReview"));
const MentorProfile = lazy(() => import("@/components/mentor/MentorProfile"));
const SettingsPage = lazy(() => import("@/components/dashboard/SettingsPage"));
const AdminCertifications = lazy(() => import("@/components/admin/AdminCertifications"));


const PageLoader = () => (
  <div className="flex items-center justify-center h-[60vh]">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary"></div>
  </div>
);

const ProjectsPage = lazy(() => import("@/components/dashboard/ProjectsPage"));
const ProjectDashboard = lazy(() => import("@/components/dashboard/ProjectDashboard"));

const Mentor = () => {
  const { user } = useAuth();

  // Basic RBAC
  if (user && user.role !== 'MENTOR' && user.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <DashboardLayout>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Navigate to="/mentor/dashboard" replace />} />
          <Route path="/dashboard" element={<MentorDashboard />} />
          <Route path="/team/:teamId" element={<TeamReview />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectDashboard />} />
          <Route path="/certifications" element={<AdminCertifications />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
};

export default Mentor;
