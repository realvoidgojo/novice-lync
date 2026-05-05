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
  isLead?: boolean;
}

const ProjectWeeklyLogs = ({ projectId, isLead }: ProjectWeeklyLogsProps) => {
  const queryClient = useQueryClient();
  const [generatingWeek, setGeneratingWeek] = useState<string | null>(null);

  const { data: logsData, isLoading } = useQuery({
    queryKey: ['project', projectId, 'weekly-logs'],
    queryFn: async () => await api.get(`/dashboard/projects/${projectId}/weekly-logs`),
    refetchInterval: 30000,
  });

  const logs = logsData?.logs || [];
  
  // Show all logs for Team Leads, filter only reviewed logs for regular members
  const displayLogs = isLead ? logs : logs.filter((log: any) => log.notes && log.notes.trim() !== "");

  const generateSummaryMutation = useMutation({
    mutationFn: async (weekStart: string) => {
      setGeneratingWeek(weekStart);
      return await api.post(`/dashboard/projects/${projectId}/weekly-logs/generate`, { weekStart });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId, 'weekly-logs'] });
    },
    onSettled: () => {
      setGeneratingWeek(null);
    }
  });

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
      <Card className="border-dashed bg-card/20 backdrop-blur-sm">
        <CardContent className="flex flex-col items-center justify-center p-16 text-center">
          <div className="p-4 rounded-full bg-primary/5 mb-6 ring-1 ring-primary/10">
            <CalendarClock size={40} className="text-primary/40" />
          </div>
          <h3 className="text-xl font-bold tracking-tight text-white">No Reviewed Logs Yet</h3>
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
        <h2 className="text-3xl font-black tracking-tighter uppercase italic text-white">Mentor Reviews</h2>
        <p className="text-muted-foreground text-sm font-medium uppercase tracking-widest opacity-70">Official Technical Velocity & Academic Guidance</p>
      </div>

      <div className="grid gap-8">
        {displayLogs.map((log: any) => {
          const totalCommits = Object.values(log.commits || {}).reduce((a: any, b: any) => a + b, 0) as number;
          
          return (
            <Card key={log.id} className="group overflow-hidden border-white/5 bg-[#0a0a0b]/60 backdrop-blur-xl shadow-2xl transition-all duration-500 hover:border-primary/20 hover:shadow-primary/5">
              {/* Premium Gradient Accent */}
              <div className="relative h-1.5 w-full bg-gradient-to-r from-primary/40 via-primary to-cyan-500/40" />
              
              <CardHeader className="pb-6 pt-8 px-8 relative">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-5">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary ring-1 ring-primary/20 group-hover:scale-110 transition-transform duration-500 shadow-lg shadow-primary/10">
                      <CalendarClock size={32} />
                    </div>
                    <div>
                      <h3 className="text-3xl font-black tracking-tighter text-white">
                        {format(new Date(log.weekStart), 'MMMM dd')}
                        <span className="text-primary/60 ml-3 font-medium tracking-normal">— {format(new Date(log.weekStart), 'yyyy')}</span>
                      </h3>
                      <div className="flex items-center gap-3 mt-1.5">
                        <Badge variant={log.summary ? "outline" : "secondary"} className={cn("text-[10px] uppercase tracking-[0.2em] font-black px-3 py-0.5", log.summary ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-white/10")}>
                          {log.summary ? "Verified Log" : "Pending Generation"}
                        </Badge>
                        <div className="h-1 w-1 rounded-full bg-white/20" />
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1.5">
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
                      <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-primary/70 flex items-center gap-3">
                        <Activity size={16} />
                        Technical Velocity
                      </h4>
                      <div className="bg-white/[0.03] rounded-[2rem] p-8 border border-white/5 ring-1 ring-white/[0.02] shadow-inner max-h-[400px] overflow-y-auto custom-scrollbar">
                        {log.summary ? (
                          <div className="text-[15px] text-white/80 leading-[1.8] space-y-4 font-medium">
                            {log.summary.split('\n').map((line: string, i: number) => {
                              const isBullet = line.trim().startsWith('*') || line.trim().startsWith('-');
                              return (
                                <p key={i} className={cn(
                                  "relative transition-all duration-300",
                                  isBullet ? "pl-7" : ""
                                )}>
                                  {isBullet && (
                                    <span className="absolute left-0 top-[0.6em] h-2 w-2 rounded-full bg-gradient-to-br from-primary to-cyan-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]" />
                                  )}
                                  {line.trim().replace(/^[* -]\s*/, '')}
                                </p>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
                            <FileText size={32} className="text-muted-foreground opacity-50 mb-2" />
                            <p className="text-white/60 text-sm font-medium">AI Summary pending generation.</p>
                            {isLead && (
                              <Button 
                                onClick={() => generateSummaryMutation.mutate(log.weekStart)}
                                disabled={generatingWeek === log.weekStart}
                                className="bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20 transition-all font-bold tracking-tight px-6"
                              >
                                {generatingWeek === log.weekStart ? (
                                  <><Activity className="mr-2 h-4 w-4 animate-spin" /> Generating AI Summary...</>
                                ) : (
                                  <><Activity className="mr-2 h-4 w-4" /> Generate AI Summary</>
                                )}
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="pt-8 border-t border-white/5">
                      <h4 className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground/50 mb-5">Contributor Metrics</h4>
                      <div className="flex flex-wrap gap-3">
                        {Object.entries(log.commits || {}).map(([author, count]: [string, any]) => (
                          <div key={author} className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-2xl border border-white/5 hover:bg-primary/5 transition-all duration-300 group/author cursor-default">
                            <div className="h-7 w-7 rounded-xl bg-primary/10 flex items-center justify-center text-[11px] font-black text-primary ring-1 ring-primary/20">
                              {author[0].toUpperCase()}
                            </div>
                            <span className="text-xs font-bold text-white/50 group-hover/author:text-white/90 transition-colors">{author}</span>
                            <div className="h-1 w-1 rounded-full bg-white/10" />
                            <span className="text-xs font-black text-primary">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mentor Guidance Section */}
                  <div className="lg:col-span-5">
                    <div className="h-full bg-gradient-to-br from-primary/15 to-cyan-500/5 rounded-[2.5rem] p-10 border border-primary/20 relative overflow-hidden flex flex-col justify-center shadow-inner">
                      {/* Decorative elements */}
                      <div className="absolute -right-6 -top-6 p-10 opacity-5 group-hover:rotate-12 group-hover:scale-110 transition-all duration-1000">
                        <MessageSquare size={160} className="text-primary" />
                      </div>
                      
                      <div className="relative z-10 space-y-8">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-2xl bg-primary/20 flex items-center justify-center text-primary shadow-[inset_0_0_20px_rgba(139,92,246,0.2)] ring-1 ring-primary/30">
                            <MessageSquare size={24} />
                          </div>
                          <div>
                            <h4 className="text-sm font-black uppercase tracking-[0.2em] text-primary">Mentor Review</h4>
                            <p className="text-[10px] font-bold text-primary/40 uppercase tracking-tighter">Academic Direction</p>
                          </div>
                        </div>
                        
                        <div className="relative">
                          <span className="absolute -left-4 -top-2 text-4xl text-primary/20 font-serif">"</span>
                          <blockquote className="text-xl md:text-2xl font-bold text-white leading-[1.4] tracking-tight pl-2">
                            {log.notes}
                          </blockquote>
                          <span className="absolute -right-2 bottom-0 text-4xl text-primary/20 font-serif">"</span>
                        </div>
                        
                        <div className="flex items-center gap-2.5 text-[10px] font-black text-primary/50 uppercase tracking-[0.2em] pt-4">
                          <Clock size={14} className="animate-pulse" />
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
