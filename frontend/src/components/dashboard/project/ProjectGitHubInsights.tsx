import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Github, 
  GitCommit, 
  GitPullRequest, 
  Activity, 
  ExternalLink, 
  ShieldCheck, 
  Star, 
  GitFork, 
  CircleAlert,
  Clock,
  Code2,
  RefreshCw
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

interface ProjectGitHubInsightsProps {
  projectId: string;
  projectRepository?: string;
  isGithubAppConnected: boolean;
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const ProjectGitHubInsights = ({ projectId, projectRepository, isGithubAppConnected }: ProjectGitHubInsightsProps) => {
  const queryClient = useQueryClient();
  const [repoUrl, setRepoUrl] = useState(projectRepository || "");
  const [isEditingUrl, setIsEditingUrl] = useState(!projectRepository);

  // Mutation to save project repository
  const saveRepoMutation = useMutation({
    mutationFn: (newUrl: string) => api.patch(`/dashboard/projects/${projectId}`, { githubRepo: newUrl }),
    onSuccess: () => {
      toast.success("GitHub repository linked to project");
      setIsEditingUrl(false);
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
    },
    onError: () => toast.error("Failed to save repository URL")
  });

  const handleSaveRepo = () => {
    if (!repoUrl) return;
    saveRepoMutation.mutate(repoUrl);
  };

  const { data: insights, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['githubInsights', projectRepository],
    queryFn: async () => await api.get(`/github/insights?repoUrl=${projectRepository}&projectId=${projectId}`),
    enabled: !!projectRepository && isGithubAppConnected,
    retry: false
  });

  const languageData = useMemo(() => {
    if (!insights?.languages) return [];
    return Object.entries(insights.languages)
      .map(([name, value]) => ({ name, value: value as number }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [insights?.languages]);

  if (!isGithubAppConnected) {
    return (
      <Card className="border-dashed bg-muted/20">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <div className="bg-primary/10 p-4 rounded-full mb-4">
            <Github size={40} className="text-primary" />
          </div>
          <h3 className="text-xl font-bold mb-2">Connect Your GitHub Account</h3>
          <p className="text-muted-foreground max-w-md mx-auto mb-6">
            You need to install the Novice Lync GitHub App to view project insights and integrity scores.
          </p>
          <Button onClick={async () => {
            const isMobile = Capacitor.isNativePlatform();
            const redirectUri = isMobile ? encodeURIComponent('novicelync://oauth-callback') : '';
            const url = `https://github.com/apps/novice-lync-project-validator/installations/new${redirectUri ? `?redirect_uri=${redirectUri}` : ''}`;

            if (isMobile) {
              await Browser.open({ url });
            } else {
              window.open(url, "_blank");
            }
          }}>
            Connect GitHub
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-none shadow-md bg-gradient-to-br from-background to-muted/30">
        <CardHeader className="pb-4 border-b border-muted/50 bg-background/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <Github size={24} className="text-primary" /> Project Analytics
              </CardTitle>
              <CardDescription>Real-time repository health and activity metrics.</CardDescription>
            </div>
            {!isEditingUrl && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-[10px] py-0 px-2 uppercase tracking-wider bg-background/50">
                  {projectRepository?.split('github.com/')[1]}
                </Badge>
                <Button variant="ghost" size="icon" onClick={() => refetch()} className="h-8 w-8" disabled={isRefetching}>
                  <RefreshCw size={14} className={isRefetching ? "animate-spin" : ""} />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {isError ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
               <CircleAlert size={40} className="mb-4 text-destructive" />
               <h3 className="text-xl font-bold mb-2 text-destructive">Access Denied / Error</h3>
               <p className="text-muted-foreground max-w-md mx-auto">
                 We couldn't fetch insights for this repository. Please ensure it exists and that the Novice Lync GitHub App has access to it.
               </p>
               <Button variant="outline" className="mt-4" onClick={() => refetch()}>Try Again</Button>
            </div>
          ) : !insights ? (
             <div className="flex justify-center p-12">
               <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
             </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-background/60 p-4 rounded-xl border flex flex-col items-center justify-center text-center group hover:border-primary/50 transition-colors">
                <Star size={18} className="text-yellow-500 mb-1" />
                <div className="text-2xl font-bold">{insights.repoMetadata?.stars || 0}</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Stars</div>
              </div>
              <div className="bg-background/60 p-4 rounded-xl border flex flex-col items-center justify-center text-center group hover:border-primary/50 transition-colors">
                <GitFork size={18} className="text-blue-500 mb-1" />
                <div className="text-2xl font-bold">{insights.repoMetadata?.forks || 0}</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Forks</div>
              </div>
              <div className="bg-background/60 p-4 rounded-xl border flex flex-col items-center justify-center text-center group hover:border-primary/50 transition-colors">
                <CircleAlert size={18} className="text-orange-500 mb-1" />
                <div className="text-2xl font-bold">{insights.repoMetadata?.openIssues || 0}</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Issues</div>
              </div>
              <div className="bg-background/60 p-4 rounded-xl border flex flex-col items-center justify-center text-center group hover:border-primary/50 transition-colors">
                <GitCommit size={18} className="text-primary mb-1" />
                <div className="text-2xl font-bold">{insights.totalCommits || 0}</div>
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Commits</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {projectRepository && !isEditingUrl && !isLoading && insights && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2 overflow-hidden bg-background/50 border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Activity size={18} className="text-primary" /> Commit Activity
                </CardTitle>
                <CardDescription className="text-[12px]">Last 7 days of development activity</CardDescription>
              </div>
              <Badge variant="outline" className="bg-primary/5 border-primary/20 text-primary">
                {insights.integrityScore}% Integrity
              </Badge>
            </CardHeader>
            <CardContent className="h-[240px] pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={insights.activityData} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                  <XAxis 
                    dataKey="date" 
                    fontSize={10} 
                    tickFormatter={(val) => val.split('-').slice(1).join('/')}
                    stroke="hsl(var(--muted-foreground))"
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis fontSize={10} stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                    labelStyle={{ fontWeight: 'bold' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="count" 
                    name="Commits"
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorCount)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="bg-background/50 border shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Code2 size={18} className="text-secondary" /> Language Stack
              </CardTitle>
              <CardDescription className="text-[12px]">Codebase composition</CardDescription>
            </CardHeader>
            <CardContent className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <Pie
                    data={languageData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    minAngle={15}
                    stroke="none"
                  >
                    {languageData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [`${(value / 1024).toFixed(1)} KB`, 'Size']}
                    contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    align="center"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '10px', paddingTop: '15px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="md:col-span-3 bg-background/50 border shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b border-muted/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <GitPullRequest size={18} className="text-purple-500" /> Recent Pull Requests
                </CardTitle>
                <Button variant="ghost" size="sm" asChild className="h-8 text-xs">
                  <a href={`${insights.commitsUrl}/../../pulls`} target="_blank" rel="noreferrer">
                    View All <ExternalLink size={12} className="ml-1" />
                  </a>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-muted/50">
                {insights.recentPRs && insights.recentPRs.length > 0 ? (
                  insights.recentPRs.map((pr: any) => (
                    <div key={pr.number} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors group">
                      <div className="flex items-start gap-3">
                        <div className={`mt-1 h-2 w-2 rounded-full ${pr.state === 'open' ? 'bg-green-500' : 'bg-purple-500'}`} />
                        <div>
                          <p className="text-sm font-medium leading-none group-hover:text-primary transition-colors">{pr.title}</p>
                          <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted-foreground">
                            <span className="font-mono">#{pr.number}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1"><Clock size={10} /> {new Date(pr.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary" className={`text-[10px] uppercase font-bold tracking-tight px-2 h-5 ${pr.state === 'open' ? 'bg-green-500/10 text-green-600' : 'bg-purple-500/10 text-purple-600'}`}>
                        {pr.state}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground italic text-sm">
                    No recent pull requests found.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ProjectGitHubInsights;
