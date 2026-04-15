
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Users, 
  CalendarClock, 
  UserRound, 
  FolderKanban, 
  Settings, 
  LogOut,
  GraduationCap,
  Globe,
  Award,
  UserCircle
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const DashboardSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  
  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  const navItems = [
    { 
      icon: LayoutDashboard, 
      path: "/dashboard", 
      tooltip: "Dashboard" 
    },
    { 
      icon: UserCircle, 
      path: user?.githubUsername ? `/@${user.githubUsername}` : "/dashboard/settings?setup=true", 
      tooltip: "My Profile" 
    },
    { 
      icon: UserRound, 
      path: "/dashboard/connect", 
      tooltip: "Connect" 
    },
    { 
      icon: CalendarClock, 
      path: "/dashboard/events", 
      tooltip: "Events" 
    },
    { 
      icon: Users, 
      path: "/dashboard/teams", 
      tooltip: "Teams" 
    },
    { 
      icon: FolderKanban, 
      path: "/dashboard/projects", 
      tooltip: "Projects" 
    },
    { 
      icon: Globe, 
      path: "/dashboard/communities", 
      tooltip: "Communities" 
    },
    { 
      icon: Award, 
      path: "/dashboard/achievements", 
      tooltip: "Achievements" 
    },
    { 
      icon: Settings, 
      path: "/dashboard/settings", 
      tooltip: "Settings" 
    },
  ];

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader>
        <div className="flex justify-center items-center p-2 mb-4">
          <GraduationCap size={28} className="text-primary" />
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.path}>
              <SidebarMenuButton 
                tooltip={item.tooltip}
                isActive={isActive(item.path)}
                onClick={() => {
                  navigate(item.path);
                }}
              >
                <item.icon />
                <span>{item.tooltip}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton 
              tooltip="Logout"
              onClick={handleLogout}
              variant="outline"
            >
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default DashboardSidebar;
