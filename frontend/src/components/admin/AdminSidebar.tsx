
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
  Award, 
  Settings, 
  LogOut,
  GraduationCap,
  FileCheck,
  BarChart3,
  Shield
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const AdminSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  
  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  const navItems = [
    { 
      icon: LayoutDashboard, 
      path: "/admin", 
      tooltip: "Dashboard" 
    },
    { 
      icon: Users, 
      path: "/admin/students", 
      tooltip: "Students" 
    },
    { 
      icon: FileCheck, 
      path: "/admin/approvals", 
      tooltip: "Approvals" 
    },
    { 
      icon: Award, 
      path: "/admin/certifications", 
      tooltip: "Certifications" 
    },
    { 
      icon: BarChart3, 
      path: "/admin/analytics", 
      tooltip: "Analytics" 
    },
    { 
      icon: Settings, 
      path: "/admin/settings", 
      tooltip: "Settings" 
    },
  ];

  const isActive = (path: string) => {
    if (path === "/admin") {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader>
        <div className="flex justify-center items-center p-2 mb-4">
          <div className="flex items-center gap-2">
            <Shield size={24} className="text-primary" />
            <GraduationCap size={24} className="text-primary" />
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.path}>
              <SidebarMenuButton 
                tooltip={item.tooltip}
                isActive={isActive(item.path)}
                onClick={() => navigate(item.path)}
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

export default AdminSidebar;
