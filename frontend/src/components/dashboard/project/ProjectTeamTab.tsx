import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, BarChart2, PieChart as PieChartIcon, Github, Info } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface TeamStatsMember {
  name: string;
  githubUsername: string;
  avatar: string;
  contribPercentage: number;
  additions: number;
  deletions: number;
  commits: number;
}

interface TeamStatsResponse {
  members: TeamStatsMember[];
}

interface ProjectTeamTabProps {
  projectId: string;
  repoUrl?: string;
}

const COLORS = ['#8b5cf6', '#06b6d4', '#4ade80', '#f59e0b', '#ef4444', '#ec4899'];

export function ProjectTeamTab({ projectId, repoUrl }: ProjectTeamTabProps) {
  const { data, isLoading, error } = useQuery<TeamStatsResponse>({
    queryKey: ['project-team-stats', projectId],
    queryFn: () => api.get(`/projects/${projectId}/team-stats`),
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start gap-4 pb-6 border-b last:border-0">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-80 w-full rounded-lg" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Failed to fetch team statistics. Please ensure the GitHub repository is correctly connected.
        </AlertDescription>
      </Alert>
    );
  }

  const members = data.members || [];
  const hasGithubData = members.some(m => m.commits > 0);

  return (
    <div className="space-y-6">
      {!repoUrl && (
        <Alert className="bg-amber-500/10 border-amber-500/20 text-amber-500">
          <Info className="h-4 w-4" />
          <AlertTitle>No Repository Linked</AlertTitle>
          <AlertDescription>
            Link a GitHub repository to see real-time code contributions and analytics.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Team Members List */}
        <Card className="lg:col-span-1 border-primary/10 bg-card/50 backdrop-blur-sm shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Github className="h-5 w-5 text-primary" />
              Team Members
            </CardTitle>
            <CardDescription>People working on this project</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-5">
              {members.map((member, index) => (
                <div key={index} className="flex items-start gap-4 pb-4 border-b border-primary/5 last:border-0 last:pb-0">
                  <Avatar className="h-10 w-10 shrink-0 border border-primary/10">
                    <AvatarImage src={member.avatar} alt={member.name} />
                    <AvatarFallback className="bg-muted text-xs font-bold text-muted-foreground uppercase">
                      {(member.name || "User").split(' ').map((n) => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate text-white">{member.name}</div>
                    <div className="text-[10px] text-muted-foreground truncate uppercase tracking-widest font-semibold">@{member.githubUsername || 'no-github'}</div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all duration-1000" 
                          style={{ width: `${member.contribPercentage}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-black text-primary w-8 text-right">{member.contribPercentage}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        {/* Charts Section */}
        <div className="lg:col-span-2 space-y-6">
          {/* Code Contributions Bar Chart */}
          <Card className="border-primary/10 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart2 className="h-5 w-5 text-primary" />
                Code Contributions
              </CardTitle>
              <CardDescription>Lines of code and commit activity per member</CardDescription>
            </CardHeader>
            <CardContent>
              {!hasGithubData ? (
                <div className="h-80 flex flex-col items-center justify-center text-center p-8 opacity-40">
                  <BarChart2 size={48} className="mb-4 text-muted-foreground" />
                  <p className="font-medium text-sm">Waiting for GitHub contribution data...</p>
                  <p className="text-[10px] text-muted-foreground mt-1 max-w-[200px]">Data will appear once team members push code to the repository.</p>
                </div>
              ) : (
                <div className="h-80 w-full pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={members}
                      margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                    >
                      <defs>
                        <linearGradient id="additionsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4ade80" stopOpacity={0.8}/>
                          <stop offset="100%" stopColor="#22c55e" stopOpacity={0.5}/>
                        </linearGradient>
                        <linearGradient id="deletionsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f87171" stopOpacity={0.8}/>
                          <stop offset="100%" stopColor="#ef4444" stopOpacity={0.5}/>
                        </linearGradient>
                        <linearGradient id="commitsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.8}/>
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.5}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.05} />
                      <XAxis 
                        dataKey="name" 
                        tick={{fontSize: 10, fill: '#9ca3af'}} 
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis 
                        tick={{fontSize: 10, fill: '#9ca3af'}} 
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.03)'}}
                        contentStyle={{ 
                          backgroundColor: 'rgba(17, 24, 39, 0.95)', 
                          border: '1px solid rgba(139, 92, 246, 0.2)', 
                          borderRadius: '12px',
                          backdropFilter: 'blur(10px)',
                          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
                        }}
                        itemStyle={{ fontSize: '11px', fontWeight: 'bold' }}
                      />
                      <Legend 
                        iconType="circle"
                        wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }}
                      />
                      <Bar dataKey="additions" fill="url(#additionsGradient)" name="Additions" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="deletions" fill="url(#deletionsGradient)" name="Deletions" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="commits" fill="url(#commitsGradient)" name="Commits" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Impact/Commit Share Pie Chart */}
          <Card className="border-primary/10 bg-card/50 backdrop-blur-sm shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <PieChartIcon className="h-5 w-5 text-primary" />
                Commit Share
              </CardTitle>
              <CardDescription>Relative impact of each member based on commit count</CardDescription>
            </CardHeader>
            <CardContent>
              {!hasGithubData ? (
                <div className="h-64 flex flex-col items-center justify-center opacity-30">
                  <PieChartIcon size={40} />
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={members}
                        dataKey="commits"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={5}
                        stroke="none"
                      >
                        {members.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(17, 24, 39, 0.95)', 
                          border: '1px solid rgba(139, 92, 246, 0.2)', 
                          borderRadius: '12px',
                          backdropFilter: 'blur(10px)'
                        }}
                        itemStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#fff' }}
                      />
                      <Legend iconType="circle" layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default ProjectTeamTab;
