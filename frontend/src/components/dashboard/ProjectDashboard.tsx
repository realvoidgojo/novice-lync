import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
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
  ArrowRight
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import ProjectGitHubInsights from "./project/ProjectGitHubInsights";
import ProjectCommitHistory from "./project/ProjectCommitHistory";
import ProjectContributorStats from "./project/ProjectContributorStats";
import ProjectKanbanBoard from "./project/ProjectKanbanBoard";
import ProjectActivityFeed from "./project/ProjectActivityFeed";
import { useAuth } from "@/contexts/AuthContext";

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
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
    team: Array.isArray(projectData.team) 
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

  // Calculate tech stack from github language data if available
  const techStack = useMemo(() => {
    if (githubInsights?.languages) {
      return Object.keys(githubInsights.languages);
    }
    return project?.requiredRoles || [];
  }, [githubInsights, project?.requiredRoles]);

  // Calculate team contribution from github stats if available (pie chart)
  const teamContribution = useMemo(() => {
    if (!project?.team || !Array.isArray(project.team)) return [];
    
    return (project.team as any[]).map(member => {
      const githubUsername = member.githubUsername?.toLowerCase();
      const stats = Array.isArray(githubStats) 
        ? githubStats.find((s: any) => s.author?.login?.toLowerCase() === githubUsername)
        : null;
        
      return {
        name: member.githubUsername || member.name || member.fullName,
        contribution: stats?.total || 0,
        avatar: stats?.author?.avatar_url || member.avatar,
      };
    }).sort((a: any, b: any) => b.contribution - a.contribution);
  }, [githubStats, project?.team]);

  const teamMembersList = useMemo(() => {
     if (!project?.team || !Array.isArray(project.team)) return [];
     
     const totalCommitsAll = Array.isArray(githubStats) 
       ? githubStats.reduce((sum: number, c: any) => sum + (c.total || 0), 0)
       : 0;

     return (project.team as any[]).map((member: any, index: number) => {
       const githubUsername = member.githubUsername?.toLowerCase();
       const stats = Array.isArray(githubStats) 
         ? githubStats.find((s: any) => s.author?.login?.toLowerCase() === githubUsername)
         : null;
       
       const commitsCount = stats?.total || 0;

       return {
         id: member.id || String(index),
         name: member.name || member.fullName || member.githubUsername,
         role: member.role || "Contributor",
         contribution: totalCommitsAll > 0 ? Math.round((commitsCount / totalCommitsAll) * 100) : 0,
         commits: commitsCount,
         avatar: member.avatar || stats?.author?.avatar_url,
         profileUrl: stats?.author?.html_url || (member.githubUsername ? `https://github.com/${member.githubUsername}` : undefined)
       };
     }).sort((a: any, b: any) => b.commits - a.commits);
  }, [githubStats, project?.team]);

  const codeContributionData = useMemo(() => {
     if (githubStats && Array.isArray(githubStats) && githubStats.length > 0) {
       return githubStats.map((c: any) => {
         const additions = c.weeks?.reduce((sum: number, w: any) => sum + (w.a || 0), 0) || 0;
         const deletions = c.weeks?.reduce((sum: number, w: any) => sum + (w.d || 0), 0) || 0;
         
         return {
           name: c.author.login,
           additions,
           deletions,
           commits: c.total
         };
       }).sort((a: any, b: any) => b.commits - a.commits).slice(0, 5);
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

  const handleMilestoneCreate = (newMilestone: any) => {
    const currentMilestones = project?.milestones || [];
    const updatedMilestones = [...currentMilestones, newMilestone];
    const totalProgress = updatedMilestones.length > 0 ? Math.round(updatedMilestones.reduce((acc: number, m: any) => acc + m.progress, 0) / updatedMilestones.length) : project.progress;
    updateMilestonesMutation.mutate({ milestones: updatedMilestones, progress: totalProgress });
  };

  const handleSubMilestoneToggle = (milestoneId: string, subMilestoneId: string, completed: boolean) => {
    const currentMilestones = project?.milestones || [];
    const updatedMilestones = currentMilestones.map((m: any) => {
      if (m.id === milestoneId && m.subMilestones) {
        const updatedSubMilestones = m.subMilestones.map((sm: any) => sm.id === subMilestoneId ? { ...sm, completed } : sm);
        const completedCount = updatedSubMilestones.filter((sm: any) => sm.completed).length;
        const newProgress = Math.round((completedCount / updatedSubMilestones.length) * 100);
        return { ...m, subMilestones: updatedSubMilestones, progress: newProgress, completed: newProgress === 100 };
      }
      return m;
    });
    const totalProgress = updatedMilestones.length > 0 ? Math.round(updatedMilestones.reduce((acc: number, m: any) => acc + m.progress, 0) / updatedMilestones.length) : project.progress;
    updateMilestonesMutation.mutate({ milestones: updatedMilestones, progress: totalProgress });
  };

  const handleMilestoneToggle = (milestoneId: string, completed: boolean) => {
    const currentMilestones = project?.milestones || [];
    const updatedMilestones = currentMilestones.map((m: any) => {
      if (m.id === milestoneId && (!m.subMilestones || m.subMilestones.length === 0)) {
        return { ...m, completed, progress: completed ? 100 : 0 };
      }
      return m;
    });
    const totalProgress = updatedMilestones.length > 0 ? Math.round(updatedMilestones.reduce((acc: number, m: any) => acc + m.progress, 0) / updatedMilestones.length) : project.progress;
    updateMilestonesMutation.mutate({ milestones: updatedMilestones, progress: totalProgress });
  };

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
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{project.progress}%</div>
            <Progress value={project.progress} className="h-2 mt-2" />
          </CardContent>
        </Card>
        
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
            <div className="text-2xl font-bold">{project.team.length} members</div>
            <div className="flex -space-x-2 mt-2">
              {project.team.map((member: any) => (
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
              {techStack.slice(0, 3).map((tech: string, i: number) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
              {techStack.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{techStack.length - 3} more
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
            <Card className="lg:col-span-1">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Project Milestones</CardTitle>
                    <CardDescription>Track the progress of each milestone</CardDescription>
                  </div>
                  <CreateMilestoneDialog onMilestoneCreate={handleMilestoneCreate} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {project.milestones.map((milestone: any) => (
                    <div key={milestone.id} className="border-b pb-5 last:pb-0 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {milestone.completed ? (
                            <CheckCircle2 size={16} className="text-green-500" />
                          ) : (
                            <Clock size={16} className="text-amber-500" />
                          )}
                          <h3 className="font-medium text-sm truncate">{milestone.name}</h3>
                        </div>
                        <Badge variant={milestone.completed ? "default" : "outline"} className="text-[10px] h-5">
                          {milestone.completed ? "Done" : "Pending"}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                        <div>Due: {formatDate(milestone.deadline).split(',')[0]}</div>
                        <div>{milestone.progress}%</div>
                      </div>
                      
                      <Progress value={milestone.progress} className="h-1.5 mb-3" />
                      
                      {milestone.subMilestones && milestone.subMilestones.length > 0 && (
                        <div className="pl-4 border-l border-muted space-y-2 mt-2">
                          {milestone.subMilestones.map((sm: any) => (
                            <div key={sm.id} className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Checkbox 
                                  id={`sm-${sm.id}`} 
                                  checked={sm.completed}
                                  onCheckedChange={(checked) => handleSubMilestoneToggle(milestone.id, sm.id, checked === true)}
                                  className="h-3 w-3"
                                />
                                <label htmlFor={`sm-${sm.id}`} className={`text-xs ${sm.completed ? 'opacity-50 line-through' : ''}`}>
                                  {sm.name}
                                </label>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Milestone Timeline</CardTitle>
                <CardDescription>Visual timeline of milestone completion</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[400px] lg:h-[500px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={project.milestones.map((m: any) => ({
                        name: m.name,
                        progress: m.progress,
                        deadline: new Date(m.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      }))}
                      margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 11 }}
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                      />
                      <YAxis 
                        label={{ value: 'Progress (%)', angle: -90, position: 'insideLeft', fontSize: 12 }}
                        domain={[0, 100]}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip
                        formatter={(value) => [`${value}%`, 'Progress']}
                        labelFormatter={(label, payload) => {
                          if (payload && payload.length > 0) {
                            return `${label} (Due: ${payload[0].payload.deadline})`;
                          }
                          return label;
                        }}
                      />
                      <Bar dataKey="progress" fill="#0ea5e9" radius={[4, 4, 0, 0]} maxBarSize={50} />
                    </BarChart>
                  </ResponsiveContainer>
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
