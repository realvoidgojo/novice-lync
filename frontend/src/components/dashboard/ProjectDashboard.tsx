import { useState, useEffect, useMemo } from "react";
import { io } from "socket.io-client";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, LabelList
} from "recharts";
import { 
  Github, 
  Code, 
  Users, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Globe, 
  ArrowLeft,
  Link2,
  Star,
  MessageSquare,
  GitCommit,
  BarChart2,
  Edit,
  Trash2,
  Settings,
  ArrowRight,
  Plus,
  GitBranch,
  Layout,
  Activity
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import ProjectActivityFeed from "./project/ProjectActivityFeed";
import ProjectGitHubInsights from "./project/ProjectGitHubInsights";
import ProjectCommitHistory from "./project/ProjectCommitHistory";
import ProjectContributorStats from "./project/ProjectContributorStats";
import ProjectKanbanBoard from "./project/ProjectKanbanBoard";
import { CreateMilestoneDialog } from "./project/CreateMilestoneDialog";
import { CreateTaskDialog } from "./project/CreateTaskDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileUpload } from "@/components/shared/FileUpload";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ProjectDataForm } from "./project/ProjectDataForm";

const projectEditSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  name: z.string().optional(),
  description: z.string().min(10, "Description is required"),
  githubRepo: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  techStack: z.string().optional(),
  startDate: z.string().optional(),
  targetDeadline: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  documentation: z.string().optional()
});

const projectLinksSchema = z.object({
  githubRepo: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  documentation: z.string().optional()
});

// Project dashboard component
const ProjectDashboard = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isEditLinksOpen, setIsEditLinksOpen] = useState(false);
  const [showAllTech, setShowAllTech] = useState(false);
  const [editData, setEditData] = useState({
    githubRepo: "",
    website: "",
    documentation: ""
  });
  
  const { data: projectData, isLoading, error } = useQuery({
    queryKey: ['projectDetails', projectId],
    queryFn: async () => {
      return await api.get(`/dashboard/projects/${projectId}`);
    }
  });

  const { control: projectLinksControl, handleSubmit: handleLinksSubmit, reset: resetLinksForm } = useForm({
    resolver: zodResolver(projectLinksSchema),
    defaultValues: {
      githubRepo: "",
      website: "",
      documentation: ""
    }
  });

  const { control: editProjectControl, handleSubmit: handleEditProjectSubmit, reset: resetEditForm } = useForm({
    resolver: zodResolver(projectEditSchema),
    defaultValues: {
      title: "",
      name: "",
      description: "",
      githubRepo: "",
      techStack: "",
      startDate: "",
      targetDeadline: "",
      website: "",
      documentation: ""
    }
  });

  useEffect(() => {
    if (projectData) {
      setEditData({
        githubRepo: projectData.githubRepo || "",
        website: projectData.website || "",
        documentation: projectData.documentation || ""
      });
      
      resetEditForm({
        title: projectData.title || "",
        name: projectData.name || "",
        description: projectData.description || "",
        githubRepo: projectData.githubRepo || "",
        techStack: projectData.techStack || "",
        startDate: projectData.startDate ? new Date(projectData.startDate).toISOString().split('T')[0] : "",
        targetDeadline: projectData.targetDeadline ? new Date(projectData.targetDeadline).toISOString().split('T')[0] : "",
        website: projectData.website || "",
        documentation: projectData.documentation || ""
      });
    }
  }, [projectData, resetEditForm]);

  useEffect(() => {
    if (!user?.id || !projectId) return;

    const baseUrl = import.meta.env.VITE_API_URL 
      ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') 
      : 'http://localhost:5000';

    const socket = io(baseUrl, {
      query: { userId: user.id },
      withCredentials: true,
    });

    socket.on('milestoneUpdated', (data) => {
      if (data.projectId === projectId) {
        console.log('[Socket] Project milestones updated, refreshing...');
        queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] });
        queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id, projectId, queryClient]);

  useEffect(() => {
    if (projectData) {
      resetLinksForm({
        githubRepo: projectData.githubRepo || "",
        website: projectData.website || "",
        documentation: projectData.documentation || ""
      });
    }
  }, [projectData, resetLinksForm]);

  const project = projectData ? { 
    ...projectData, 
    ...(projectData.analytics || {}),
    // Resolve deadline: prefer 'deadline', fallback to 'targetDeadline'
    targetDeadline: projectData.targetDeadline || null,
    // Transform Prisma relational objects into the flat arrays expected by the UI
    team: projectData.team,
    teamMembers: Array.isArray(projectData.team) 
      ? projectData.team.map((member: any) => ({
          ...member,
          name: member.name || member.fullName || "User"
        }))
      : (projectData.team?.members?.map((m: any) => ({
          ...m.user,
          name: m.user?.fullName || m.user?.name || "User",
          contribution: m.contribution || 0,
          role: m.role || "Developer"
        })) || []),
    activities: projectData.analytics?.activities || projectData.activities || [],
    milestones: projectData.analytics?.milestones || projectData.milestones || [],
    codeContribution: projectData.analytics?.codeContribution || projectData.codeContribution || [],
    weeklyActivity: projectData.analytics?.weeklyActivity || projectData.weeklyActivity || [],
    tasks: projectData.analytics?.tasks || projectData.tasks || [],
    progress: projectData.progress ?? (projectData.analytics?.progress || 0),
    status: projectData.status || 'Not Started',
  } : null;
  
  const isGithubAppConnected = !!user?.githubInstallationId || !!projectData?.team?.lead?.githubInstallationId;
  const projectRepository = project?.githubRepo;

  const { data: githubInsights } = useQuery({
    queryKey: ['githubInsights', projectRepository],
    queryFn: async () => await api.get(`/github/insights?repoUrl=${projectRepository}&projectId=${projectId}`),
    enabled: !!projectRepository && isGithubAppConnected,
    retry: false
  });

  const [githubStatsRetries, setGithubStatsRetries] = useState(0);
  
  const { data: githubStats, error: githubStatsError } = useQuery({
    queryKey: ['repoContributorStats', projectRepository, projectId],
    queryFn: async () => {
      try {
        const response = await api.raw.get(`/github/stats?repoUrl=${projectRepository}&projectId=${projectId}`);
        if (response.status === 202) return null;
        return response.data;
      } catch (err) {
        throw err;
      }
    },
    enabled: !!projectRepository && isGithubAppConnected,
    refetchInterval: (query) => {
      const shouldPoll = query.state.data === null && !query.state.error;
      if (shouldPoll && githubStatsRetries < 15) {
        setGithubStatsRetries(prev => prev + 1);
        return 3000;
      }
      return false;
    },
    retry: 3
  });

  const isGithubPollingTimeout = githubStats === null && githubStatsRetries >= 15;

  const { data: recentCommits } = useQuery({
    queryKey: ['projectRecentCommits', projectRepository, projectId],
    queryFn: async () => {
      const params = new URLSearchParams({ 
        repoUrl: projectRepository || "",
        projectId: projectId as string
      });
      params.append("per_page", "5");
      return api.get(`/github/commits?${params.toString()}`);
    },
    enabled: !!projectRepository && isGithubAppConnected,
  });

  const updateProjectMutation = useMutation({
    mutationFn: (data: any) => api.patch(`/dashboard/projects/${projectId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
      toast.success("Project updated successfully!");
      setIsEditLinksOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to update project.");
    }
  });

  const onUpdateProject = (data: any) => {
    updateProjectMutation.mutate(data);
  };

  const { data: milestones = [], isLoading: loadingMilestones } = useQuery({
    queryKey: ['project-milestones', projectId],
    queryFn: async () => await api.get(`/projects/${projectId}/milestones`)
  });

  const toggleMilestoneMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/milestones/${id}/toggle`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] })
  });

  const toggleSubMilestoneMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/submilestones/${id}/toggle`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] })
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/milestones/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] });
      toast.success("Milestone deleted");
    }
  });

  // Calculate dynamic progress
  const totalSubTasks = milestones.reduce((acc: number, m: any) => acc + (m.subTasks?.length || 0), 0);
  const completedSubTasks = milestones.reduce((acc: number, m: any) => 
    acc + (m.subTasks?.filter((st: any) => st.isCompleted).length || 0), 0);
  
  const dynamicProgress = totalSubTasks > 0 
    ? Math.round((completedSubTasks / totalSubTasks) * 100)
    : milestones.length > 0
      ? Math.round((milestones.filter((m: any) => m.isCompleted).length / milestones.length) * 100)
      : 0;

  const timelineData = milestones.map((m: any, idx: number) => {
    const completedBefore = milestones.slice(0, idx + 1).filter((ms: any) => ms.isCompleted).length;
    return {
      date: format(new Date(m.targetDate), "MMM d"),
      progress: Math.round((completedBefore / milestones.length) * 100),
      title: m.title
    };
  });

  // Calculate tech stack from github language data if available
  const techStack = useMemo(() => {
    if (githubInsights?.languages) {
      return Object.keys(githubInsights.languages);
    }
    return project?.requiredRoles || [];
  }, [githubInsights, project?.requiredRoles]);

  const teamMembersList = project?.teamMembers || [];

  const codeContributionData = useMemo(() => {
    if (githubStats?.contributors) {
      return githubStats.contributors.map((c: any) => ({
        name: c.author.login,
        additions: c.weeks.reduce((acc: number, w: any) => acc + w.a, 0),
        deletions: c.weeks.reduce((acc: number, w: any) => acc + w.d, 0),
        commits: c.total
      })).sort((a: any, b: any) => b.commits - a.commits).slice(0, 5);
    }
    return project?.analytics?.codeContribution || projectData?.codeContribution || [];
  }, [githubStats, projectData, project?.analytics]);

  const updateMilestonesMutation = useMutation({
    mutationFn: (data: { milestones: any[], progress?: number }) => api.patch(`/dashboard/projects/${projectId}/milestones`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
      toast.success("Milestones updated");
    },
    onError: (error: any) => {
      toast.error(`Milestone Update Error: ${error.message}`);
    }
  });

  const updateTasksMutation = useMutation({
    mutationFn: (data: { tasks: any[] }) => api.patch(`/dashboard/projects/${projectId}/tasks`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
      toast.success("Tasks updated");
    },
    onError: (error: any) => {
      toast.error(`Task Update Error: ${error.message}`);
    }
  });

  const teamContribution = useMemo(() => {
    if (githubStats?.contributors) {
      return githubStats.contributors.map((c: any) => ({
        name: c.author.login,
        contribution: c.total
      })).sort((a: any, b: any) => b.contribution - a.contribution);
    }
    
    return teamMembersList.map((m: any) => ({
      name: m.name,
      contribution: m.contribution
    }));
  }, [githubStats, teamMembersList]);

  const handleTaskSave = (savedTask: any) => {
    const currentTasks = project?.tasks || [];
    let updatedTasks;
    
    if (currentTasks.find((t: any) => t.id === savedTask.id)) {
      updatedTasks = currentTasks.map((t: any) => t.id === savedTask.id ? savedTask : t);
    } else {
      updatedTasks = [...currentTasks, savedTask];
    }
    
    updateTasksMutation.mutate({ tasks: updatedTasks });
  };

  const handleTaskDelete = (taskId: string) => {
    const currentTasks = project?.tasks || [];
    const updatedTasks = currentTasks.filter((t: any) => t.id !== taskId);
    updateTasksMutation.mutate({ tasks: updatedTasks });
  };

  if (isLoading || !project) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-primary font-semibold">Loading project...</div>
      </div>
    );
  }
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const calculateDaysLeft = (deadline: string) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const timeDiff = deadlineDate.getTime() - today.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24));
  };
  
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed": return "bg-green-500";
      case "In Progress": return "bg-blue-500";
      case "Not Started": return "bg-gray-400";
      default: return "bg-blue-500";
    }
  };

  const isLead = user?.id === project.team.leadId;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <Button 
          variant="ghost" 
          className="w-fit flex items-center gap-1"
          onClick={() => navigate("/dashboard/projects")}
        >
          <ArrowLeft size={16} />
          Back to Projects
        </Button>
        
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
              {project.name && (
                <Badge variant="outline" className="bg-muted text-muted-foreground border-muted font-medium">
                  {project.name}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-2 max-w-3xl line-clamp-3 leading-relaxed">
              {project.description}
            </p>
          </div>

          {isLead && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-10 w-10 shrink-0">
                  <Settings size={18} />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
                <DialogHeader className="p-6 pb-2">
                  <DialogTitle className="text-2xl font-bold">Project Settings</DialogTitle>
                  <DialogDescription>Update your project details and timeline.</DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto px-8 py-4 border-y border-muted/30">
                  <ProjectDataForm 
                    control={editProjectControl} 
                    teams={[]} // Not needed for edit
                    isEdit={true}
                  />
                </div>
                <DialogFooter className="p-6 pt-4 bg-muted/20">
                  <Button 
                    onClick={handleEditProjectSubmit(
                      onUpdateProject,
                      (errors) => {
                        console.error("Validation Errors:", errors);
                        toast.error("Please fix the errors in the form before saving.");
                      }
                    )}
                    disabled={updateProjectMutation.isPending}
                  >
                    {updateProjectMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            {project.targetDeadline ? (
              <>
                <div className="text-2xl font-bold">
                  {calculateDaysLeft(project.targetDeadline)} days left
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {project.startDate ? formatDate(project.startDate) : 'TBD'} → {formatDate(project.targetDeadline)}
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground italic">No deadline set</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team Size</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{project.teamMembers.length} members</div>
            <div className="flex -space-x-2 mt-2">
              {project.teamMembers.map((member: any) => (
                <Avatar key={member.id} className="h-8 w-8 border-2 border-background">
                  <AvatarImage src={member.avatar} alt={member.name} />
                  <AvatarFallback>{(member.name || "User").split(' ').map((n: string) => n[0]).join('').toUpperCase()}</AvatarFallback>
                </Avatar>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tech Stack</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{techStack.length} technologies</div>
            <div className="flex flex-wrap gap-1 mt-2">
              {(showAllTech ? techStack : techStack.slice(0, 3)).map((tech: string, i: number) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
              {techStack.length > 3 && (
                <Badge 
                  variant="outline" 
                  className="text-xs cursor-pointer hover:bg-primary/10 transition-colors"
                  onClick={() => setShowAllTech(!showAllTech)}
                >
                  {showAllTech ? "show less" : `+${techStack.length - 3} more`}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="overview" className="mt-6">
        <div className="w-full overflow-x-auto no-scrollbar mb-4">
          <TabsList className="inline-flex w-max min-w-full justify-start md:justify-center p-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="milestones">Milestones</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
            <TabsTrigger value="tasks">Tasks (Kanban)</TabsTrigger>
            <TabsTrigger value="github" className="flex items-center gap-1">
              <Github size={14} />
              <span>GitHub</span>
            </TabsTrigger>
            <TabsTrigger value="commits" className="flex items-center gap-1">
              <GitCommit size={14} />
              <span>Commits</span>
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-1">
              <BarChart2 size={14} />
              <span>Stats</span>
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="overview" className="space-y-6">
          <Card className="border-primary/10 bg-card/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="pb-0">
              <CardTitle className="text-lg font-bold">Project Progress</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="h-40 -mt-4">
                <ResponsiveContainer width="100%" height="100%" key={`progress-chart-${dynamicProgress}`}>
                  <BarChart
                    layout="vertical"
                    data={[{ name: project.name || project.title, progress: dynamicProgress, total: 100 }]}
                    margin={{ top: 20, right: 60, left: 120, bottom: 20 }}
                  >
                    <defs>
                      <linearGradient id="progressGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                      <filter id="glow">
                        <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                        <feMerge>
                          <feMergeNode in="coloredBlur"/>
                          <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                      </filter>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} strokeOpacity={0.05} />
                    <XAxis 
                      type="number" 
                      domain={[0, 100]} 
                      axisLine={false}
                      tickLine={false}
                      ticks={[0, 25, 50, 75, 100]}
                      tick={{ fill: '#4b5563', fontSize: 11 }}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      axisLine={false} 
                      tickLine={false}
                      width={100}
                      tick={{ fill: '#f3f4f6', fontSize: 13, fontWeight: 'bold' }}
                    />
                    <Tooltip 
                      cursor={{fill: 'rgba(255,255,255,0.02)'}}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-background/95 border border-primary/20 p-3 rounded-lg shadow-2xl backdrop-blur-xl">
                              <p className="text-sm font-bold text-white mb-1">{payload[0].payload.name}</p>
                              <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                                <p className="text-xs font-medium text-primary-foreground/80">{payload[0].value}% Complete</p>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    {/* Background Bar (Track) */}
                    <Bar 
                      dataKey="total" 
                      fill="rgba(255,255,255,0.03)" 
                      radius={[0, 10, 10, 0]} 
                      barSize={20}
                      isAnimationActive={false}
                    />
                    {/* Progress Bar */}
                    <Bar 
                      dataKey="progress" 
                      fill="url(#progressGradient)" 
                      radius={[0, 10, 10, 0]} 
                      barSize={20}
                      style={{ filter: 'url(#glow)' }}
                    >
                      <LabelList 
                        dataKey="progress"
                        position="right" 
                        fill="#06b6d4" 
                        fontSize={12} 
                        fontWeight="bold" 
                        offset={10}
                        formatter={(val: number) => `${val}%`}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <Card className="border-primary/20 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-lg">Project Links</CardTitle>
                  {isLead && (
                    <Dialog open={isEditLinksOpen} onOpenChange={setIsEditLinksOpen}>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                          <Edit size={16} />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Edit Project Links</DialogTitle>
                          <DialogDescription>Update your project's repository, website, and documentation.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>GitHub Repository</Label>
                            <Controller
                              name="githubRepo"
                              control={projectLinksControl}
                              render={({ field, fieldState }) => (
                                <div className="space-y-1">
                                  <Input {...field} placeholder="https://github.com/..." />
                                  {fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}
                                </div>
                              )}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Website URL</Label>
                            <Controller
                              name="website"
                              control={projectLinksControl}
                              render={({ field, fieldState }) => (
                                <div className="space-y-1">
                                  <Input {...field} placeholder="https://..." />
                                  {fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}
                                </div>
                              )}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Documentation (Upload)</Label>
                            <Controller
                              name="documentation"
                              control={projectLinksControl}
                              render={({ field }) => (
                                <FileUpload
                                  onUploadComplete={(url) => field.onChange(url)}
                                  onRemove={() => field.onChange("")}
                                  defaultValue={field.value}
                                />
                              )}
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setIsEditLinksOpen(false)}>Cancel</Button>
                          <Button onClick={handleLinksSubmit((data) => updateProjectMutation.mutate(data))}>Save Changes</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Github size={18} className="text-muted-foreground" />
                      <span className="text-sm font-medium">Repository</span>
                    </div>
                    {projectRepository ? (
                      <a href={projectRepository} target="_blank" rel="noreferrer" className="block text-xs text-primary hover:underline truncate pl-7">
                        {projectRepository.replace('https://', '')}
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground italic pl-7">Not set</span>
                    )}
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Globe size={18} className="text-muted-foreground" />
                      <span className="text-sm font-medium">Website</span>
                    </div>
                    {project.website ? (
                      <a href={project.website} target="_blank" rel="noreferrer" className="block text-xs text-primary hover:underline truncate pl-7">
                        {project.website.replace('https://', '')}
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground italic pl-7">Not set</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <FileText size={18} className="text-muted-foreground" />
                      <span className="text-sm font-medium">Documentation</span>
                    </div>
                    {project.documentation ? (
                      <a href={project.documentation} target="_blank" rel="noreferrer" className="block text-xs text-primary hover:underline truncate pl-7">
                        View Documentation
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground italic pl-7">Not set</span>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Tech Stack</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {techStack.length > 0 ? techStack.map((tech: string, index: number) => (
                      <Badge key={index} className="px-3 py-1 text-sm bg-muted/50">
                        {tech}
                      </Badge>
                    )) : (
                      <div className="text-sm text-muted-foreground italic">No programming languages detected</div>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Team Contribution</CardTitle>
                </CardHeader>
                <CardContent>
                  {isGithubPollingTimeout ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center p-4">
                      <Clock size={32} className="text-muted-foreground mb-2 opacity-50" />
                      <p className="text-sm text-muted-foreground">GitHub stats are taking longer than usual to prepare. Please check back later.</p>
                      <Button variant="outline" size="sm" className="mt-4" onClick={() => setGithubStatsRetries(0)}>Retry Now</Button>
                    </div>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart margin={{ left: 40, right: 40 }}>
                          <Pie
                            data={teamContribution}
                            dataKey="contribution"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={45}
                            outerRadius={65}
                            label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                            labelLine={true}
                          >
                            {teamContribution.map((_: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip 
                            formatter={(value) => githubStats ? `${value} commits` : `${value}%`}
                            contentStyle={{ 
                              backgroundColor: '#111827', 
                              border: '1px solid #374151', 
                              borderRadius: '8px',
                              padding: '8px 12px'
                            }}
                            itemStyle={{ color: '#f3f4f6', fontSize: '12px', fontWeight: 'bold' }}
                            labelStyle={{ color: '#9ca3af', fontSize: '10px', marginBottom: '4px' }}
                          />
                          <Legend iconSize={8} layout="horizontal" verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Project Milestone & Activity Feed</CardTitle>
                <CardDescription>Real-time updates from tasks, activities, and GitHub commits</CardDescription>
              </CardHeader>
              <CardContent>
                <ProjectActivityFeed 
                  activities={project.activities}
                  tasks={project.tasks}
                  commits={recentCommits || []}
                  repoUrl={projectRepository}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="milestones" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 border-primary/10 shadow-sm">
              <CardHeader className="border-b border-primary/5">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-bold">Project Roadmap</CardTitle>
                    <CardDescription>Execute your project strategy</CardDescription>
                  </div>
                  {isLead && <CreateMilestoneDialog projectId={projectId!} />}
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {milestones.length > 0 ? milestones.map((milestone: any) => (
                    <div key={milestone.id} className="group relative pl-6 pb-8 last:pb-0">
                      {/* Timeline Line */}
                      <div className="absolute left-[7px] top-2 bottom-0 w-[2px] bg-muted group-last:bg-transparent" />
                      
                      {/* Milestone Dot */}
                      <div className={cn(
                        "absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 bg-background z-10 transition-colors",
                        milestone.isCompleted ? "border-green-500 bg-green-500" : "border-amber-500"
                      )} />

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <h3 className={cn(
                              "font-bold text-sm transition-all",
                              milestone.isCompleted && "text-muted-foreground line-through opacity-70"
                            )}>
                              {milestone.title}
                            </h3>
                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                              <Calendar size={10} />
                              {format(new Date(milestone.targetDate), "MMM d, yyyy")}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Checkbox 
                              checked={milestone.isCompleted}
                              onCheckedChange={() => toggleMilestoneMutation.mutate(milestone.id)}
                              className="h-5 w-5 border-2"
                            />
                            {isLead && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => deleteMilestoneMutation.mutate(milestone.id)}
                              >
                                <Trash2 size={14} />
                              </Button>
                            )}
                          </div>
                        </div>

                        {milestone.subTasks && milestone.subTasks.length > 0 && (
                          <div className="bg-muted/30 rounded-lg p-3 space-y-2 border border-primary/5">
                            {milestone.subTasks.map((st: any) => (
                              <div key={st.id} className="flex items-center gap-3">
                                <Checkbox 
                                  id={`st-${st.id}`} 
                                  checked={st.isCompleted}
                                  onCheckedChange={() => toggleSubMilestoneMutation.mutate(st.id)}
                                  className="h-3.5 w-3.5"
                                />
                                <label 
                                  htmlFor={`st-${st.id}`} 
                                  className={cn(
                                    "text-xs cursor-pointer transition-all",
                                    st.isCompleted ? "text-muted-foreground line-through opacity-60" : "font-medium"
                                  )}
                                >
                                  {st.title}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-12">
                      <div className="bg-muted/30 rounded-full h-12 w-12 flex items-center justify-center mx-auto mb-3">
                        <Plus className="text-muted-foreground opacity-40" />
                      </div>
                      <p className="text-sm text-muted-foreground font-medium">No milestones defined yet.</p>
                      {isLead && <p className="text-xs text-muted-foreground/60 mt-1">Start by creating your first milestone.</p>}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            <Card className="lg:col-span-2 border-primary/10 shadow-sm">
              <CardHeader className="border-b border-primary/5">
                <CardTitle className="text-lg font-bold">Progress Trajectory</CardTitle>
                <CardDescription>Visualizing your path to completion</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[400px] lg:h-[500px]">
                  {milestones.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timelineData}>
                        <defs>
                          <linearGradient id="colorProgress" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#9ca3af" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false}
                          dy={10}
                        />
                        <YAxis 
                          stroke="#9ca3af" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false}
                          tickFormatter={(val) => `${val}%`}
                        />
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl shadow-2xl">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{payload[0].payload.date}</p>
                                  <p className="text-sm font-bold text-white mb-1">{payload[0].payload.title}</p>
                                  <p className="text-lg font-black text-blue-400">{payload[0].value}% Complete</p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="progress" 
                          stroke="#3b82f6" 
                          strokeWidth={4}
                          fillOpacity={1} 
                          fill="url(#colorProgress)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center opacity-40">
                      <BarChart2 size={48} className="mb-4" />
                      <p className="font-medium">Trajectory will appear here once milestones are added.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        
        <TabsContent value="team" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Team Members</CardTitle>
                <CardDescription>People working on this project</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {teamMembersList.map((member: any) => (
                    <div key={member.id} className="flex items-start gap-4 pb-6 border-b last:border-0 last:pb-0">
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarImage src={member.avatar} alt={member.name} />
                        <AvatarFallback>{(member.name || "User").split(' ').map((n: string) => n[0]).join('').toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-base truncate">{member.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{member.role}</div>
                        <div className="flex items-center gap-1 mt-1">
                          <Star size={12} className="text-amber-400 shrink-0" />
                          <span className="text-xs">{member.contribution}% contrib.</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Code Contributions</CardTitle>
                <CardDescription>Lines of code added and deleted by members</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={codeContributionData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{fontSize: 12}} />
                      <YAxis tick={{fontSize: 12}} />
                      <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} />
                      <Legend />
                      <Bar dataKey="additions" fill="#4ade80" name="Additions" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="deletions" fill="#f87171" name="Deletions" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="commits" fill="#60a5fa" name="Commits" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="tasks" className="space-y-6">
          <ProjectKanbanBoard 
            tasks={project.tasks}
            onTaskUpdate={handleTaskSave}
            onTaskDelete={handleTaskDelete}
            teamMembers={teamMembersList}
          />
        </TabsContent>
        
        
        <TabsContent value="github" className="space-y-6">
          <ProjectGitHubInsights 
            projectId={project.id as string} 
            projectRepository={projectRepository} 
            isGithubAppConnected={isGithubAppConnected} 
          />
        </TabsContent>
        
        <TabsContent value="commits" className="space-y-6">
          <ProjectCommitHistory 
            projectId={project.id as string} 
            repoUrl={projectRepository} 
          />
        </TabsContent>
        
        <TabsContent value="stats" className="space-y-6">
          <ProjectContributorStats 
            projectId={project.id as string} 
            repoUrl={projectRepository} 
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProjectDashboard;
