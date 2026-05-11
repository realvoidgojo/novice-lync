import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ComposedChart, Line
} from "recharts";
import { 
  Users, 
  GitCommit, 
  Plus, 
  Minus, 
  RefreshCw, 
  TrendingUp,
  BarChart3,
  Activity,
  Github
} from "lucide-react";
import { format } from "date-fns";

interface ProjectContributorStatsProps {
  repoUrl: string;
  projectId: string;
}

const ProjectContributorStats = ({ repoUrl, projectId }: ProjectContributorStatsProps) => {
  const [isCompiling, setIsCompiling] = useState(false);

  const [retryCount, setRetryCount] = useState(0);

  const { data: stats, isLoading, isError, refetch, isRefetching, status, error } = useQuery({
    queryKey: ['repoContributorStats', repoUrl, projectId],
    queryFn: async () => {
      // If we've retried for a very long time (> 2 mins), ask for a fallback
      const fallbackParam = retryCount > 40 ? '&fallback=true' : '';
      const response = await api.raw.get(`/github/stats?repoUrl=${repoUrl}&projectId=${projectId}${fallbackParam}`);
      
      if (response.status === 202) {
        setIsCompiling(true);
        setRetryCount(prev => prev + 1);
        return null;
      }
      
      if (response.status >= 400) {
        throw new Error(response.data?.message || `GitHub API error (${response.status})`);
      }
      
      setIsCompiling(false);
      return response.data;
    },
    enabled: !!repoUrl,
    refetchInterval: (query) => {
      const isPending = query.state.data?.meta?.pending;
      
      if (isPending === false) return false;
      if (isPending) return 5000;
      if (query.state.data === null && !query.state.error) return 3000;
      
      return false;
    },
    retry: 3
  });

  // Calculate aggregated weekly data
  const aggregatedWeeklyData = useMemo(() => {
    // Check both stats (old shape) and stats.data (new robust shape)
    const data = Array.isArray(stats) ? stats : stats?.data;
    if (!data || !Array.isArray(data)) return [];

    const weeklyMap: Record<number, { date: string, additions: number, deletions: number, commits: number }> = {};

    data.forEach((contributor: any) => {
      contributor.weeks.forEach((week: any) => {
        if (!weeklyMap[week.w]) {
          weeklyMap[week.w] = { 
            date: format(new Date(week.w * 1000), 'MMM d, yyyy'),
            additions: 0, 
            deletions: 0, 
            commits: 0 
          };
        }
        weeklyMap[week.w].additions += (week.a || 0);
        weeklyMap[week.w].deletions += (week.d || 0);
        weeklyMap[week.w].commits += (week.c || 0);
      });
    });

    return Object.values(weeklyMap)
      .filter(w => w.commits > 0 || w.additions > 0 || w.deletions > 0)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-20); // Last 20 active weeks
  }, [stats]);

  // Top contributors data
  const topContributors = useMemo(() => {
    const data = Array.isArray(stats) ? stats : stats?.data;
    if (!data || !Array.isArray(data)) return [];
    
    return data
      .map((c: any) => ({
        name: c.author.login,
        commits: c.total,
        avatar: c.author.avatar_url,
        additions: c.weeks.reduce((acc: number, w: any) => acc + (w.a || 0), 0),
        deletions: c.weeks.reduce((acc: number, w: any) => acc + (w.d || 0), 0)
      }))
      .sort((a, b) => b.commits - a.commits)
      .slice(0, 10);
  }, [stats]);

  const totalCommits = useMemo(() => {
    const data = Array.isArray(stats) ? stats : stats?.data;
    if (!data || !Array.isArray(data)) return 0;
    return data.reduce((acc, c: any) => acc + c.total, 0);
  }, [stats]);

  const totalAdditions = useMemo(() => {
    const data = Array.isArray(stats) ? stats : stats?.data;
    if (!data || !Array.isArray(data)) return 0;
    return data.reduce((acc, c: any) => acc + (c.weeks?.reduce((wAcc: number, w: any) => wAcc + (w.a || 0), 0) || 0), 0);
  }, [stats]);

  const totalDeletions = useMemo(() => {
    const data = Array.isArray(stats) ? stats : stats?.data;
    if (!data || !Array.isArray(data)) return 0;
    return data.reduce((acc, c: any) => acc + (c.weeks?.reduce((wAcc: number, w: any) => wAcc + (w.d || 0), 0) || 0), 0);
  }, [stats]);

  const totalContributors = useMemo(() => {
    const data = Array.isArray(stats) ? stats : stats?.data;
    if (!data || !Array.isArray(data)) return 0;
    return data.length;
  }, [stats]);

  const isActuallyLoading = isLoading || (stats === null && !isError);
  const isHighReliabilityData = stats && !Array.isArray(stats) && stats.meta?.reliable;

  if (isActuallyLoading) {
    return (
      <Card className="border-none shadow-none bg-transparent">
        <CardContent className="flex flex-col items-center justify-center p-20 text-center">
          <div className="relative mb-6">
            <div className="h-20 w-20 rounded-full border-t-4 border-primary animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Github className="text-primary h-8 w-8" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-foreground">
            {retryCount > 40 ? "Generating Statistical Fallback" : "Analyzing Repository Statistics"}
          </h3>
          <p className="text-muted-foreground max-w-md mx-auto mt-4 text-lg">
            {retryCount > 40 
              ? "GitHub is taking longer than expected. We are generating a contribution summary from recent commits..."
              : "GitHub is currently compiling the statistics for this repository. This may take a few moments..."}
          </p>
          <div className="mt-8 flex items-center gap-2 text-primary font-medium">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>{retryCount > 40 ? "Finalizing..." : `Analyzing... (Attempt ${retryCount}/40)`}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="border-destructive/20 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <Badge variant="destructive" className="mb-4">Error</Badge>
          <h3 className="text-lg font-bold">Failed to fetch statistics</h3>
          <p className="text-muted-foreground mt-2">
            {(error as any)?.message || "Internal server error occurred while fetching GitHub data."}
          </p>
          <Button variant="outline" className="mt-6" onClick={() => { setRetryCount(0); refetch(); }}>
            <RefreshCw size={14} className="mr-2" /> Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (stats === null || (Array.isArray(stats) && stats.length === 0)) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <BarChart3 size={48} className="text-muted-foreground mb-4 opacity-20" />
          <h3 className="text-lg font-bold">No stats available</h3>
          <p className="text-muted-foreground mt-2">Repository might be empty or statistics are still being calculated by GitHub.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card/40 border-primary/10 shadow-sm border border-border/50 hover:border-primary/30 transition-all duration-300">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">Contributors</p>
              <Users className="text-primary h-4 w-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight">{totalContributors}</div>
            <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1 font-medium">
              <TrendingUp className="h-3 w-3 text-green-500" /> Active authors
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/40 border-blue-500/10 shadow-sm border border-border/50 hover:border-blue-500/30 transition-all duration-300">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">Total Commits</p>
              <GitCommit className="text-blue-500 h-4 w-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight">{totalCommits}</div>
            <p className="text-[10px] text-muted-foreground mt-2 font-medium">Total development cycles</p>
          </CardContent>
        </Card>

        <Card className="bg-card/40 border-green-500/10 shadow-sm border border-border/50 hover:border-green-500/30 transition-all duration-300">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">Additions</p>
              <Plus className="text-green-500 h-4 w-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-green-500">
              {totalAdditions.toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 font-medium">Lines of code added</p>
          </CardContent>
        </Card>

        <Card className="bg-card/40 border-red-500/10 shadow-sm border border-border/50 hover:border-red-500/30 transition-all duration-300">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">Deletions</p>
              <Minus className="text-red-500 h-4 w-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-red-500">
              {totalDeletions.toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 font-medium">Lines of code removed</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 overflow-hidden border shadow-sm border-border/40 bg-card/30">
          <CardHeader className="border-b border-muted/20 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Activity className="text-primary h-5 w-5" /> Development Velocity
                </CardTitle>
                <CardDescription className="text-xs">Lines of code and commit activity over active weeks</CardDescription>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => refetch()} disabled={isRefetching}>
                <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-2 sm:p-6 h-[240px] sm:h-[450px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={aggregatedWeeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                   <linearGradient id="colorAdd" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#22c55e" stopOpacity={0.1}/>
                     <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                   </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                <XAxis 
                  dataKey="date" 
                  fontSize={10} 
                  tickFormatter={(val) => val.split(',')[0]}
                  stroke="hsl(var(--muted-foreground))"
                />
                <YAxis 
                  yAxisId="left" 
                  fontSize={10} 
                  stroke="hsl(var(--muted-foreground))" 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  fontSize={10} 
                  stroke="hsl(var(--muted-foreground))" 
                  tickLine={false} 
                  axisLine={false} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))', 
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                <Area 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="additions" 
                  name="Additions"
                  stroke="#22c55e" 
                  fill="url(#colorAdd)"
                  strokeWidth={2}
                />
                <Area 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="deletions" 
                  name="Deletions"
                  stroke="#ef4444" 
                  fill="transparent"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
                <Line 
                  yAxisId="right"
                  type="step" 
                  dataKey="commits" 
                  name="Commits"
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  dot={{ r: 3, fill: "hsl(var(--primary))", strokeWidth: 1, stroke: "hsl(var(--background))" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border shadow-sm border-border/40 bg-card/30">
          <CardHeader className="border-b border-muted/20 pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <TrendingUp className="text-blue-500 h-5 w-5" /> Top Contributors
            </CardTitle>
            <CardDescription className="text-xs">Contribution leaderboard by total commits. Global repository contributions (including external contributors).</CardDescription>
          </CardHeader>
          <CardContent className="p-2 sm:p-6 h-[260px] sm:h-[450px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={topContributors} margin={{ top: 5, right: 30, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--muted))" />
                <XAxis 
                  type="number" 
                  fontSize={10} 
                  stroke="hsl(var(--muted-foreground))" 
                  tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  fontSize={10} 
                  stroke="hsl(var(--muted-foreground))"
                  width={60}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted))', opacity: 0.1 }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))', 
                    borderRadius: '12px'
                  }}
                />
                <Bar 
                  dataKey="commits" 
                  name="Commits"
                  fill="hsl(var(--primary))" 
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Contributors Breakdown */}
      <Card className="overflow-hidden border shadow-sm border-border/40 bg-card/30">
        <CardHeader className="border-b border-muted/20">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <Users className="text-primary h-5 w-5" /> Contributor Breakdown
          </CardTitle>
          <CardDescription className="text-xs">Detailed contribution metrics per individual</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[300px]">Contributor</TableHead>
                <TableHead className="text-center">Commits</TableHead>
                <TableHead className="text-center">Additions</TableHead>
                <TableHead className="text-center">Deletions</TableHead>
                <TableHead className="text-right">Activity Bar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topContributors.map((c) => (
                <TableRow key={c.name} className="hover:bg-muted/30 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 border border-muted ring-1 ring-background">
                        <AvatarImage src={c.avatar} alt={c.name} />
                        <AvatarFallback>{c.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-foreground">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="font-mono bg-blue-500/5 text-blue-500">
                      {c.commits}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-green-500 font-mono font-bold">+{c.additions.toLocaleString()}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-red-500 font-mono font-bold">-{c.deletions.toLocaleString()}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1 h-3 w-32 ml-auto">
                      <div 
                        className="bg-green-500 rounded-l-full h-full" 
                        style={{ width: `${(c.additions / (c.additions + c.deletions || 1)) * 100}%` }} 
                      />
                      <div 
                        className="bg-red-500 rounded-r-full h-full" 
                        style={{ width: `${(c.deletions / (c.additions + c.deletions || 1)) * 100}%` }} 
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectContributorStats;
