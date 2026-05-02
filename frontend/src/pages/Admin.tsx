import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminCertifications from "@/components/admin/AdminCertifications";
import AdminCommunities from "@/components/admin/AdminCommunities";
import AdminEvents from "@/components/admin/AdminEvents";
import AdminAnalytics from "@/components/admin/AdminAnalytics";

const ProjectsPage = lazy(() => import("@/components/dashboard/ProjectsPage"));
const ProjectDashboard = lazy(() => import("@/components/dashboard/ProjectDashboard"));

const PageLoader = () => (
  <div className="flex items-center justify-center h-[60vh]">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary"></div>
  </div>
);

const Admin = () => {
  return (
    <AdminLayout>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" replace />} />
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="/certifications" element={<AdminCertifications />} />
          <Route path="/communities" element={<AdminCommunities />} />
          <Route path="/events" element={<AdminEvents />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectDashboard />} />
          <Route path="/analytics" element={<AdminAnalytics />} />
        </Routes>
      </Suspense>
    </AdminLayout>
  );
};

export default Admin;
