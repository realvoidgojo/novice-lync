
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import AdminSidebar from "./AdminSidebar";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const { currentTheme } = useTheme();
  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem("token");
    
    if (!token) {
      toast.error("Please login as admin to access this dashboard");
      navigate("/auth");
    } else if (!authLoading) {
      const isAdmin = user && (user.role === "ADMIN" || user.role === "INSTITUTION" || user.role === "STAFF");
      if (!isAdmin) {
        toast.error("Unauthorized admin access");
        navigate("/dashboard");
      } else {
        setIsLoading(false);
      }
    }
  }, [navigate, user, authLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary font-semibold">Loading admin dashboard...</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className={`flex min-h-screen w-full theme-${currentTheme}`}>
        <AdminSidebar />
        <main className="flex-1 overflow-auto">
          <div className="container mx-auto py-6 px-4">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default AdminLayout;
