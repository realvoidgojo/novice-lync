import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { 
  Github, 
  ArrowLeft, 
  LayoutDashboard, 
  CalendarClock, 
  Users, 
  CheckCircle2, 
  Activity,
  Code2,
  GitCommit,
  TrendingUp,
  AlertCircle,
  Star,
  MessageSquare,
  Clock,
  Save,
  Trash2
} from "lucide-react";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import { format } from "date-fns";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useTeamOverview, useWeeklyLogs } from "@/hooks/useMentorData";
import { cn } from "@/lib/utils";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const TeamReview = () => {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: overview, isLoading: isOverviewLoading } = useTeamOverview(teamId);
  const { data: logsData, isLoading: isLogsLoading } = useWeeklyLogs(teamId);
  
  const weeklyLogs = logsData?.logs || [];
  const githubConnected = overview?.githubConnected && logsData?.githubConnected;

  const [activeTab, setActiveTab] = useState("overview");
  const [generatingWeek, setGeneratingWeek] = useState<string | null>(null);

  const isLoading = isOverviewLoading || isLogsLoading;

  const generateSummaryMutation = useMutation({
    mutationFn: async (weekStart: string) => {
      setGeneratingWeek(weekStart);
      return await api.post(`/mentor/team/${teamId}/weekly-logs/generate`, { weekStart });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mentor', 'team', teamId, 'weekly-logs'] });
      toast({ title: "Summary generated successfully" });
    },
    onError: (error: any) => {
      if (error.response?.status === 503) {
        toast({
          title: "Service Busy",
          description: "The AI service is currently experiencing high demand. Please try again later.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Generation Failed",
          description: error.response?.data?.error || "Failed to generate AI summary.",
          variant: "destructive"
        });
      }
    },
    onSettled: () => {
      setGeneratingWeek(null);
    }
  });

  const handleSaveNote = async (logId: string, notes: string) => {
    try {
      await api.patch(`/mentor/weekly-logs/${logId}/notes`, { notes });
      toast({ title: "Review saved successfully" });
      queryClient.invalidateQueries({ queryKey: ['mentor', 'team', teamId, 'weekly-logs'] });
      queryClient.invalidateQueries({ queryKey: ['mentor', 'analytics'] });
    } catch (error: any) {
      toast({
        title: "Error saving note",
        description: error.response?.data?.error || "Failed to update review",
        variant: "destructive"
      });
      throw error;
    }
  };

  const generateReviewMutation = useMutation({
    mutationFn: async (weekStart: string) => {
      return await api.post(`/mentor/team/${teamId}/weekly-logs/generate-review`, { weekStart });
    },
    onSuccess: (data, variables) => {
      toast({ title: "AI Review drafted!" });
      // The NoteInput will handle updating its own state via this mutation
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error.response?.data?.error || "Failed to generate AI review.",
        variant: "destructive"
      });
    }
  });

  const handleClearNote = async (logId: string) => {
    try {
      await api.patch(`/mentor/weekly-logs/${logId}/notes`, { notes: "" });
      toast({ title: "Review cleared" });
      queryClient.invalidateQueries({ queryKey: ['mentor', 'team', teamId, 'weekly-logs'] });
      queryClient.invalidateQueries({ queryKey: ['mentor', 'analytics'] });
    } catch (error: any) {
      toast({
        title: "Error clearing note",
        description: "Failed to clear the review",
        variant: "destructive"
      });
    }
  };

  if (isLoading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="relative">
        <div className="h-12 w-12 rounded-full border-t-2 border-b-2 border-primary animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-primary animate-pulse">LYNC</div>
      </div>
    </div>
  );

  if (!overview) return <div>Team project data not found.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-24 px-4 md:px-0">
      {/* Dynamic Navigation Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-card p-2 sm:p-3 rounded-xl border border-border/50 shadow-sm">
        <Button variant="ghost" className="hover:bg-primary/10 transition-colors justify-start sm:justify-center px-2 sm:px-4" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> <span className="text-sm">Back to Portal</span>
        </Button>
        <div className="flex items-center justify-between sm:justify-end gap-3 px-2 sm:px-0">
           <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black uppercase tracking-widest text-[9px] sm:text-[10px]">
             {overview.teamName || `Team ${teamId?.split('-')[0]}`}
           </Badge>
          {overview.insights?.commitsUrl && (
            <Button variant="secondary" size="sm" className="h-8 bg-primary/10 text-primary border-primary/10 hover:bg-primary/20 font-bold text-[11px]" asChild>
              <a href={overview.insights.commitsUrl} target="_blank" rel="noopener noreferrer">
                <Github className="mr-2 h-3 w-3 sm:h-4 sm:w-4" /> <span className="hidden sm:inline">Repository Insights</span><span className="sm:hidden">Insights</span>
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative group overflow-hidden rounded-[1.5rem] sm:rounded-[2.5rem] bg-card p-1 shadow-sm border border-border/50 transition-all duration-700 hover:border-primary/30">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-cyan-500/5 opacity-50" />
        <div className="relative flex flex-col md:flex-row justify-between items-center gap-6 sm:gap-8 p-6 sm:p-10 md:p-14 z-10">
          <div className="space-y-4 text-center md:text-left max-w-2xl">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-foreground leading-tight">
                {overview.projectTitle || overview.insights?.repoMetadata?.description || "Project Overview"}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                Project progress and team activity for <span className="text-foreground font-semibold">{overview.teamName || `Team ${teamId?.split('-')[0]}`}</span>
              </p>
            </div>
            
            {overview.repoUrl && (
              <div className="flex items-center justify-center md:justify-start gap-3 mt-4">
                <a 
                  href={overview.repoUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-muted/50 border border-border/50 text-xs font-bold text-muted-foreground hover:text-primary hover:border-primary/30 transition-all group/repo"
                >
                  <Github size={14} className="group-hover/repo:scale-110 transition-transform" />
                  <span>{overview.repoUrl.replace('https://github.com/', '')}</span>
                </a>
              </div>
            )}
          </div>
          <div className="flex flex-col items-center justify-center p-6 sm:p-8 rounded-full bg-muted/50 border border-border/50 ring-4 ring-primary/10 shadow-sm group-hover:scale-105 transition-transform duration-700 shrink-0">
             <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-primary mb-0.5 sm:mb-1">Health</span>
             <span className="text-2xl sm:text-4xl font-bold text-foreground leading-none">{overview.insights?.integrityScore || 0}%</span>
             <span className="text-[10px] sm:text-xs font-medium uppercase text-muted-foreground mt-0.5 sm:mt-1">Score</span>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
        <div className="flex justify-center md:justify-start">
          <TabsList className="bg-card/60 border border-border/50 p-1 h-auto rounded-xl">
            <TabsTrigger value="overview" className="flex items-center gap-2 py-2 px-6 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all font-medium">
              <LayoutDashboard className="h-4 w-4" /> Project Overview
            </TabsTrigger>
            <TabsTrigger value="weekly" className="flex items-center gap-2 py-2 px-6 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all font-medium">
              <CalendarClock className="h-4 w-4" /> Weekly Reviews
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: "Activity", val: overview.insights?.latestCommit || "No commits", sub: `${overview.insights?.totalCommits || 0} commits`, icon: GitCommit },
              { label: "Stack", val: Object.keys(overview.insights?.languages || {}).slice(0, 3).join(", ") || "None", sub: "Auto-detected", icon: Code2 },
              { label: "Members", val: overview.members?.map((m: any) => (m.name || m.username || 'User').split(' ')[0]).join(", ") || "None", sub: `${overview.members?.length || 0} contributors`, icon: Users },
            ].map((stat, i) => (
              <Card key={i} className="bg-card border-border/50 overflow-hidden relative group hover:border-primary/20 transition-colors">
                <CardHeader className="p-4 sm:p-6 pb-1 sm:pb-2">
                  <stat.icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary/40 group-hover:text-primary transition-colors" />
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6 pt-0">
                  <div className="text-[10px] sm:text-sm font-medium text-muted-foreground mb-0.5 sm:mb-1 uppercase tracking-tight">{stat.label}</div>
                  <div className="text-sm sm:text-xl font-bold text-foreground line-clamp-1 leading-tight">{stat.val}</div>
                  <div className="text-[9px] sm:text-xs text-muted-foreground mt-1 opacity-70">{stat.sub}</div>
                </CardContent>
              </Card>
            ))}
            
            <Dialog>
              <DialogTrigger asChild>
                <Card className="cursor-pointer bg-primary/5 border-primary/20 hover:bg-primary/10 transition-all relative overflow-hidden group shadow-sm border border-border/40 shadow-primary/5">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <CardHeader className="p-4 sm:p-6 pb-1 sm:pb-2 flex-row items-center justify-between">
                     <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary animate-pulse" />
                     <Badge className="bg-primary text-white text-[9px] font-bold px-2 py-0">DETAILS</Badge>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6 pt-0 text-left">
                    <div className="text-[10px] sm:text-sm font-medium text-primary/70 mb-0.5 sm:mb-1 uppercase tracking-tight">Health Score</div>
                    <div className="text-xl sm:text-3xl font-bold text-foreground">{overview.insights?.integrityScore}%</div>
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px] bg-background border-border rounded-xl p-0 overflow-hidden">
                <div className="p-8 pb-4">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 text-xl font-semibold">
                      <CheckCircle2 className="text-primary h-6 w-6" />
                      System Health Checks
                    </DialogTitle>
                    <CardDescription className="text-sm text-muted-foreground mt-2">
                      System verifies project health by cross-referencing GitHub signals and development activity.
                    </CardDescription>
                  </DialogHeader>
                </div>
                <div className="px-8 py-6 space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                  {overview.insights?.integrityDetails?.map((check: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-5 rounded-xl bg-white/5 border border-white/5 transition-all hover:bg-white/10">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "h-10 w-10 rounded-xl flex items-center justify-center shadow-sm border border-border/40",
                          check.status === 'PASS' ? "bg-green-500/10 text-green-500" : 
                          check.status === 'WARN' ? "bg-amber-500/10 text-amber-500" : "bg-red-500/10 text-red-500"
                        )}>
                          <CheckCircle2 size={20} />
                        </div>
                        <span className="text-sm font-medium text-white/80">{check.label}</span>
                      </div>
                      <Badge variant="outline" className="font-mono text-xs bg-black/40 border-white/10 text-white/60 px-3 py-1">
                        {check.value}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="p-6 bg-primary/5 border-t border-white/10">
                  <p className="text-xs text-muted-foreground text-center">
                    "High health scores reflect consistent, distributed effort across the project lifecycle."
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <Card className="lg:col-span-4 bg-card border-border/50">
              <CardHeader className="px-8 pt-8">
                <CardTitle className="text-xl font-semibold">Contributor Mix</CardTitle>
                <CardDescription>Work distribution across members</CardDescription>
              </CardHeader>
              <CardContent className="px-8 pb-8 flex flex-col items-center">
                <div className="w-full h-[280px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={overview.contributions || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={75}
                        outerRadius={105}
                        paddingAngle={8}
                        dataKey="commits"
                        nameKey="name"
                        labelLine={false}
                        stroke="none"
                      >
                        {(overview.contributions || []).map((entry: any, index: number) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={COLORS[index % COLORS.length]} 
                            className="outline-none hover:opacity-80 transition-opacity"
                          />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(10, 10, 11, 0.9)', 
                          backdropFilter: 'blur(12px)',
                          border: '1px solid rgba(255, 255, 255, 0.1)', 
                          borderRadius: '20px',
                          padding: '12px 18px',
                          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)'
                        }}
                        itemStyle={{ color: '#fff', fontSize: '13px', fontWeight: 'bold' }}
                        labelStyle={{ display: 'none' }}
                        cursor={{ fill: 'transparent' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-sm font-medium text-muted-foreground">Total</span>
                    <span className="text-3xl font-bold text-white leading-none mt-1">{overview.insights?.totalCommits || 0}</span>
                    <span className="text-sm text-primary/60 mt-1">Commits</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-10 gap-y-4 mt-8 w-full">
                  {(overview.contributions || []).map((c: any, i: number) => (
                    <div key={c.name} className="flex items-center gap-3 group">
                      <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{c.name.split(' ')[0]}</span>
                        <span className="text-xs text-muted-foreground">{c.percentage}% contribution</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8 bg-card border-border/50">
              <CardHeader className="px-8 pt-8">
                <CardTitle className="text-xl font-semibold">Team Activity</CardTitle>
                <CardDescription>Real-time status of team engagement</CardDescription>
              </CardHeader>
              <CardContent className="px-8 pb-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(overview.members || []).map((member: any) => (
                    <div key={member.username} className="flex items-center justify-between p-4 rounded-xl bg-muted/50 border border-border/50 transition-all hover:border-primary/30 group">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-2.5 h-2.5 rounded-full shadow-sm",
                          member.isActive ? "bg-green-500 shadow-green-500/40" : "bg-red-400 shadow-red-400/40"
                        )} />
                        <div className="flex flex-col">
                           <span className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">{member.name}</span>
                           <span className="text-xs text-muted-foreground">@{member.username}</span>
                        </div>
                      </div>
                      <Badge variant={member.isActive ? "secondary" : "destructive"} className="text-xs font-medium px-3 py-1">
                        {member.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
                
                <Separator className="bg-border/50" />
                
                {!githubConnected && (
                  <div className="p-6 bg-amber-500/5 border border-amber-500/20 rounded-[2rem] flex items-start gap-5">
                    <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500">
                      <AlertCircle className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-amber-500">GitHub Connection Missing</p>
                      <p className="text-sm text-amber-500/70 mt-1">Repository lead has not connected credentials. Deep technical insights are currently disabled.</p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-4 pt-4">
                  <h4 className="text-sm font-medium text-primary flex items-center gap-2">
                    <TrendingUp size={14} /> Project Milestones
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {overview.milestones?.length > 0 ? overview.milestones.map((m: any, i: number) => (
                      <div key={m.id || i} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-all group">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                             "h-6 w-6 rounded-lg flex items-center justify-center transition-all",
                             m.isCompleted ? "bg-primary/20 text-primary shadow-sm border border-border/40 shadow-primary/10" : "bg-muted text-muted-foreground"
                          )}>
                            <CheckCircle2 size={14} className={cn(m.isCompleted ? "animate-in zoom-in" : "")} />
                          </div>
                          <span className={cn(
                            "text-sm font-bold tracking-tight transition-colors",
                            m.isCompleted ? "text-muted-foreground/40 line-through" : "text-foreground group-hover:text-primary"
                          )}>{m.title}</span>
                        </div>
                        {m.targetDate && <span className="text-[10px] font-black text-muted-foreground uppercase tracking-tighter">{format(new Date(m.targetDate), 'MMM dd')}</span>}
                      </div>
                    )) : (
                      <div className="col-span-full py-8 text-center bg-muted/30 rounded-xl border border-dashed border-border/50">
                        <p className="text-sm text-muted-foreground font-medium italic opacity-40">No strategic milestones flagged.</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="weekly" className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col gap-2 border-l-4 border-primary pl-6 py-2 mb-4">
             <h2 className="text-2xl font-semibold text-foreground">Weekly Reviews</h2>
             <p className="text-muted-foreground text-sm">Review team logs and provide feedback</p>
          </div>

          <div className="grid gap-12">
            {weeklyLogs.map((log, index) => {
              const totalCommits = Object.values(log.commits || {}).reduce((a: any, b: any) => a + b, 0) as number;
              const isReviewed = log.notes && log.notes.trim() !== "";
              const isLowActivity = totalCommits < 2 && index < 2;
              
              return (
                <Card key={log.id} className={cn(
                   "group overflow-hidden bg-card border-border/50 shadow-sm transition-all duration-500",
                   isReviewed ? "hover:border-primary/20" : "border-border/50"
                )}>
                  {/* Premium Gradient Accent */}
                  <div className={cn(
                    "relative h-1.5 w-full",
                    isReviewed ? "bg-gradient-to-r from-primary/40 via-primary to-cyan-500/40" : "bg-muted/40"
                  )} />
                  
                  <CardHeader className="pb-6 pt-8 sm:pt-10 px-6 sm:px-10 relative">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center gap-4 sm:gap-6">
                        <div className={cn(
                          "h-12 w-12 sm:h-16 sm:w-16 rounded-xl flex items-center justify-center transition-all duration-500 shadow-sm border border-border/50",
                          isReviewed ? "bg-primary/10 text-primary ring-1 ring-primary/20" : "bg-muted/20 text-muted-foreground ring-1 ring-border/50 opacity-50"
                        )}>
                          <CalendarClock size={24} className="sm:hidden" />
                          <CalendarClock size={32} className="hidden sm:block" />
                        </div>
                        <div>
                          <h3 className="text-lg sm:text-2xl font-bold text-foreground flex items-center flex-wrap gap-2">
                            Week of {format(new Date(log.weekStart), 'MMM dd')}
                            <span className="text-primary/40 font-medium text-sm sm:text-base">— {format(new Date(log.weekStart), 'yyyy')}</span>
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2 sm:mt-3">
                             <Badge variant={isReviewed ? "secondary" : "outline"} className={cn(
                               "text-[10px] font-black uppercase px-2 py-0.5",
                               isReviewed ? "bg-primary/20 text-primary border-primary/30" : "bg-transparent text-muted-foreground border-border/50"
                             )}>
                               {isReviewed ? "Reviewed" : "Pending"}
                             </Badge>
                             <div className="h-1 w-1 rounded-full bg-border/50 hidden sm:block" />
                             <span className="text-[11px] sm:text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                                <GitCommit size={14} className="text-primary/40" />
                                {totalCommits} Commits
                             </span>
                             {isLowActivity && (
                               <Badge variant="secondary" className="text-[9px] font-black uppercase px-2 bg-amber-500/10 text-amber-500 border-amber-500/20">
                                 Low Activity
                               </Badge>
                             )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="px-10 pb-12 space-y-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                      {/* AI Summary Section */}
                      <div className="lg:col-span-7 space-y-6 sm:space-y-8">
                         <div className="space-y-4 sm:space-y-5">
                            <h4 className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-primary flex items-center gap-3">
                              <Activity size={14} /> AI Activity Summary
                            </h4>
                            <div className="bg-muted/30 rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-8 border border-border/50 shadow-inner max-h-[400px] overflow-y-auto no-scrollbar">
                               <div className="text-[13px] sm:text-[15px] text-foreground/80 leading-[1.8] space-y-4 font-medium">
                                {log.summary ? String(log.summary).split('\n').map((line: string, i: number) => {
                                   const isBullet = line.trim().startsWith('*') || line.trim().startsWith('-');
                                   return (
                                     <p key={i} className={cn("relative transition-all duration-300", isBullet ? "pl-6 sm:pl-7" : "")}>
                                       {isBullet && (
                                         <span className="absolute left-0 top-[0.6em] h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-gradient-to-br from-primary to-cyan-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]" />
                                       )}
                                       {line.trim().replace(/^[* -]\s*/, '')}
                                     </p>
                                   );
                                 }) : (
                                   <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
                                     <div className="p-4 rounded-full bg-primary/5 text-primary/30">
                                       <AlertCircle size={32} />
                                     </div>
                                     <p className="text-muted-foreground text-xs sm:text-sm font-bold uppercase tracking-tight opacity-50">
                                        {Object.keys(log.commits || {}).length > 0 ? "Analysis pending generation" : "No activity to analyze"}
                                      </p>
                                      {Object.keys(log.commits || {}).length > 0 && (
                                        <Button 
                                          onClick={() => generateSummaryMutation.mutate(log.weekStart)}
                                          disabled={generatingWeek === log.weekStart}
                                          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm border border-border/50 shadow-primary/20 transition-all font-bold px-6 rounded-xl"
                                        >
                                          {generatingWeek === log.weekStart ? (
                                            <><Activity className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
                                          ) : (
                                            <><Activity className="mr-2 h-4 w-4" /> Generate AI Summary</>
                                          )}
                                        </Button>
                                      )}
                                   </div>
                                 )}
                              </div>
                            </div>
                         </div>

                         <div className="pt-6 border-t border-border/50">
                            <h4 className="text-xs font-black uppercase tracking-widest text-primary/40 mb-5">Team Activity Metrics</h4>
                            <div className="flex flex-wrap gap-3">
                              {Object.entries(log.commits || {}).length > 0 ? Object.entries(log.commits).map(([author, count]: [string, any]) => (
                                <div key={author} className="flex items-center gap-3 bg-muted/40 px-3.5 py-1.5 rounded-full border border-border/50 hover:bg-primary/5 transition-all duration-300 group/author">
                                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary ring-1 ring-primary/20">
                                    {author[0].toUpperCase()}
                                  </div>
                                  <span className="text-xs font-bold text-muted-foreground group-hover/author:text-foreground transition-colors">{author}</span>
                                  <div className="h-4 w-[1px] bg-border/50" />
                                  <span className="text-xs font-black text-primary">{count}</span>
                                </div>
                              )) : <p className="text-xs italic text-muted-foreground font-medium opacity-30">No recorded activity for this period.</p>}
                            </div>
                         </div>
                      </div>

                      {/* Mentor Input Section */}
                      <div className="lg:col-span-5">
                        <div className="bg-card rounded-[1.5rem] sm:rounded-[2.5rem] p-6 sm:p-10 relative overflow-hidden flex flex-col shadow-sm border border-border/50 h-full">
                           <div className="absolute -right-6 -top-6 p-10 opacity-[0.02] group-hover:rotate-12 group-hover:scale-110 transition-all duration-1000 hidden sm:block">
                              <MessageSquare size={160} className="text-foreground" />
                           </div>
                           
                           <div className="relative z-10 flex flex-col space-y-6 sm:space-y-8">
                              <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-3 sm:gap-4">
                                     <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-muted flex items-center justify-center text-primary shadow-inner ring-1 ring-border/50">
                                        <MessageSquare size={20} className="sm:hidden" />
                                        <MessageSquare size={24} className="hidden sm:block" />
                                     </div>
                                     <div>
                                        <h4 className="text-base sm:text-lg font-bold text-foreground">Mentor Review</h4>
                                       <p className="text-[10px] sm:text-sm text-muted-foreground font-medium uppercase tracking-tight opacity-70">Weekly Roadmap Feedback</p>
                                    </div>
                                 </div>
                              </div>
                              
                              <div>
                                <NoteInput 
                                  log={log} 
                                  onSave={handleSaveNote} 
                                  onClear={handleClearNote}
                                  generateReviewMutation={generateReviewMutation}
                                />
                              </div>
                              
                              <div className="flex items-center gap-2.5 text-xs font-medium text-muted-foreground opacity-60">
                                 <Clock size={14} />
                                 Ready to Save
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

          {/* Simple Timeline Visualization */}
          <Card className="bg-card border-border/50 overflow-hidden">
            <CardHeader className="px-10 pt-10">
              <CardTitle className="text-xl font-semibold">Activity Timeline</CardTitle>
              <CardDescription>Commit history over the last 30 days</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] px-10 pb-10">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...weeklyLogs].reverse()} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <XAxis 
                    dataKey="weekStart" 
                    tickFormatter={(val) => format(new Date(val), 'MMM d')}
                    fontSize={10}
                    fontWeight="bold"
                    tick={{ fill: 'rgba(255,255,255,0.3)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    fontSize={10} 
                    fontWeight="bold"
                    tick={{ fill: 'rgba(255,255,255,0.3)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)', radius: 10 }}
                    contentStyle={{ 
                      backgroundColor: '#0a0a0b', 
                      border: '1px solid rgba(255,255,255,0.1)', 
                      borderRadius: '16px',
                      padding: '12px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                    }}
                    labelStyle={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px', textTransform: 'uppercase', fontWeight: '900', marginBottom: '8px' }}
                  />
                  <Bar 
                    dataKey={(log) => Object.values(log.commits || {}).reduce((a: any, b: any) => a + b, 0)} 
                    name="Velocity"
                    fill="url(#barGradient)" 
                    radius={[8, 8, 8, 8]}
                    barSize={40}
                  />
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Sub-component to manage note state
const NoteInput = ({ 
  log, 
  onSave, 
  onClear,
  generateReviewMutation
}: { 
  log: any, 
  onSave: (id: string, note: string) => Promise<void>, 
  onClear: (id: string) => Promise<void>,
  generateReviewMutation: any
}) => {
  const [value, setValue] = useState(log.notes || "");
  const [isSaved, setIsSaved] = useState(!!(log.notes && log.notes.trim() !== ""));
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    const hasNotes = !!(log.notes && log.notes.trim() !== "");
    if (log.notes !== value && hasNotes) {
      setValue(log.notes || "");
      setIsSaved(true);
    } else if (!hasNotes) {
      setValue("");
      setIsSaved(false);
    }
  }, [log.notes]);

  const handleSave = async () => {
    if (!value.trim()) return;
    setIsSaving(true);
    try {
      await onSave(log.id, value.trim());
      setIsSaved(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await onClear(log.id);
      setValue("");
      setIsSaved(false);
    } finally {
      setIsClearing(false);
    }
  };

  const handleGenerateAIReview = async () => {
    try {
      const result = await generateReviewMutation.mutateAsync(log.weekStart);
      if (result.review) {
        setValue(result.review);
        setIsSaved(false);
      }
    } catch (err) {
      // Error handled by mutation
    }
  };

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
         <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Draft Review</h4>
         <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleGenerateAIReview}
            disabled={generateReviewMutation.isPending || isSaving}
            className="h-8 text-[11px] font-bold text-primary hover:text-primary hover:bg-primary/10 gap-2 border border-primary/20 rounded-xl px-4"
         >
           {generateReviewMutation.isPending ? (
             <><Activity className="h-3 w-3 animate-spin" /> Analyzing...</>
           ) : (
             <><Activity className="h-3 w-3" /> Draft with AI</>
           )}
         </Button>
      </div>
      <Textarea 
        placeholder="Input guidance, roadmap adjustments, or technical critiques..."
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setIsSaved(false);
        }}
        className="text-[14px] sm:text-[15px] font-medium leading-relaxed bg-muted/30 border-border/60 rounded-2xl focus:ring-primary/20 focus:border-primary/40 placeholder:text-muted-foreground/20 text-foreground h-[200px] sm:h-[250px] resize-none p-5 sm:p-6 shadow-inner no-scrollbar"
      />
      <div className="flex gap-3">
        <Button 
          size="lg" 
          variant={isSaved ? "secondary" : "default"}
          disabled={isSaving || isClearing || (isSaved && value === log.notes)}
          className={cn(
            "flex-1 h-12 text-sm font-semibold gap-3 rounded-xl shadow-sm transition-all duration-300",
            isSaved ? "bg-green-500/10 text-green-500 border border-green-500/20 hover:bg-green-500/20" : "bg-primary hover:bg-primary/90 shadow-primary/20 text-white"
          )}
          onClick={handleSave}
        >
          {isSaving ? <Activity className="h-4 w-4 animate-spin" /> : (isSaved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />)}
          {isSaving ? "Saving..." : (isSaved ? "Saved" : "Save Review")}
        </Button>
        
        {isSaved && (
          <Button
            size="icon"
            variant="ghost"
            disabled={isClearing || isSaving}
            onClick={handleClear}
            className="h-12 w-12 rounded-xl text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all border border-border/50"
          >
            <Trash2 size={20} />
          </Button>
        )}
      </div>
    </div>
  );
};

export default TeamReview;
