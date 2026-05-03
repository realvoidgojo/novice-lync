import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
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
  Star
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
import { useQueryClient } from "@tanstack/react-query";
import { useTeamOverview, useWeeklyLogs } from "@/hooks/useMentorData";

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

  const isLoading = isOverviewLoading || isLogsLoading;

  const handleSaveNote = async (logId: string, notes: string) => {
    try {
      await api.patch(`/mentor/weekly-logs/${logId}/notes`, { notes });
      toast({ title: "Note saved successfully" });
      // Invalidate query to refetch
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

  const handleToggleStar = async (logId: string, currentStarred: boolean) => {
    try {
      await api.patch(`/mentor/weekly-logs/${logId}/notes`, { isStarred: !currentStarred });
      queryClient.invalidateQueries({ queryKey: ['mentor', 'team', teamId, 'weekly-logs'] });
      queryClient.invalidateQueries({ queryKey: ['mentor', 'analytics'] });
    } catch (error: any) {
      toast({
        title: "Error updating star",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  if (isLoading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );

  if (!overview) return <div>Team project data not found.</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
        </Button>
        <div className="flex gap-2">
          {overview.insights?.commitsUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={overview.insights.commitsUrl} target="_blank" rel="noopener noreferrer">
                <Github className="mr-2 h-4 w-4" /> Repo Activity
              </a>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Team Header Card */}
        <Card className="md:col-span-3 bg-gradient-to-br from-primary/5 to-background border-primary/10">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl font-bold">{String(overview.insights?.repoMetadata?.description || "Project Review")}</CardTitle>
                <CardDescription className="text-lg mt-1">Reviewing work for Team {teamId?.split('-')[0]}</CardDescription>
              </div>
              <Badge variant="secondary" className="px-3 py-1">
                Score: {overview.insights?.integrityScore}%
              </Badge>
            </div>
          </CardHeader>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="md:col-span-3">
          <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" /> Project Overview
            </TabsTrigger>
            <TabsTrigger value="weekly" className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4" /> Weekly Logs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="p-4 flex flex-row items-center justify-between space-y-0 pb-1">
                  <CardTitle className="text-sm font-medium">Activity</CardTitle>
                  <GitCommit className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-sm font-bold text-foreground line-clamp-1">
                    {overview.insights?.latestCommit || "No commits yet"}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {overview.insights?.totalCommits || 0} total commits
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="p-4 flex flex-row items-center justify-between space-y-0 pb-1">
                  <CardTitle className="text-sm font-medium">Tech Stack</CardTitle>
                  <Code2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-sm font-bold text-foreground line-clamp-1">
                    {Object.keys(overview.insights?.languages || {}).slice(0, 3).join(", ") || "No languages detected"}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {Object.keys(overview.insights?.languages || {}).length > 3 ? `+${Object.keys(overview.insights.languages).length - 3} more` : "Primary languages"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="p-4 flex flex-row items-center justify-between space-y-0 pb-1">
                  <CardTitle className="text-sm font-medium">Team Members</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-sm font-bold text-foreground line-clamp-1">
                    {overview.members?.map((m: any) => m.name.split(' ')[0]).join(", ") || "No members"}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {overview.members?.length || 0} active contributors
                  </p>
                </CardContent>
              </Card>
              <Dialog>
                <DialogTrigger asChild>
                  <Card className="cursor-pointer hover:bg-muted/30 transition-colors border-primary/20 bg-primary/5 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <CardHeader className="p-4 flex flex-row items-center justify-between space-y-0 pb-1">
                      <CardTitle className="text-sm font-medium">Integrity</CardTitle>
                      <TrendingUp className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <div className="text-2xl font-bold text-primary">{overview.insights?.integrityScore}%</div>
                      <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter mt-1 flex items-center gap-1">
                        <AlertCircle size={10} /> Click to Verify
                      </p>
                    </CardContent>
                  </Card>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[450px] bg-background/95 backdrop-blur-md border-primary/20">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                      <CheckCircle2 className="text-primary" />
                      Authenticity Verification
                    </DialogTitle>
                    <CardDescription className="text-xs">
                      This score is generated by auditing real-time GitHub signals and historical activity patterns to ensure original work.
                    </CardDescription>
                  </DialogHeader>
                  <div className="space-y-3 py-4">
                    {overview.insights?.integrityDetails?.map((check: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-muted/50 animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: `${i * 100}ms` }}>
                        <div className="flex items-center gap-3">
                          {check.status === 'PASS' ? (
                            <div className="p-1 rounded-full bg-green-500/10 text-green-500"><CheckCircle2 size={14} /></div>
                          ) : check.status === 'WARN' ? (
                            <div className="p-1 rounded-full bg-amber-500/10 text-amber-500"><AlertCircle size={14} /></div>
                          ) : (
                            <div className="p-1 rounded-full bg-red-500/10 text-red-500"><AlertCircle size={14} /></div>
                          )}
                          <span className="text-sm font-semibold">{check.label}</span>
                        </div>
                        <Badge variant="secondary" className="font-mono text-[10px] bg-background/50 border-primary/10">
                          {check.value}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                    <p className="text-[11px] text-muted-foreground italic leading-relaxed">
                      "High integrity scores indicate a distributed development lifecycle across multiple days and participants, serving as verifiable proof of project authenticity."
                    </p>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Contribution Pie Chart */}
              <Card className="md:col-span-1">
                <CardHeader>
                  <CardTitle>Individual Contributions</CardTitle>
                  <CardDescription>Percentage of total commits per member</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] flex flex-col items-center justify-center pt-0">
                  <div className="w-full h-full max-h-[220px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={overview.contributions || []}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={85}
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
                            backgroundColor: 'rgba(17, 24, 39, 0.9)', 
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(55, 65, 81, 0.5)', 
                            borderRadius: '12px',
                            padding: '10px 14px',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)'
                          }}
                          itemStyle={{ color: '#f3f4f6', fontSize: '12px', fontWeight: 'bold' }}
                          labelStyle={{ display: 'none' }}
                          cursor={{ fill: 'transparent' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    
                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Total</span>
                      <span className="text-2xl font-black text-foreground">{overview.insights?.totalCommits || 0}</span>
                      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Commits</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-4 px-4 w-full">
                    {(overview.contributions || []).map((c: any, i: number) => (
                      <div key={c.name} className="flex items-center gap-2 group cursor-default">
                        <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-foreground leading-tight group-hover:text-primary transition-colors">{c.name.split(' ')[0]}</span>
                          <span className="text-[9px] text-muted-foreground font-medium">{c.percentage}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Members Status */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Member Activity</CardTitle>
                  <CardDescription>Active vs Inactive members this period</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(overview.members || []).map((member: any) => (
                    <div key={member.username} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${member.isActive ? "bg-green-500" : "bg-red-400"}`} />
                        <span className="font-medium">{member.name}</span>
                        <span className="text-xs text-muted-foreground">@{member.username}</span>
                      </div>
                      <Badge variant={member.isActive ? "outline" : "destructive"}>
                        {member.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                  
                  <Separator className="my-4" />
                  
                  {!githubConnected && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl mb-4 flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-amber-500">GitHub Not Connected</p>
                        <p className="text-xs text-amber-500/80">The team lead hasn't connected their GitHub account. Activity data and automated insights are unavailable.</p>
                      </div>
                    </div>
                  )}
                  
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Project Milestones</h4>
                    <div className="space-y-3">
                      {overview.milestones?.length > 0 ? overview.milestones.map((m: any, i: number) => (
                        <div key={m.id || i} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className={`h-4 w-4 ${m.isCompleted ? "text-primary" : "text-muted-foreground"}`} />
                            <span className={m.isCompleted ? "line-through text-muted-foreground" : ""}>{m.title}</span>
                          </div>
                          {m.targetDate && <span className="text-[10px] text-muted-foreground">{format(new Date(m.targetDate), 'MMM dd')}</span>}
                        </div>
                      )) : (
                        <p className="text-xs text-muted-foreground italic">No specific milestones flagged yet.</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="weekly" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 gap-6">
              {weeklyLogs.map((log, index) => {
                const totalCommits = Object.values(log.commits || {}).reduce((a: any, b: any) => a + b, 0) as number;
                const isLowActivity = totalCommits < 2 && index < 2; // Flag if very low activity in recent weeks
                
                return (
                  <Card key={log.id} className={`${isLowActivity ? "border-red-200 bg-red-50/10" : ""}`}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-lg">
                            Week of {format(new Date(log.weekStart), 'MMM dd, yyyy')}
                          </CardTitle>
                          {isLowActivity && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" /> Low Activity
                            </Badge>
                          )}
                        </div>
                        <Badge variant="outline">{totalCommits} Commits</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="bg-muted/50 p-4 rounded-lg border border-dashed border-primary/20">
                        <h4 className="text-sm font-bold flex items-center gap-2 mb-2">
                          <Activity className="h-4 w-4 text-primary" /> AI Summary
                        </h4>
                        <p className="text-sm text-foreground leading-relaxed">
                          {log.summary}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Commit Breakdown</h4>
                          <div className="space-y-2">
                            {Object.entries(log.commits || {}).length > 0 ? Object.entries(log.commits).map(([author, count]: [string, any]) => (
                              <div key={author} className="flex justify-between items-center text-sm">
                                <span className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-primary/40" />
                                  {author}
                                </span>
                                <span className="font-mono font-bold">{count}</span>
                              </div>
                            )) : <p className="text-xs italic text-muted-foreground">No commits this week.</p>}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mentor Notes</Label>
                          </div>
                          <div className="space-y-2">
                            <NoteInput 
                              log={log} 
                              onSave={handleSaveNote} 
                              onClear={handleClearNote}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Simple Timeline Visualization */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Activity Timeline</CardTitle>
                <CardDescription>Commit frequency over the last month</CardDescription>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[...weeklyLogs].reverse()}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="weekStart" 
                      tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                      fontSize={12}
                    />
                    <YAxis fontSize={12} />
                    <RechartsTooltip 
                      labelFormatter={(val) => `Week of ${format(new Date(val), 'MMM dd')}`}
                    />
                    <Bar 
                      dataKey={(log) => Object.values(log.commits || {}).reduce((a: any, b: any) => a + b, 0)} 
                      name="Commits"
                      fill="hsl(var(--primary))" 
                      radius={[4, 4, 0, 0]} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

// Sub-component to manage note state
const NoteInput = ({ log, onSave, onClear }: { log: any, onSave: (id: string, note: string) => Promise<void>, onClear: (id: string) => Promise<void> }) => {
  const [value, setValue] = useState(log.notes || "");
  const [isSaved, setIsSaved] = useState(!!(log.notes && log.notes.trim() !== ""));
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // Sync with log.notes if it changes externally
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

  return (
    <div className="space-y-2">
      <Textarea 
        placeholder="Add your guidance or observations for this week..."
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setIsSaved(false);
        }}
        className="text-sm min-h-[100px] bg-background/50"
      />
      <div className="flex gap-2">
        <Button 
          size="sm" 
          variant={isSaved ? "secondary" : "default"}
          disabled={isSaving || isClearing || (isSaved && value === log.notes)}
          className={`flex-1 h-8 text-xs gap-2 transition-all ${isSaved ? 'bg-teal-500/10 text-teal-500 border-teal-500/20 hover:bg-teal-500/20' : ''}`}
          onClick={handleSave}
        >
          {isSaving ? "Saving..." : (isSaved ? "Review Saved" : "Save Review")}
        </Button>
        
        {isSaved && (
          <Button
            size="sm"
            variant="ghost"
            disabled={isClearing || isSaving}
            onClick={handleClear}
            className="h-8 px-3 text-[10px] uppercase tracking-wider font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
          >
            {isClearing ? "..." : "Clear"}
          </Button>
        )}
      </div>
    </div>
  );
};

export default TeamReview;
