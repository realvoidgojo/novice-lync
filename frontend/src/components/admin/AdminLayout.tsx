
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AdminSidebar from "./AdminSidebar";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { Shield } from "lucide-react";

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
      <div className={`flex flex-col lg:flex-row min-h-screen w-full theme-${currentTheme}`}>
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 h-16 border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Shield size={20} className="text-primary" />
              </div>
              <span className="font-bold text-sm tracking-tight text-foreground">Admin Portal</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <Shield className="h-4 w-4" />
            </div>
          </div>
        </header>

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
