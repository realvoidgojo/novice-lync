import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, X, Edit, Pin, MessageSquare, ThumbsUp, Calendar, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type Notice = {
  id: string;
  content: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  timestamp: Date;
  isPinned: boolean;
  comments: number;
  likes: number;
  tag?: {
    text: string;
    type: "info" | "warning" | "event" | "deadline";
  };
};

interface ProjectNoticeboardProps {
  projectId: string;
}

const ProjectNoticeboard = ({ projectId }: ProjectNoticeboardProps) => {
  const { user } = useAuth();
  const [isAddingNotice, setIsAddingNotice] = useState(false);
  const [newNotice, setNewNotice] = useState("");
  
  const [notices, setNotices] = useState<Notice[]>([
    {
      id: "notice-1",
      content: "Team meeting tomorrow at 10:00 AM to discuss project milestones. Please be prepared with your progress updates.",
      author: { id: "user-demo-1", name: "David Chen", avatar: "/placeholder.svg" },
      timestamp: new Date(2023, 3, 4),
      isPinned: true,
      comments: 2,
      likes: 5,
      tag: { text: "Meeting", type: "event" }
    },
    {
      id: "notice-2",
      content: "The final deliverable deadline has been extended to next Friday. Take advantage of the extra time for thorough testing.",
      author: { id: "user-2", name: "Jordan Lee", avatar: "/placeholder.svg" },
      timestamp: new Date(2023, 3, 3),
      isPinned: true,
      comments: 1,
      likes: 7,
      tag: { text: "Deadline", type: "deadline" }
    },
    {
      id: "notice-3",
      content: "Remember to document all your code changes with detailed comments. This will help with the knowledge transfer at the end of the project.",
      author: { id: "user-3", name: "Taylor Smith", avatar: "/placeholder.svg" },
      timestamp: new Date(2023, 3, 2),
      isPinned: false,
      comments: 0,
      likes: 3,
      tag: { text: "Reminder", type: "info" }
    },
    {
      id: "notice-4",
      content: "The API server will be down for maintenance tonight from 11 PM to 2 AM. Plan your development work accordingly.",
      author: { id: "user-demo-1", name: "David Chen", avatar: "/placeholder.svg" },
      timestamp: new Date(2023, 3, 1),
      isPinned: false,
      comments: 4,
      likes: 2,
      tag: { text: "Warning", type: "warning" }
    }
  ]);
  
  const handleAddNotice = () => {
    if (!newNotice.trim() || !user) return;
    
    const notice: Notice = {
      id: `notice-${Date.now()}`,
      content: newNotice,
      author: {
        id: user.id,
        name: user.name || user.fullName || "Me",
        avatar: user.avatar || "/placeholder.svg"
      },
      timestamp: new Date(),
      isPinned: false,
      comments: 0,
      likes: 0,
      tag: { text: "Info", type: "info" }
    };
    
    setNotices([notice, ...notices]);
    setNewNotice("");
    setIsAddingNotice(false);
    toast.success("Notice added to the board");
  };
  
  const togglePinNotice = (id: string) => {
    setNotices(notices.map(notice => 
      notice.id === id 
        ? { ...notice, isPinned: !notice.isPinned } 
        : notice
    ));
    
    const notice = notices.find(n => n.id === id);
    if (notice) {
      toast.success(`Notice ${notice.isPinned ? 'unpinned' : 'pinned'} successfully`);
    }
  };
  
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };
  
  const getTagColor = (type: string) => {
    switch (type) {
      case 'info': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'warning': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      case 'event': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'deadline': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };
  
  const getTagIcon = (type: string) => {
    switch (type) {
      case 'info': return <AlertCircle size={14} />;
      case 'warning': return <AlertCircle size={14} />;
      case 'event': return <Calendar size={14} />;
      case 'deadline': return <Calendar size={14} />;
      default: return <AlertCircle size={14} />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Project Noticeboard</h3>
        
        {!isAddingNotice ? (
          <Button 
            onClick={() => setIsAddingNotice(true)} 
            className="bg-gradient-to-r from-primary to-secondary text-white hover:from-primary/90 hover:to-secondary/90"
          >
            <PlusCircle size={16} className="mr-1" /> Add Notice
          </Button>
        ) : (
          <Button 
            variant="ghost" 
            onClick={() => setIsAddingNotice(false)}
          >
            <X size={16} className="mr-1" /> Cancel
          </Button>
        )}
      </div>
      
      {/* Add new notice card */}
      {isAddingNotice && (
        <Card className="bg-card/40 -md border-dashed border-2 border-primary/30 shadow-sm border border-border/40 animate-fade-in">
          <CardContent className="p-4 space-y-4">
            <div className="flex gap-3 items-start">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.avatar || "/placeholder.svg"} alt={user?.name || "User"} />
                <AvatarFallback>{(user?.name || "U").substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm font-medium">{user?.name || user?.fullName || "Me"}</p>
                <p className="text-xs text-muted-foreground">Posting as {user?.role || "Team Member"}</p>
              </div>
            </div>
            
            <Textarea 
              autoResize
              placeholder="What's important for the team to know?" 
              className="min-h-[100px] max-h-[400px] bg-background/50 overflow-y-auto"
              value={newNotice}
              onChange={(e) => setNewNotice(e.target.value)}
            />
            
            <div className="flex justify-between">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="text-xs h-8">
                  <Calendar size={14} className="mr-1" /> Add Deadline
                </Button>
                <Button variant="outline" size="sm" className="text-xs h-8">
                  <Pin size={14} className="mr-1" /> Pin Notice
                </Button>
              </div>
              <Button onClick={handleAddNotice} className="px-4">
                Post Notice
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Notices list */}
      <div className="space-y-4">
        {/* Pinned notices */}
        {notices.filter(notice => notice.isPinned).length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <Pin size={14} /> Pinned Notices
            </h4>
            {notices
              .filter(notice => notice.isPinned)
              .map(notice => (
                <Card key={notice.id} className="bg-primary/5 border-primary/20 hover:shadow-md transition-shadow duration-200">
                  <CardContent className="p-4 relative">
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 rounded-full"
                        onClick={() => togglePinNotice(notice.id)}
                      >
                        <Pin size={14} className="text-primary" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full">
                        <Edit size={14} />
                      </Button>
                    </div>
                    
                    <div className="flex gap-3 items-start">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={notice.author.avatar} alt={notice.author.name} />
                        <AvatarFallback>{notice.author.name.split(" ").map(n => n[0]).join("")}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 pr-16">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{notice.author.name}</p>
                          <p className="text-xs text-muted-foreground">• {formatDate(notice.timestamp)}</p>
                        </div>
                        
                        {notice.tag && (
                          <div className={`inline-flex items-center rounded-full text-xs px-2 py-0.5 my-1 ${getTagColor(notice.tag.type)}`}>
                            {getTagIcon(notice.tag.type)}
                            <span className="ml-1">{notice.tag.text}</span>
                          </div>
                        )}
                        
                        <p className="mt-1 text-sm">{notice.content}</p>
                        
                        <div className="flex gap-3 mt-3">
                          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                            <ThumbsUp size={14} /> {notice.likes}
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                            <MessageSquare size={14} /> {notice.comments}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
        
        {/* Regular notices */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Recent Notices</h4>
          {notices
            .filter(notice => !notice.isPinned)
            .map(notice => (
              <Card key={notice.id} className="border hover:shadow-md transition-shadow duration-200">
                <CardContent className="p-4 relative">
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 rounded-full"
                      onClick={() => togglePinNotice(notice.id)}
                    >
                      <Pin size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full">
                      <Edit size={14} />
                    </Button>
                  </div>
                  
                  <div className="flex gap-3 items-start">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={notice.author.avatar} alt={notice.author.name} />
                      <AvatarFallback>{notice.author.name.split(" ").map(n => n[0]).join("")}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 pr-16">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{notice.author.name}</p>
                        <p className="text-xs text-muted-foreground">• {formatDate(notice.timestamp)}</p>
                      </div>
                      
                      {notice.tag && (
                        <div className={`inline-flex items-center rounded-full text-xs px-2 py-0.5 my-1 ${getTagColor(notice.tag.type)}`}>
                          {getTagIcon(notice.tag.type)}
                          <span className="ml-1">{notice.tag.text}</span>
                        </div>
                      )}
                      
                      <p className="mt-1 text-sm">{notice.content}</p>
                      
                      <div className="flex gap-3 mt-3">
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                          <ThumbsUp size={14} /> {notice.likes}
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                          <MessageSquare size={14} /> {notice.comments}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      </div>
    </div>
  );
};

export default ProjectNoticeboard;
