
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import DashboardSidebar from "./DashboardSidebar";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const { currentTheme } = useTheme();

  // Simulate auth check
  useEffect(() => {
    // Check if user is logged in (would use actual auth in a real app)
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    
    if (!isLoggedIn) {
      toast.error("Please login to access the dashboard");
      navigate("/auth");
    } else {
      setIsLoading(false);
    }
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary font-semibold">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className={`flex min-h-screen w-full theme-${currentTheme}`}>
        <DashboardSidebar />
        <main className="flex-1 overflow-auto">
          <div className="container mx-auto py-6 px-4">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
