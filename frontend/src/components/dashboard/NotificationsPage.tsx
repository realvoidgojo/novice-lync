
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Bell, 
  MessageSquare, 
  UserPlus, 
  CheckCircle2, 
  Clock, 
  Trash2,
  ExternalLink,
  Briefcase,
  Trophy,
  Info,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'ASSIGNMENT' | 'MESSAGE' | 'REQUEST' | 'SYSTEM' | 'ACHIEVEMENT';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

const NotificationsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch notifications");
      return response.json() as Promise<{ notifications: Notification[], unreadCount: number }>;
    },
    refetchInterval: 30000,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications/${id}/read`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to mark as read");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications/read-all`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to mark all as read");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All notifications marked as read");
    },
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to clear notifications");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All notifications cleared");
    },
  });
  
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete notification");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const getIcon = (type: string, isRead: boolean) => {
    const iconClass = `h-4 w-4 ${!isRead ? "text-blue-500" : "text-muted-foreground"}`;
    switch (type) {
      case 'MESSAGE': return <MessageSquare className={iconClass} />;
      case 'REQUEST': return <UserPlus className={iconClass} />;
      case 'ASSIGNMENT': return <Briefcase className={iconClass} />;
      case 'ACHIEVEMENT': return <Trophy className={iconClass} />;
      default: return <Info className={iconClass} />;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === "unread") return !n.isRead;
    return true;
  });

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      markReadMutation.mutate(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const NotificationItem = ({ notification }: { notification: Notification }) => {
    const x = useMotionValue(0);
    const background = useTransform(x, [0, -100], ["rgba(0,0,0,0)", "rgba(239, 68, 68, 1)"]);

    return (
      <div className="relative overflow-hidden bg-background border-b border-border/60 hover:bg-muted/30 transition-colors group">
        {/* Swipe Delete Background */}
        <motion.div 
          style={{ background }}
          className="absolute inset-0 flex items-center justify-end px-6 text-white"
        >
          <div className="flex flex-col items-center gap-1">
            <Trash2 className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-tight">Delete</span>
          </div>
        </motion.div>

        <motion.div
          drag="x"
          dragConstraints={{ left: -100, right: 0 }}
          style={{ x }}
          onDragEnd={(_, info) => {
            if (info.offset.x < -70) {
              deleteMutation.mutate(notification.id);
            }
          }}
          onClick={() => handleNotificationClick(notification)}
          className="relative z-10 bg-background flex items-start gap-3 p-3 sm:p-4 cursor-pointer"
        >
          {/* GitHub style Unread indicator */}
          <div className="flex-shrink-0 mt-1.5 w-4 h-4 flex items-center justify-center">
            {!notification.isRead ? (
              <div className="w-2.5 h-2.5 bg-blue-500 rounded-full" />
            ) : (
              <div className="w-2.5 h-2.5 bg-transparent" />
            )}
          </div>

          {/* Type Icon */}
          <div className="flex-shrink-0 mt-1">
            {getIcon(notification.type, notification.isRead)}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className={`text-sm sm:text-base font-semibold leading-tight ${!notification.isRead ? "text-foreground" : "text-muted-foreground"}`}>
                {notification.title}
              </span>
              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-1 mt-0.5">
                {notification.message}
              </p>
            </div>
            
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[11px] text-muted-foreground/60 font-medium whitespace-nowrap">
                {format(new Date(notification.createdAt), 'MMM d')}
              </span>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  deleteMutation.mutate(notification.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-destructive/10 hover:text-destructive rounded-md transition-all sm:flex hidden"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Bell className="h-6 w-6 text-muted-foreground" />
            Notifications
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs font-medium hover:bg-blue-500/10 hover:text-blue-500 h-8 rounded-md"
              onClick={() => markAllReadMutation.mutate()}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Mark all as read
            </Button>
          )}
          {notifications.length > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs font-medium text-destructive hover:bg-destructive/10 h-8 rounded-md"
              onClick={() => {
                if (window.confirm("Clear all notifications?")) clearAllMutation.mutate();
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Clear all
            </Button>
          )}
        </div>
      </div>

      <div className="border border-border rounded-lg overflow-hidden bg-background shadow-sm">
        <div className="bg-muted/30 border-b border-border p-1 flex items-center justify-between">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-auto">
            <TabsList className="bg-transparent h-9 p-0">
              <TabsTrigger 
                value="all" 
                className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md px-4 text-xs font-medium h-7"
              >
                All
              </TabsTrigger>
              <TabsTrigger 
                value="unread" 
                className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md px-4 text-xs font-medium h-7 flex gap-1.5"
              >
                Unread
                {unreadCount > 0 && (
                  <span className="bg-blue-500 text-white text-[10px] font-bold px-1.5 rounded-full min-w-[16px] h-4 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex flex-col min-h-[300px]">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-10 w-10 rounded-md" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4 bg-muted/10">
              <Bell className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <h3 className="text-base font-semibold text-foreground">
                {activeTab === "unread" ? "No unread notifications" : "No notifications found"}
              </h3>
              <p className="text-muted-foreground text-sm mt-1 max-w-[250px]">
                {activeTab === "unread" ? "You're all caught up!" : "We'll let you know when something important happens."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/40">
              <AnimatePresence initial={false}>
                {filteredNotifications.map((notification) => (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, x: -100 }}
                    transition={{ duration: 0.2 }}
                  >
                    <NotificationItem notification={notification} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
      
      <p className="text-[11px] text-muted-foreground text-center flex items-center justify-center gap-1 px-4">
        <Info className="h-3 w-3" />
        Tip: You can swipe left on a notification to quickly delete it.
      </p>
    </div>
  );
};

export default NotificationsPage;
