import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, GitCommit, CalendarClock, MessageSquare, Star, Clock, FileText } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ProjectWeeklyLogsProps {
  projectId: string;
}

const ProjectWeeklyLogs = ({ projectId }: ProjectWeeklyLogsProps) => {
  const queryClient = useQueryClient();
  const [generatingWeek, setGeneratingWeek] = useState<string | null>(null);

  const { data: logsData, isLoading } = useQuery({
    queryKey: ['project', projectId, 'weekly-logs'],
    queryFn: async () => await api.get(`/dashboard/projects/${projectId}/weekly-logs`),
    refetchInterval: 30000,
  });

  const logs = logsData?.logs || [];
  
  // Only show reviewed logs (those with mentor notes) for students
  const displayLogs = logs.filter((log: any) => log.notes && log.notes.trim() !== "");
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-t-2 border-b-2 border-primary animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-6 w-6 rounded-full bg-primary/20 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (displayLogs.length === 0) {
    return (
      <Card className="border-dashed bg-card/20 -sm">
        <CardContent className="flex flex-col items-center justify-center p-16 text-center">
          <div className="p-4 rounded-full bg-primary/5 mb-6 ring-1 ring-primary/10">
            <CalendarClock size={40} className="text-primary/40" />
          </div>
          <h3 className="text-xl font-bold tracking-tight text-foreground">No Reviewed Logs Yet</h3>
          <p className="text-muted-foreground mt-3 max-w-sm leading-relaxed">
            Once your mentor reviews your weekly activity and adds guidance, your finalized reports will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col gap-2 border-l-4 border-primary pl-6 py-2">
        <h2 className="text-2xl font-semibold text-foreground">Weekly Reviews</h2>
        <p className="text-muted-foreground text-sm">Review team logs and mentor feedback</p>
      </div>

      <div className="grid gap-8">
        {displayLogs.map((log: any) => {
          const totalCommits = Object.values(log.commits || {}).reduce((a: any, b: any) => a + b, 0) as number;
          
          return (
            <Card key={log.id} className="group overflow-hidden bg-card border-border/50 shadow-sm transition-all duration-500 hover:border-primary/20">
              {/* Premium Gradient Accent */}
              <div className="relative h-1.5 w-full bg-gradient-to-r from-primary/40 via-primary to-cyan-500/40" />
              
              <CardHeader className="pb-6 pt-8 px-8 relative">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-5">
                    <div className="h-16 w-16 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-500 border border-border/50">
                      <CalendarClock size={32} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-semibold text-foreground">
                        {format(new Date(log.weekStart), 'MMMM dd')}
                        <span className="text-primary/60 ml-3 font-medium">— {format(new Date(log.weekStart), 'yyyy')}</span>
                      </h3>
                      <div className="flex items-center gap-3 mt-1.5">
                        <Badge variant={log.summary ? "outline" : "secondary"} className={cn("text-xs font-medium px-3 py-0.5", log.summary ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border/50")}>
                          {log.summary ? "Reviewed" : "Needs Review"}
                        </Badge>
                        <div className="h-1 w-1 rounded-full bg-border/50" />
                        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                           <GitCommit size={14} className="text-primary/40" />
                           {totalCommits} Commits
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="px-8 pb-10 space-y-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                  {/* Summary Content */}
                  <div className="lg:col-span-7 space-y-8">
                    <div className="space-y-5">
                      <h4 className="text-sm font-semibold text-foreground flex items-center gap-3">
                        <Activity size={16} className="text-primary" />
                        Weekly Technical Overview
                      </h4>
                      <div className="bg-muted/30 rounded-2xl p-8 border border-border/50 max-h-[400px] overflow-y-auto custom-scrollbar">
                        <div className="text-[15px] text-foreground/80 leading-[1.8] space-y-4 font-medium">
                          {log.summary ? log.summary.split('\n').map((line: string, i: number) => {
                            const isBullet = line.trim().startsWith('*') || line.trim().startsWith('-');
                            return (
                              <p key={i} className={cn(
                                "relative transition-all duration-300",
                                isBullet ? "pl-7" : ""
                              )}>
                                {isBullet && (
                                  <span className="absolute left-0 top-[0.6em] h-1.5 w-1.5 rounded-full bg-primary" />
                                )}
                                {line.trim().replace(/^[* -]\s*/, '')}
                              </p>
                            );
                          }) : <span className="text-muted-foreground italic">No technical summary available.</span>}
                        </div>
                      </div>
                    </div>
                    
                    <div className="pt-8 border-t border-border/50">
                      <h4 className="text-sm font-medium text-muted-foreground mb-5">Contributor Metrics</h4>
                      <div className="flex flex-wrap gap-3">
                        {Object.entries(log.commits || {}).map(([author, count]: [string, any]) => (
                          <div key={author} className="flex items-center gap-3 bg-muted/50 px-4 py-2 rounded-xl border border-border/50 hover:bg-primary/5 transition-all duration-300 group/author cursor-default">
                            <div className="h-7 w-7 rounded-xl bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary ring-1 ring-primary/20">
                              {author[0].toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-muted-foreground group-hover/author:text-foreground transition-colors">{author}</span>
                            <div className="h-1 w-1 rounded-full bg-border/50" />
                            <span className="text-sm font-bold text-primary">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mentor Guidance Section */}
                  <div className="lg:col-span-5">
                    <div className="h-full bg-card rounded-[2.5rem] p-10 border border-border/50 relative overflow-hidden flex flex-col justify-center shadow-sm">
                      {/* Decorative elements */}
                      <div className="absolute -right-6 -top-6 p-10 opacity-[0.02] group-hover:rotate-12 group-hover:scale-110 transition-all duration-1000">
                        <MessageSquare size={160} className="text-foreground" />
                      </div>
                      
                      <div className="relative z-10 space-y-8">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center text-primary shadow-inner ring-1 ring-border/50">
                            <MessageSquare size={24} />
                          </div>
                          <div>
                            <h4 className="text-lg font-semibold text-foreground">Mentor Feedback</h4>
                            <p className="text-sm text-muted-foreground">Feedback from your mentor</p>
                          </div>
                        </div>
                        
                        <div className="relative">
                          <span className="absolute -left-4 -top-2 text-4xl text-primary/20 font-serif">"</span>
                          <blockquote className="text-base md:text-lg font-medium text-foreground/90 leading-relaxed pl-2 whitespace-pre-wrap">
                            {log.notes}
                          </blockquote>
                          <span className="absolute -right-2 bottom-0 text-4xl text-primary/20 font-serif">"</span>
                        </div>
                        
                        <div className="flex items-center gap-2.5 text-xs font-medium text-muted-foreground opacity-60 pt-4">
                          <Clock size={14} />
                          Reviewed {format(new Date(log.updatedAt || log.weekStart), 'MMM d, h:mm a')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ProjectWeeklyLogs;
