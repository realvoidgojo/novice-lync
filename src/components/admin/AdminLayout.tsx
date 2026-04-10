
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import AdminSidebar from "./AdminSidebar";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const { currentTheme } = useTheme();

  useEffect(() => {
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    const userType = localStorage.getItem("userType");
    
    if (!isLoggedIn || userType !== "admin") {
      toast.error("Please login as admin to access this dashboard");
      navigate("/auth");
    } else {
      setIsLoading(false);
    }
  }, [navigate]);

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
