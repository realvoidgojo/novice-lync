
import { useNavigate, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Menu,
  Zap,
  BarChart3,
  Shield,
  Bell
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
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
  
  const { data: notificationsData } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch notifications");
      return response.json();
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  const unreadCount = notificationsData?.unreadCount || 0;

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  const isAdmin = user && (user.role === 'ADMIN' || user.role === 'INSTITUTION' || user.role === 'STAFF');

  const navItems = [
    { 
      icon: LayoutDashboard, 
      path: "/dashboard", 
      tooltip: "Dashboard",
      essential: true
    },
    ...(isAdmin ? [{
      icon: Shield,
      path: "/admin",
      tooltip: "Admin Portal",
      essential: true
    }] : []),
    { 
      icon: UserCircle, 
      path: user?.githubUsername ? `/u/@${user.githubUsername}` : "/dashboard/settings?setup=true", 
      tooltip: "My Profile",
      essential: true
    },
    { 
      icon: UserRound, 
      path: "/dashboard/connect", 
      tooltip: "Connect"
    },
    { 
      icon: Users, 
      path: "/dashboard/teams", 
      tooltip: "Teams"
    },
    { 
      icon: FolderKanban, 
      path: "/dashboard/projects", 
      tooltip: "Projects",
      essential: true
    },
    { 
      icon: CalendarClock, 
      path: "/dashboard/events", 
      tooltip: "Events" 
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
      icon: Bell, 
      path: "/dashboard/notifications", 
      tooltip: "Notifications",
      essential: true
    },
    { 
      icon: Settings, 
      path: "/dashboard/settings", 
      tooltip: "Settings" 
    },
  ];

  const mentorItems = [
    { 
      icon: LayoutDashboard, 
      path: "/mentor/dashboard", 
      tooltip: "Dashboard",
      essential: true
    },
    { 
      icon: FolderKanban, 
      path: "/mentor/projects", 
      tooltip: "Academic Projects",
      essential: true
    },
// Certifications removed from mentor sidebar

    { 
      icon: Settings, 
      path: "/dashboard/settings", 
      tooltip: "Settings" 
    },
  ];

  const currentNavItems = user?.role === 'MENTOR' ? mentorItems : navItems;

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const essentialItems = currentNavItems.filter(item => item.essential);
  const otherItems = currentNavItems.filter(item => !item.essential);

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar collapsible="icon" variant="floating">
          <SidebarHeader>
            <div className="flex flex-col gap-4 p-2">
              {/* Brand Logo */}
              <div className="flex items-center gap-2 px-2 py-1">
                <img src="/header_logo.png" alt="Logo" className="size-8 object-contain" />
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden animate-in fade-in duration-500">
                  <span className="truncate font-bold text-foreground">Novice Lync</span>
                  <span className="truncate text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-70">Academic Hub</span>
                </div>
              </div>
              
              {/* User Profile Section */}
              <div className="flex items-center gap-3 w-full px-2 py-2.5 rounded-xl bg-primary/5 border border-primary/10 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:border-none transition-all duration-300">
                 <Avatar className="h-9 w-9 border border-primary/20 shadow-md shadow-primary/10 shrink-0 transition-transform hover:scale-105 active:scale-95 cursor-pointer">
                    <AvatarImage src={user?.githubUsername ? `https://github.com/${user.githubUsername}.png` : undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                      {user?.fullName?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'U'}
                    </AvatarFallback>
                 </Avatar>
                 <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden animate-in slide-in-from-left-2 duration-300">
                    <span className="text-sm font-bold truncate leading-none mb-1 text-foreground">
                      {user?.fullName || "User Name"}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate uppercase tracking-widest font-bold opacity-80">
                      {isAdmin ? user?.role : (user?.primaryRole || "Member")}
                    </span>
                 </div>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent>
            <SidebarMenu>
              {currentNavItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton 
                    tooltip={item.tooltip}
                    isActive={isActive(item.path)}
                    onClick={() => {
                      navigate(item.path);
                    }}
                    className="relative"
                  >
                    <item.icon />
                    <span>{item.tooltip}</span>
                    {item.path === "/dashboard/notifications" && unreadCount > 0 && (
                      <span className="absolute right-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground animate-in zoom-in duration-300">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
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
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 -md border-t border-border px-0 pb-safe">
        <div className="flex items-center justify-between h-16 max-w-lg mx-auto">
          {essentialItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-all relative ${
                  active ? "text-primary scale-105" : "text-muted-foreground/80 hover:text-foreground"
                }`}
              >
                <div className="relative">
                  <item.icon size={18} strokeWidth={active ? 2.5 : 2} />
                  {item.path === "/dashboard/notifications" && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground border-2 border-background">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </div>
                <span className={`text-[9px] font-bold tracking-tight ${active ? "opacity-100" : "opacity-70"}`}>
                  {item.tooltip}
                </span>
                {active && (
                  <div className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
          
          <Sheet>
            <SheetTrigger asChild>
              <button className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 text-muted-foreground/80 hover:text-foreground transition-all">
                <Menu size={18} />
                <span className="text-[9px] font-bold tracking-tight opacity-70">More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl border-t-2 border-primary/20 pb-10">
              <SheetHeader className="pb-4">
                <SheetTitle className="text-left text-lg font-bold flex items-center gap-2">
                  <img src="/header_logo.png" alt="Logo" className="size-8 object-contain" />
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
                    className="flex flex-col items-center justify-center p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors gap-2"
                  >
                    <div className={`p-2 rounded-xl ${isActive(item.path) ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}>
                      <item.icon size={20} />
                    </div>
                    <span className="text-[10px] font-semibold">{item.tooltip}</span>
                  </button>
                ))}
                <button
                  onClick={handleLogout}
                  className="flex flex-col items-center justify-center p-4 rounded-xl bg-destructive/5 hover:bg-destructive/10 text-destructive transition-colors gap-2"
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
