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
  Activity,
  TrendingUp,
  CalendarClock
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
import ProjectTeamTab from "./project/ProjectTeamTab";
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
import ProjectWeeklyLogs from "./project/ProjectWeeklyLogs";

const createProjectEditSchema = (leadUsername?: string) => z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  name: z.string().optional(),
  description: z.string().min(10, "Description is required"),
  githubRepo: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  techStack: z.string().optional(),
  startDate: z.string().optional(),
  targetDeadline: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  documentation: z.string().optional()
}).superRefine((data, ctx) => {
  if (data.githubRepo && leadUsername) {
    const githubRegex = /^https?:\/\/(www\.)?github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)\/?$/;
    const match = data.githubRepo.match(githubRegex);
    
    if (!match) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid GitHub repository URL format",
        path: ["githubRepo"]
      });
      return;
    }

    const repoOwner = match[2];
    if (repoOwner.toLowerCase() !== leadUsername.toLowerCase()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Repository owner must match the Team Lead's GitHub username (@${leadUsername}).`,
        path: ["githubRepo"]
      });
    }
  }
});

const createProjectLinksSchema = (leadUsername?: string) => z.object({
  githubRepo: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  documentation: z.string().optional()
}).superRefine((data, ctx) => {
  if (data.githubRepo && leadUsername) {
    const githubRegex = /^https?:\/\/(www\.)?github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)\/?$/;
    const match = data.githubRepo.match(githubRegex);
    
    if (!match) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid GitHub repository URL format",
        path: ["githubRepo"]
      });
      return;
    }

    const repoOwner = match[2];
    if (repoOwner.toLowerCase() !== leadUsername.toLowerCase()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Repository owner must match the Team Lead's GitHub username (@${leadUsername}).`,
        path: ["githubRepo"]
      });
    }
  }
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

  const leadUsername = projectData?.team?.lead?.githubUsername;

  const { control: projectLinksControl, handleSubmit: handleLinksSubmit, reset: resetLinksForm } = useForm({
    resolver: (values, context, options) => zodResolver(createProjectLinksSchema(leadUsername))(values, context, options),
    defaultValues: {
      githubRepo: "",
      website: "",
      documentation: ""
    }
  });

  const { control: editProjectControl, handleSubmit: handleEditProjectSubmit, reset: resetEditForm } = useForm({
    resolver: (values, context, options) => zodResolver(createProjectEditSchema(leadUsername))(values, context, options),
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
      : import.meta.env.VITE_BACKEND || 'http://localhost:5000';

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

    socket.on('tasksUpdated', (data) => {
      if (data.projectId === projectId) {
        console.log('[Socket] Tasks updated by team member, refreshing...');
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
  
  const isGithubAppConnected = !!projectData?.team?.lead?.githubInstallationId;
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
      const fallbackParam = githubStatsRetries >= 40 ? '&fallback=true' : '';
      const response = await api.raw.get(`/github/stats?repoUrl=${projectRepository}&projectId=${projectId}${fallbackParam}`);
      
      if (response.status === 202) {
        setGithubStatsRetries(prev => prev + 1);
        return null;
      }
      
      if (response.status >= 400) {
        throw new Error(response.data?.message || `GitHub API error (${response.status})`);
      }
      return response.data;
    },
    enabled: !!projectRepository && isGithubAppConnected,
    refetchInterval: (query) => {
      // If we have data but it's still 'pending' full LOC details, poll every 10s
      const isPending = query.state.data?.meta?.pending;
      const hasData = (Array.isArray(query.state.data) ? query.state.data : query.state.data?.data)?.length > 0;
      
      if (isPending || !hasData) return 10000;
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
    onMutate: async (milestoneId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['project-milestones', projectId] });
      
      // Snapshot the previous value
      const previousMilestones = queryClient.getQueryData(['project-milestones', projectId]);
      
      // Optimistically update to the new value
      queryClient.setQueryData(['project-milestones', projectId], (old: any) => {
        if (!old) return old;
        return old.map((m: any) => 
          m.id === milestoneId ? { ...m, isCompleted: !m.isCompleted } : m
        );
      });
      
      return { previousMilestones };
    },
    onError: (err, milestoneId, context) => {
      // Rollback on error
      queryClient.setQueryData(['project-milestones', projectId], context?.previousMilestones);
      toast.error("Failed to update milestone");
    },
    onSettled: () => {
      // Refetch after error or success:
      queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
    }
  });

  const toggleSubMilestoneMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/submilestones/${id}/toggle`, {}),
    onMutate: async (subTaskId) => {
      await queryClient.cancelQueries({ queryKey: ['project-milestones', projectId] });
      const previousMilestones = queryClient.getQueryData(['project-milestones', projectId]);
      
      queryClient.setQueryData(['project-milestones', projectId], (old: any) => {
        if (!old) return old;
        return old.map((m: any) => ({
          ...m,
          subTasks: m.subTasks?.map((st: any) => 
            st.id === subTaskId ? { ...st, isCompleted: !st.isCompleted } : st
          )
        }));
      });
      
      return { previousMilestones };
    },
    onError: (err, subTaskId, context) => {
      queryClient.setQueryData(['project-milestones', projectId], context?.previousMilestones);
      toast.error("Failed to update sub-task");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
    }
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/milestones/${id}`),
    onMutate: async (milestoneId) => {
      await queryClient.cancelQueries({ queryKey: ['project-milestones', projectId] });
      const previousMilestones = queryClient.getQueryData(['project-milestones', projectId]);
      
      queryClient.setQueryData(['project-milestones', projectId], (old: any) => {
        if (!old) return old;
        return old.filter((m: any) => m.id !== milestoneId);
      });
      
      return { previousMilestones };
    },
    onError: (err, milestoneId, context) => {
      queryClient.setQueryData(['project-milestones', projectId], context?.previousMilestones);
      toast.error("Failed to delete milestone");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
    },
    onSuccess: () => {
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
    const data = Array.isArray(githubStats) ? githubStats : githubStats?.data;
    if (data && Array.isArray(data)) {
      return data.map((c: any) => ({
        name: c.author?.login || "Unknown",
        additions: c.weeks?.reduce((acc: number, w: any) => acc + (w.a || 0), 0) || 0,
        deletions: c.weeks?.reduce((acc: number, w: any) => acc + (w.d || 0), 0) || 0,
        commits: c.total || 0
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
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ['projectDetails', projectId] });
      const previousProject = queryClient.getQueryData(['projectDetails', projectId]);
      
      queryClient.setQueryData(['projectDetails', projectId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          analytics: {
            ...old.analytics,
            tasks: newData.tasks
          }
        };
      });
      
      return { previousProject };
    },
    onSuccess: () => {
      toast.success("Tasks updated");
    },
    onError: (err, newData, context) => {
      queryClient.setQueryData(['projectDetails', projectId], context?.previousProject);
      toast.error("Failed to update tasks");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
    }
  });

  const { data: teamStatsData } = useQuery({
    queryKey: ['project-team-stats', projectId],
    queryFn: async () => {
      const response = await api.raw.get(`/projects/${projectId}/team-stats`);
      if (response.status === 202) return null;
      return response.data;
    },
    refetchInterval: (query) => {
      return (query.state.data === null && !query.state.error) ? 3000 : false;
    },
    enabled: !!projectId,
    staleTime: 5 * 60 * 1000,
  });

  const teamContribution = useMemo(() => {
    if (teamStatsData?.members) {
      return teamStatsData.members.map((m: any) => ({
        name: m.name,
        percentage: m.contribPercentage,
        commits: m.commits
      })).sort((a: any, b: any) => b.percentage - a.percentage);
    }
    
    return teamMembersList.map((m: any) => ({
      name: m.name,
      percentage: m.contribution || 0,
      commits: 0
    }));
  }, [teamStatsData, teamMembersList]);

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
  const isMentor = user?.id === project.team.mentorId;
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'INSTITUTION';
  const isReadOnly = isMentor || isAdmin;
  
  const isTempProject = project.type === 'TEMPORARY';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <Button 
          variant="ghost" 
          className="w-fit flex items-center gap-1"
          onClick={() => {
            let backPath = "/dashboard/projects";
            if (location.pathname.startsWith('/admin')) backPath = "/admin/projects";
            if (location.pathname.startsWith('/mentor')) backPath = "/mentor/projects";
            navigate(backPath);
          }}
        >
          <ArrowLeft size={16} />
          Back to Projects
        </Button>
        
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex-1 space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter leading-[1.1] text-foreground">
                  {project.title}
                </h1>
                {project.name && (
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 font-bold uppercase tracking-widest text-[10px] px-3 py-1">
                    {project.name}
                  </Badge>
                )}
              </div>
              <p className="text-sm md:text-base text-muted-foreground max-w-4xl leading-relaxed">
                {project.description}
              </p>
            </div>
          </div>

          {(isLead && !isReadOnly) && (
            <div className="shrink-0">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon" className="h-12 w-12 rounded-xl bg-card/50 border-border/50 hover:border-primary/50 transition-all shadow-sm">
                    <Settings size={20} />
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
                    hideDocumentation={isTempProject}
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
          </div>
        )}
      </div>
    </div>

    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {/* Project Progress */}
        <Card className="bg-card/40 border-primary/10 -md shadow-sm border border-border/50 overflow-hidden group hover:border-primary/30 transition-all duration-300">
          <CardContent className="p-3 sm:p-5 flex flex-col items-center justify-between h-[180px] sm:h-[210px] relative">
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Progress</span>
            <div className="relative h-24 w-24 sm:h-32 sm:w-32 flex items-center justify-center my-1 sm:my-2">
               <svg className="h-full w-full transform -rotate-90 overflow-visible" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="circleGradientDetails" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
                <circle className="text-muted/10 stroke-current" strokeWidth="8" cx="50" cy="50" r="44" fill="transparent" />
                <circle
                  className="text-primary stroke-current transition-all duration-1000 ease-out"
                  strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 44}`}
                  strokeDashoffset={`${2 * Math.PI * 44 * (1 - dynamicProgress / 100)}`}
                  strokeLinecap="round"
                  cx="50"
                  cy="50"
                  r="44"
                  fill="transparent"
                  style={{ 
                    filter: 'shadow-sm(0 0 12px rgba(139, 92, 246, 0.5))', 
                    stroke: 'url(#circleGradientDetails)' 
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl sm:text-3xl font-black tracking-tighter text-foreground shadow-sm">
                  {dynamicProgress}%
                </span>
              </div>
            </div>
            <div className="text-[8px] sm:text-[9px] font-bold text-primary/80 bg-primary/5 px-2 sm:px-4 py-0.5 sm:py-1 rounded-full border border-primary/10 whitespace-nowrap">
              {milestones.filter((m: any) => m.isCompleted).length}/{milestones.length} Milestones
            </div>
          </CardContent>
        </Card>

        {/* Remaining Time */}
        <Card className="bg-card/40 border-primary/10 -md shadow-sm border border-border/50 group hover:border-primary/30 transition-all duration-300">
          <CardContent className="p-3 sm:p-5 flex flex-col items-center justify-between h-[180px] sm:h-[210px]">
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Remaining</span>
            <div className="flex flex-col items-center gap-0 sm:gap-1">
              <span className="text-4xl sm:text-6xl font-black tracking-tighter text-foreground shadow-sm">
                {project.targetDeadline ? calculateDaysLeft(project.targetDeadline) : "N/A"}
              </span>
              <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Days</span>
            </div>
            <div className="w-full bg-muted/30 rounded-full py-1.5 sm:py-2 border border-border/50 flex items-center justify-center gap-1.5 sm:gap-2">
              <Clock size={10} className="text-primary animate-pulse sm:h-3 sm:w-3" />
              <span className="text-[8px] sm:text-[9px] font-medium text-muted-foreground truncate px-1">
                {project.targetDeadline ? `Ends ${formatDate(project.targetDeadline).split(',')[0]}` : "No deadline"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Collaboration */}
        <Card className="bg-card/40 border-primary/10 -md shadow-sm border border-border/50 group hover:border-primary/30 transition-all duration-300">
          <CardContent className="p-3 sm:p-5 flex flex-col items-center justify-between h-[180px] sm:h-[210px]">
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Team</span>
            <div className="flex flex-col items-center gap-2 sm:gap-4">
              <div className="flex items-baseline gap-1">
                <span className="text-4xl sm:text-6xl font-black tracking-tighter text-foreground">{project.teamMembers.length}</span>
                <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Members</span>
              </div>
              <div className="flex -space-x-2 sm:-space-x-3 hover:space-x-1 transition-all duration-300">
                {project.teamMembers.slice(0, 4).map((member: any, i: number) => (
                  <Avatar key={i} className="h-7 w-7 sm:h-10 sm:w-10 border-2 border-background ring-1 sm:ring-2 ring-primary/20 transition-transform hover:scale-110 hover:z-10">
                    <AvatarImage src={member.avatar} />
                    <AvatarFallback className="bg-primary/10 text-[8px] sm:text-[10px] font-bold">{(member.name || "?")[0]}</AvatarFallback>
                  </Avatar>
                ))}
              </div>
            </div>
            <div className="text-[8px] sm:text-[10px] font-bold text-muted-foreground/80 flex items-center gap-1.5 sm:gap-2 bg-muted px-3 sm:px-4 py-1 sm:py-1.5 rounded-full">
              <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-green-500 animate-pulse" />
              {project.teamMembers.length} Active
            </div>
          </CardContent>
        </Card>

        {/* Tech Stack */}
        <Card className="bg-card/40 border-primary/10 -md shadow-sm border border-border/50 group hover:border-primary/30 transition-all duration-300">
          <CardContent className="p-3 sm:p-5 flex flex-col items-center justify-between h-[180px] sm:h-[210px]">
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Technology</span>
            <div className="flex flex-col items-center gap-2 sm:gap-4 w-full">
              <div className="flex items-baseline gap-1">
                <span className="text-4xl sm:text-6xl font-black tracking-tighter text-foreground">{techStack.length}</span>
                <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tech</span>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 max-h-[60px] overflow-hidden px-2">
                {(showAllTech ? techStack : techStack.slice(0, 3)).map((tech: string, i: number) => (
                  <Badge key={i} variant="secondary" className="bg-primary/10 text-primary border-primary/10 text-[9px] font-black uppercase px-2 py-0.5">
                    {tech}
                  </Badge>
                ))}
                {techStack.length > 3 && (
                  <Badge 
                    variant="outline" 
                    className="text-[9px] font-black text-muted-foreground border-muted-foreground/20 px-2 py-0.5 cursor-pointer"
                    onClick={() => setShowAllTech(!showAllTech)}
                  >
                    {showAllTech ? "LESS" : `+${techStack.length - 3} MORE`}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[10px] font-bold text-primary/70">
              <Code size={10} className="sm:h-3 sm:w-3" />
              <span>Auto-detected</span>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="overview" className="mt-8">
        <div className="w-full overflow-x-auto no-scrollbar mb-6">
          <TabsList className="bg-muted p-1 h-auto rounded-xl border border-border/50 flex w-max min-w-full justify-start md:justify-center">
            <TabsTrigger 
              value="overview" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
            >
              Overview
            </TabsTrigger>
            {(isAdmin || !isReadOnly) && (
              <TabsTrigger 
                value="milestones" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
              >
                Milestones
              </TabsTrigger>
            )}
            <TabsTrigger 
              value="team" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
            >
              Team
            </TabsTrigger>
            {!isReadOnly && (
              <TabsTrigger 
                value="tasks" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
              >
                Tasks (Kanban)
              </TabsTrigger>
            )}
            <TabsTrigger 
              value="github" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs flex items-center gap-2"
            >
              <Github size={14} />
              <span>GitHub</span>
            </TabsTrigger>
            <TabsTrigger 
              value="commits" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs flex items-center gap-2"
            >
              <GitCommit size={14} />
              <span>Commits</span>
            </TabsTrigger>
            <TabsTrigger 
              value="stats" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs flex items-center gap-2"
            >
              <BarChart2 size={14} />
              <span>Stats</span>
            </TabsTrigger>
            {project.type === 'ACADEMIC' && (
              <TabsTrigger 
                value="reviews" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2.5 rounded-lg transition-all font-semibold text-xs flex items-center gap-2"
              >
                <CalendarClock size={14} />
                <span>Mentor Reviews</span>
              </TabsTrigger>
            )}
          </TabsList>
        </div>
        
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Sidebar Info */}
            <div className="lg:col-span-3 space-y-4">
              <Card className="border-primary/10 bg-card/30 -md shadow-sm">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground/70 flex items-center gap-2">
                    <Link2 size={14} className="text-primary" />
                    Resources
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-3">
                  <div className="group">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Repository</span>
                    {projectRepository ? (
                      <a href={projectRepository} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-primary hover:text-primary/80 transition-colors truncate mt-0.5">
                        <Github size={12} />
                        {projectRepository.replace('https://github.com/', '')}
                      </a>
                    ) : (
                      <span className="block text-xs text-muted-foreground italic">Not linked</span>
                    )}
                  </div>
                  
                  <div className="group">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Live Preview</span>
                    {project.website ? (
                      <a href={project.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-primary hover:text-primary/80 transition-colors truncate mt-0.5">
                        <Globe size={12} />
                        {project.website.replace('https://', '')}
                      </a>
                    ) : (
                      <span className="block text-xs text-muted-foreground italic">Not set</span>
                    )}
                  </div>

                  {!isTempProject && (
                    <div className="group">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Documentation</span>
                      {project.documentation ? (
                        <a href={project.documentation} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-primary hover:text-primary/80 transition-colors truncate mt-0.5">
                          <FileText size={12} />
                          View Docs
                        </a>
                      ) : (
                        <span className="block text-xs text-muted-foreground italic">Not uploaded</span>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-primary/10 bg-card/30 -md shadow-sm">
                <CardHeader className="p-4 pb-0">
                  <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground/70 flex items-center gap-2">
                    <TrendingUp size={14} className="text-primary" />
                    Team Contribution
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="h-64">
                    {teamStatsData === null ? (
                      <div className="h-full w-full flex flex-col items-center justify-center space-y-2">
                        <div className="h-8 w-8 rounded-full border-t-2 border-primary animate-spin" />
                        <span className="text-[10px] font-bold text-muted-foreground animate-pulse">Gathering stats...</span>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart margin={{ bottom: 20 }}>
                          <Pie
                            data={teamContribution}
                            dataKey="percentage"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={45}
                            outerRadius={65}
                            label={({ percent }) => {
                              const val = percent * 100;
                              return val > 0 && val < 1 ? `${val.toFixed(1)}%` : `${val.toFixed(0)}%`;
                            }}
                            labelLine={true}
                            stroke="none"
                          >
                            {teamContribution.map((_: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip 
                            formatter={(value, name, props: any) => {
                              const commits = props.payload.commits;
                              return [
                                <div key={name} className="flex flex-col gap-1">
                                  <span className="text-white font-bold">{value}% overall impact</span>
                                  <span className="text-muted-foreground text-[10px]">{commits} total commits</span>
                                </div>,
                                null
                              ];
                            }}
                            contentStyle={{ 
                              backgroundColor: '#111827', 
                              border: '1px solid rgba(139, 92, 246, 0.2)', 
                              borderRadius: '8px',
                              padding: '8px 12px'
                            }}
                            itemStyle={{ color: '#f3f4f6', fontSize: '11px', fontWeight: 'bold' }}
                            labelStyle={{ color: '#9ca3af', fontSize: '10px' }}
                          />
                          <Legend iconSize={8} layout="horizontal" verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            {/* Main Feed Area */}
            <Card className="lg:col-span-9 border-primary/10 bg-card/30 -md">
              <CardHeader className="p-6 pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold flex items-center gap-2">
                      <Activity size={20} className="text-primary" />
                      Activity Feed
                    </CardTitle>
                    <CardDescription className="text-xs">Real-time updates from tasks and GitHub</CardDescription>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-bold border-primary/20 text-primary">LIVE SYNC</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6">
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
                  {isLead && !isReadOnly && <CreateMilestoneDialog projectId={projectId!} />}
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
                               onCheckedChange={() => !isReadOnly && toggleMilestoneMutation.mutate(milestone.id)}
                               disabled={isReadOnly}
                               className="h-5 w-5 border-2"
                             />
                             {(isLead && !isReadOnly) && (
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
                                   onCheckedChange={() => !isReadOnly && toggleSubMilestoneMutation.mutate(st.id)}
                                   disabled={isReadOnly}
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
                                <div className="bg-card border border-border/50 p-3 rounded-xl shadow-md">
                                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mb-1">{payload[0].payload.date}</p>
                                  <p className="text-sm font-bold text-foreground mb-1">{payload[0].payload.title}</p>
                                  <p className="text-lg font-bold text-primary">{payload[0].value}% Complete</p>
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
          <ProjectTeamTab 
            projectId={project.id} 
            repoUrl={projectRepository} 
          />
        </TabsContent>
        
        <TabsContent value="tasks" className="space-y-6">
           <ProjectKanbanBoard 
            tasks={project.tasks}
            onTaskUpdate={handleTaskSave}
            onTaskDelete={handleTaskDelete}
            teamMembers={teamMembersList}
            isReadOnly={isReadOnly}
          />
        </TabsContent>
        
        
        <TabsContent value="github" className="space-y-6">
          {isGithubAppConnected ? (
            <ProjectGitHubInsights 
              projectId={project.id as string} 
              projectRepository={projectRepository} 
              isGithubAppConnected={isGithubAppConnected} 
            />
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <Github size={48} className="text-muted-foreground mb-4 opacity-20" />
                <h3 className="text-lg font-bold">GitHub Not Connected</h3>
                <p className="text-muted-foreground mt-2 max-w-sm">
                  {isLead 
                    ? "Please connect your GitHub account in Settings to enable repository insights." 
                    : "The Team Lead needs to connect their GitHub account to enable repository insights for this project."}
                </p>
                {isLead && (
                  <Button variant="outline" className="mt-6" onClick={() => navigate('/dashboard/settings')}>
                    Connect GitHub
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="commits" className="space-y-6">
          {isGithubAppConnected ? (
            <ProjectCommitHistory 
              projectId={project.id as string} 
              repoUrl={projectRepository} 
            />
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <GitCommit size={48} className="text-muted-foreground mb-4 opacity-20" />
                <h3 className="text-lg font-bold">Commit History Unavailable</h3>
                <p className="text-muted-foreground mt-2 max-w-sm">
                  Commit history will be available once the Team Lead connects their GitHub account.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="stats" className="space-y-6">
          {isGithubAppConnected ? (
            <ProjectContributorStats 
              projectId={project.id as string} 
              repoUrl={projectRepository} 
            />
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <BarChart2 size={48} className="text-muted-foreground mb-4 opacity-20" />
                <h3 className="text-lg font-bold">Contributor Stats Unavailable</h3>
                <p className="text-muted-foreground mt-2 max-w-sm">
                  Detailed contributor statistics will be available once the Team Lead connects their GitHub account.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        {project.type === 'ACADEMIC' && (
          <TabsContent value="reviews" className="space-y-6">
            <ProjectWeeklyLogs projectId={project.id as string} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default ProjectDashboard;
