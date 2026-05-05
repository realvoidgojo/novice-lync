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
  Shield,
  Calendar,
  Globe,
  FolderKanban
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sun, Moon, Monitor } from "lucide-react";

const AdminSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { setColorMode, colorMode } = useTheme();
  
  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  const navItems = [
    { 
      icon: LayoutDashboard, 
      path: "/admin/dashboard", 
      tooltip: "Dashboard" 
    },
    { 
      icon: BarChart3, 
      path: "/admin/analytics", 
      tooltip: "Analytics" 
    },
    { 
      icon: FolderKanban, 
      path: "/admin/projects", 
      tooltip: "Explore Projects" 
    },
    { 
      icon: Award, 
      path: "/admin/certifications", 
      tooltip: "Certifications" 
    },
    { 
      icon: Calendar, 
      path: "/admin/events", 
      tooltip: "Events" 
    },
    { 
      icon: Globe, 
      path: "/admin/communities", 
      tooltip: "Communities" 
    },
  ];

  const isActive = (path: string) => {
    if (path === "/admin") {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <div className="hidden lg:block">
        <Sidebar collapsible="icon" variant="floating">
          <SidebarHeader>
            <div className="flex flex-col gap-4 p-2">
              {/* Brand Logo */}
              <div className="flex items-center gap-2 px-2 py-1">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm border border-border/40 shadow-primary/20">
                  <Shield className="size-5" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden animate-in fade-in duration-500">
                  <span className="truncate font-bold text-foreground">Novice Lync</span>
                  <span className="truncate text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-70">Admin Portal</span>
                </div>
              </div>
              
              {/* User Profile Section */}
              <div className="flex items-center gap-3 w-full px-2 py-2.5 rounded-xl bg-primary/5 border border-primary/10 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:border-none transition-all duration-300">
                <Avatar className="h-9 w-9 border border-primary/20 shadow-md shadow-primary/10 shrink-0 transition-transform hover:scale-105 active:scale-95 cursor-pointer">
                    <AvatarImage src={user?.githubUsername ? `https://github.com/${user.githubUsername}.png` : undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                      {user?.fullName?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'A'}
                    </AvatarFallback>
                </Avatar>
                <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden animate-in slide-in-from-left-2 duration-300">
                    <span className="text-sm font-bold truncate leading-none mb-1 text-foreground">
                      {user?.fullName || "Admin User"}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate uppercase tracking-widest font-bold opacity-80">
                      {user?.role || "ADMIN"}
                    </span>
                </div>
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton tooltip="Appearance">
                      {colorMode === "light" ? <Sun /> : colorMode === "dark" ? <Moon /> : <Monitor />}
                      <span>Appearance</span>
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="right" align="end" className="w-48 rounded-xl border-border bg-card">
                    <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Color Mode</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setColorMode("light")} className="gap-2 cursor-pointer">
                      <Sun className="size-4" />
                      <span>Light Mode</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setColorMode("dark")} className="gap-2 cursor-pointer">
                      <Moon className="size-4" />
                      <span>Dark Mode</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setColorMode("system")} className="gap-2 cursor-pointer">
                      <Monitor className="size-4" />
                      <span>System</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton 
                  tooltip="Logout"
                  onClick={handleLogout}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <LogOut />
                  <span>Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
      </div>

      {/* Admin Mobile Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-border px-0 pb-safe shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]">
        <div className="flex items-center justify-between h-16 max-w-lg mx-auto">
          {navItems.slice(0, 5).map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all ${
                  active ? "text-primary scale-110" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon size={18} strokeWidth={active ? 2.5 : 2} />
                <span className={`text-[9px] font-bold tracking-tight ${active ? "opacity-100" : "opacity-70"}`}>{item.tooltip}</span>
              </button>
            );
          })}
          
          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center flex-1 h-full gap-1 text-destructive hover:bg-destructive/5 transition-all"
          >
            <LogOut size={18} />
            <span className="text-[9px] font-bold tracking-tight opacity-70">Logout</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default AdminSidebar;
