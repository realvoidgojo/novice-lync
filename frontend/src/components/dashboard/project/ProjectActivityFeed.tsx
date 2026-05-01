
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GitCommit, 
  CheckCircle2, 
  Clock, 
  User, 
  PlusCircle, 
  TrendingUp,
  ExternalLink,
  Github
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

interface ActivityItem {
  id: string;
  type: 'activity' | 'task' | 'commit';
  title: string;
  subtitle: string;
  user: string;
  date: string;
  metadata?: any;
}

interface ProjectActivityFeedProps {
  activities: any[];
  tasks: any[];
  commits: any[] | { commits: any[], total: number } | null | undefined;
  repoUrl?: string;
}

const ProjectActivityFeed = ({ activities, tasks, commits, repoUrl }: ProjectActivityFeedProps) => {
  // Merge and sort all activities
  const mergedFeed: ActivityItem[] = [
    ...activities.map(a => ({
      id: `a-${a.id || Math.random()}`,
      type: 'activity' as const,
      title: a.action,
      subtitle: `By ${a.user}`,
      user: a.user,
      date: a.date
    })),
    ...tasks.map(t => ({
      id: `t-${t.id}`,
      type: 'task' as const,
      title: `Task: ${t.name}`,
      subtitle: `Status: ${t.status} | Assigned to ${t.assignee}`,
      user: t.assignee,
      date: t.lastUpdated || t.createdAt || new Date().toISOString()
    })),
    ...((Array.isArray(commits) ? commits : (commits as any)?.commits || []).slice(0, 10).map((c: any) => ({
      id: `c-${c.sha}`,
      type: 'commit' as const,
      title: c.message?.split('\n')[0] || "No message",
      subtitle: `Commit by ${c.author?.name || 'Unknown'}`,
      user: c.author?.name || 'Unknown',
      date: c.date,
      metadata: { url: c.url }
    })))
  ].sort((a, b) => {
    const timeA = new Date(a.date).getTime() || 0;
    const timeB = new Date(b.date).getTime() || 0;
    return timeB - timeA;
  });

  const getIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'commit': return <GitCommit className="h-4 w-4 text-blue-500" />;
      case 'task': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'activity': return <Clock className="h-4 w-4 text-amber-500" />;
    }
  };

  const getTypeBadge = (type: ActivityItem['type']) => {
    switch (type) {
      case 'commit': return <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border-blue-500/20 text-[10px]">Commit</Badge>;
      case 'task': return <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20 text-[10px]">Task</Badge>;
      case 'activity': return <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px]">Update</Badge>;
    }
  };

  if (mergedFeed.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-xl bg-muted/20">
        <TrendingUp className="h-10 w-10 text-muted-foreground/30 mb-4" />
        <h3 className="font-semibold text-muted-foreground">No recent activity</h3>
        <p className="text-sm text-muted-foreground/60 max-w-[200px]">Start working on tasks or push code to see updates here.</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-6 top-2 bottom-2 w-0.5 bg-muted hidden sm:block" />
      
      <div className="max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
        <div className="space-y-4 pb-4">
          {mergedFeed.slice(0, 20).map((item) => (
            <div key={item.id} className="relative flex flex-col sm:flex-row gap-3 sm:gap-6 group">
              <div className="absolute left-6 top-5 w-4 h-4 rounded-full bg-background border-2 border-muted z-10 hidden sm:block group-hover:border-primary transition-colors" />
              
              <div className="hidden sm:flex items-center justify-center w-12 h-12 rounded-full bg-muted/50 z-10 shrink-0">
                {getIcon(item.type)}
              </div>

              <Card className="flex-1 shadow-none border-muted/50 bg-card/50 hover:bg-card hover:border-muted transition-all duration-200">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {getTypeBadge(item.type)}
                        <span className="text-xs text-muted-foreground font-medium">
                          {(() => {
                            try {
                              return format(new Date(item.date), 'MMM d, yyyy, h:mm a');
                            } catch (e) {
                              return 'Some time ago';
                            }
                          })()}
                        </span>
                      </div>
                      <h4 className="font-semibold text-sm leading-tight text-foreground group-hover:text-primary transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>

                    {item.type === 'commit' && item.metadata?.url && (
                      <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5 shrink-0" asChild>
                        <a href={item.metadata.url} target="_blank" rel="noreferrer">
                          <Github className="h-3.5 w-3.5" />
                          View Commit
                        </a>
                      </Button>
                    )}
                    
                    {item.type === 'task' && (
                      <div className="sm:hidden mt-2 p-2 bg-muted/30 rounded text-[10px] text-muted-foreground italic">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>

      {mergedFeed.length > 20 && (
        <div className="flex justify-center pt-4 border-t border-muted/30 mt-2">
          <Button variant="ghost" size="sm" className="text-xs h-8 text-muted-foreground">
            View full history in specific tabs
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProjectActivityFeed;
