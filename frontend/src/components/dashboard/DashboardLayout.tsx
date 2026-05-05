
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import DashboardSidebar from "./DashboardSidebar";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";

import { ChevronLeft, GraduationCap } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading } = useAuth();
  const { currentTheme } = useTheme();

  const canGoBack = location.pathname !== "/dashboard";

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token && !isLoading) {
      navigate("/auth");
    }
  }, [isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full gap-4 p-4 overflow-hidden">
        <Skeleton className="w-64 h-full rounded-xl" />
        <div className="flex-1 space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
          <Skeleton className="h-[calc(100%-200px)] w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <SidebarProvider>
      <div className={`flex flex-col lg:flex-row min-h-screen w-full theme-${currentTheme}`}>
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 h-16 border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3">
            {canGoBack && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => navigate(-1)}
                className="h-9 w-9 text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft size={24} />
              </Button>
            )}
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <GraduationCap size={20} className="text-primary" />
              </div>
              <span className="font-bold text-sm tracking-tight">Novice Lync</span>
            </div>
          </div>
          
          <button 
            onClick={() => navigate(user.githubUsername ? `/u/@${user.githubUsername}` : "/dashboard/settings")}
            className="h-9 w-9 rounded-full border border-border overflow-hidden active:scale-95 transition-transform"
          >
            {user.avatar ? (
              <img src={user.avatar} alt={user.fullName} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                {user.fullName?.substring(0, 2).toUpperCase()}
              </div>
            )}
          </button>
        </header>

        <DashboardSidebar />
        <main className="flex-1 overflow-auto pb-20 lg:pb-0">
          <div className="container mx-auto py-6 px-4">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
