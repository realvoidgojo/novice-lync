
import { useNavigate, useLocation } from "react-router-dom";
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
  UserCircle,
  Menu
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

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
      tooltip: "Dashboard",
      essential: true
    },
    { 
      icon: UserRound, 
      path: "/dashboard/connect", 
      tooltip: "Connect",
      essential: true
    },
    { 
      icon: FolderKanban, 
      path: "/dashboard/projects", 
      tooltip: "Projects",
      essential: true
    },
    { 
      icon: Globe, 
      path: "/dashboard/communities", 
      tooltip: "Communities",
      essential: true
    },
    { 
      icon: UserCircle, 
      path: user?.githubUsername ? `/@${user.githubUsername}` : "/dashboard/settings?setup=true", 
      tooltip: "My Profile" 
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

  const essentialItems = navItems.filter(item => item.essential);
  const otherItems = navItems.filter(item => !item.essential);

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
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
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-border px-0 pb-safe">
        <div className="flex items-center justify-between h-16 max-w-lg mx-auto">
          {essentialItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors ${
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon size={20} />
                <span className="text-[10px] font-medium">{item.tooltip}</span>
              </button>
            );
          })}
          
          <Sheet>
            <SheetTrigger asChild>
              <button className="flex flex-col items-center justify-center flex-1 h-full gap-1 text-muted-foreground hover:text-foreground transition-colors">
                <Menu size={20} />
                <span className="text-[10px] font-medium">More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl border-t-2 border-primary/20 pb-10">
              <SheetHeader className="pb-4">
                <SheetTitle className="text-left text-lg font-bold flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-primary/10">
                    <GraduationCap size={20} className="text-primary" />
                  </div>
                  Navigation
                </SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-3 gap-4">
                {otherItems.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => {
                      navigate(item.path);
                    }}
                    className="flex flex-col items-center justify-center p-4 rounded-2xl bg-muted/30 hover:bg-muted/50 transition-colors gap-2"
                  >
                    <div className={`p-2 rounded-xl ${isActive(item.path) ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}>
                      <item.icon size={20} />
                    </div>
                    <span className="text-[10px] font-semibold">{item.tooltip}</span>
                  </button>
                ))}
                <button
                  onClick={handleLogout}
                  className="flex flex-col items-center justify-center p-4 rounded-2xl bg-destructive/5 hover:bg-destructive/10 text-destructive transition-colors gap-2"
                >
                  <div className="p-2 rounded-xl bg-destructive/10">
                    <LogOut size={20} />
                  </div>
                  <span className="text-[10px] font-semibold">Logout</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </>
  );
};

export default DashboardSidebar;
