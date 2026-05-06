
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
  Info
} from "lucide-react";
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
    refetchInterval: 30000, // Refetch every 30 seconds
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

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const getIcon = (type: string) => {
    switch (type) {
      case 'MESSAGE': return <MessageSquare className="h-5 w-5 text-blue-500" />;
      case 'REQUEST': return <UserPlus className="h-5 w-5 text-purple-500" />;
      case 'ASSIGNMENT': return <Briefcase className="h-5 w-5 text-orange-500" />;
      case 'ACHIEVEMENT': return <Trophy className="h-5 w-5 text-yellow-500" />;
      default: return <Info className="h-5 w-5 text-gray-500" />;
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

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            Notifications
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Stay updated with your latest activities and requests
          </p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Button 
              variant="outline" 
              size="sm" 
              className="rounded-full bg-primary/5 border-primary/20 hover:bg-primary/10 transition-all"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Mark all as read
            </Button>
          )}
          {notifications.length > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="rounded-full text-destructive hover:text-destructive hover:bg-destructive/10 transition-all"
              onClick={() => {
                if (window.confirm("Are you sure you want to clear all notifications?")) {
                  clearAllMutation.mutate();
                }
              }}
              disabled={clearAllMutation.isPending}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Clear all
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="all" className="w-full" onValueChange={setActiveTab}>
        <div className="flex items-center justify-between mb-6">
          <TabsList className="bg-muted/50 backdrop-blur-sm p-1">
            <TabsTrigger value="all" className="rounded-md">All</TabsTrigger>
            <TabsTrigger value="unread" className="rounded-md flex gap-2">
              Unread
              {unreadCount > 0 && (
                <Badge variant="secondary" className="h-5 min-w-[20px] px-1 justify-center rounded-full bg-primary text-primary-foreground">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="mt-0">
          <Card className="border-none bg-card/50 backdrop-blur-xl shadow-2xl shadow-primary/5 overflow-hidden">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex gap-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-3 w-3/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center px-4">
                  <div className="h-20 w-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                    <Bell className="h-10 w-10 text-muted-foreground opacity-50" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground/80">No notifications found</h3>
                  <p className="text-muted-foreground mt-1 max-w-[250px]">
                    We'll let you know when something important happens.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {filteredNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={`group flex items-start gap-4 p-6 transition-all hover:bg-primary/5 cursor-pointer relative overflow-hidden ${
                        !notification.isRead ? "bg-primary/5" : ""
                      }`}
                    >
                      {!notification.isRead && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                      )}
                      
                      <div className={`p-3 rounded-2xl shrink-0 transition-transform group-hover:scale-110 ${
                        !notification.isRead ? "bg-primary/20" : "bg-muted"
                      }`}>
                        {getIcon(notification.type)}
                      </div>

                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className={`text-base font-bold truncate ${
                            !notification.isRead ? "text-foreground" : "text-foreground/70"
                          }`}>
                            {notification.title}
                          </h4>
                          <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60 whitespace-nowrap">
                            {format(new Date(notification.createdAt), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        <p className={`text-sm leading-relaxed line-clamp-2 ${
                          !notification.isRead ? "text-foreground/80" : "text-muted-foreground"
                        }`}>
                          {notification.message}
                        </p>
                        {notification.link && (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-primary mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            View Details
                            <ExternalLink className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="unread" className="mt-0">
          {/* Content is filtered in the same list but using filteredNotifications */}
          <Card className="border-none bg-card/50 backdrop-blur-xl shadow-2xl shadow-primary/5 overflow-hidden">
            <CardContent className="p-0">
              {filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center px-4">
                  <div className="h-20 w-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                    <CheckCircle2 className="h-10 w-10 text-muted-foreground opacity-50" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground/80">You're all caught up!</h3>
                  <p className="text-muted-foreground mt-1 max-w-[250px]">
                    No unread notifications at the moment.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {filteredNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className="group flex items-start gap-4 p-6 transition-all hover:bg-primary/5 cursor-pointer relative overflow-hidden bg-primary/5"
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                      
                      <div className="p-3 rounded-2xl shrink-0 transition-transform group-hover:scale-110 bg-primary/20">
                        {getIcon(notification.type)}
                      </div>

                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-bold truncate text-foreground">
                            {notification.title}
                          </h4>
                          <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60 whitespace-nowrap">
                            {format(new Date(notification.createdAt), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed line-clamp-2 text-foreground/80">
                          {notification.message}
                        </p>
                        {notification.link && (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-primary mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            View Details
                            <ExternalLink className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default NotificationsPage;
