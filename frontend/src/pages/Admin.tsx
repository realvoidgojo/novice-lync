
import { Routes, Route, Navigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminCertifications from "@/components/admin/AdminCertifications";
import AdminCommunities from "@/components/admin/AdminCommunities";
import AdminEvents from "@/components/admin/AdminEvents";
import AdminAnalytics from "@/components/admin/AdminAnalytics";

const Admin = () => {
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="dashboard" replace />} />
        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/certifications" element={<AdminCertifications />} />
        <Route path="/communities" element={<AdminCommunities />} />
        <Route path="/events" element={<AdminEvents />} />
        <Route path="/analytics" element={<AdminAnalytics />} />
      </Routes>
    </AdminLayout>
  );
};

export default Admin;
