import { useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Github, Clock, Settings, Trash2, FolderKanban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ProjectDataForm } from "./project/ProjectDataForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { useForm, Controller } from "react-hook-form";
import { FileUpload } from "@/components/shared/FileUpload";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";

const projectSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  name: z.string().min(3, "Name must be at least 3 characters"),
  description: z.string().min(10, "Description is required"),
  githubRepo: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  teamId: z.string().min(1, "Please select a team"),
  techStack: z.string().optional(),
  startDate: z.string().optional(),
  targetDeadline: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  documentation: z.string().optional()
});

const createProjectSchemaWithValidation = (teams: any[]) => projectSchema.superRefine((data, ctx) => {
  if (data.githubRepo && data.teamId) {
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
    const selectedTeam = teams.find(t => t.id === data.teamId);
    
    if (selectedTeam && selectedTeam.lead?.githubUsername) {
      if (repoOwner.toLowerCase() !== selectedTeam.lead.githubUsername.toLowerCase()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Repository owner must match the Team Lead's GitHub username (@${selectedTeam.lead.githubUsername}).`,
          path: ["githubRepo"]
        });
      }
    }
  }
});

const projectEditSchema = projectSchema.omit({ teamId: true });

const createEditProjectSchemaWithValidation = (leadUsername?: string) => projectEditSchema.superRefine((data, ctx) => {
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

const ProjectsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const studentId = queryParams.get('studentId');
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [isAcademicDialogOpen, setIsAcademicDialogOpen] = useState(false);
  const [isTempDialogOpen, setIsTempDialogOpen] = useState(false);

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['projects', studentId],
    queryFn: async () => {
      const url = studentId ? `/dashboard/projects?userId=${studentId}` : '/dashboard/projects';
      return await api.get(url);
    }
  });

  const { data: myTeams = [] } = useQuery({
    queryKey: ['myTeams'],
    queryFn: async () => await api.get('/dashboard/teams/mine')
  });

  const createProjectMutation = useMutation({
    mutationFn: (data: any) => api.post('/dashboard/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success("Project created successfully!");
      setIsAcademicDialogOpen(false);
      setIsTempDialogOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to create project.");
    }
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/dashboard/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success("Project deleted successfully!");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to delete project.");
    }
  });

  const academicResolver = useMemo(() => zodResolver(createProjectSchemaWithValidation(myTeams)), [myTeams]);
  const tempResolver = useMemo(() => zodResolver(createProjectSchemaWithValidation(myTeams)), [myTeams]);
  const editResolver = useMemo(() => {
    return (values: any, context: any, options: any) => {
      const project = projects.find((p: any) => p.id === editingProjectId);
      const leadUsername = project?.team?.lead?.githubUsername;
      return zodResolver(createEditProjectSchemaWithValidation(leadUsername))(values, context, options);
    };
  }, [projects, editingProjectId]);

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => api.patch(`/dashboard/projects/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success("Project updated successfully!");
      setEditingProjectId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to update project.");
    }
  });

  const academicProjects = projects.filter((p: any) => p.type === 'ACADEMIC');
  const tempProjects = projects.filter((p: any) => p.type === 'TEMPORARY');
  
  // Teams the current user leads
  const academicTeamsLed = myTeams.filter((t: any) => t.type === 'ACADEMIC' && t.leadId === currentUser?.id);
  const isAcceptedAcademicMember = myTeams.some((t: any) => t.type === 'ACADEMIC' && t.leadId !== currentUser?.id && t.members.find((m:any) => m.userId === currentUser?.id)?.status === 'ACCEPTED');

  // Academic teams that do NOT yet have a project (lead can create one for these)
  const academicProjectTeamIds = new Set(academicProjects.map((p: any) => p.teamId));
  const academicTeamsWithoutProject = academicTeamsLed.filter((t: any) => !academicProjectTeamIds.has(t.id));
  // Does the lead already have a project for every team they lead?
  const allAcademicTeamsHaveProject = academicTeamsLed.length > 0 && academicTeamsWithoutProject.length === 0;

  const tempTeamsLed = myTeams.filter((t: any) => t.type === 'TEMPORARY' && t.leadId === currentUser?.id);

  const { control: academicControl, handleSubmit: handleAcademicSubmit, reset: resetAcademic } = useForm({
    resolver: academicResolver,
    defaultValues: { title: "", name: "", description: "", githubRepo: "", teamId: "", techStack: "", startDate: "", targetDeadline: "", website: "", documentation: "" }
  });

  const { control: tempControl, handleSubmit: handleTempSubmit, reset: resetTemp } = useForm({
    resolver: tempResolver,
    defaultValues: { title: "", name: "", description: "", githubRepo: "", teamId: "", techStack: "", startDate: "", targetDeadline: "", website: "", documentation: "" }
  });

  const { control: editControl, handleSubmit: handleEditSubmit, reset: resetEdit } = useForm({
    resolver: editResolver,
    defaultValues: { title: "", name: "", description: "", githubRepo: "", techStack: "", startDate: "", targetDeadline: "", website: "", documentation: "" }
  });


  const onSubmitAcademic = (data: any) => {
    createProjectMutation.mutate({ ...data, type: 'ACADEMIC' });
  };

  const onSubmitTemp = (data: any) => {
    createProjectMutation.mutate({ ...data, type: 'TEMPORARY' });
  };

  const ProjectSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="animate-pulse border-border/50 bg-card/40 overflow-hidden flex flex-col h-full min-h-[280px]">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-start mb-8">
              <div className="h-6 w-32 bg-muted/70 rounded-full" />
              <div className="h-9 w-9 bg-muted/70 rounded-full" />
            </div>
            <div className="h-8 w-[90%] bg-muted/80 rounded-lg mb-4" />
            <div className="space-y-2">
              <div className="h-4 w-full bg-muted/40 rounded-md" />
              <div className="h-4 w-[85%] bg-muted/40 rounded-md" />
            </div>
          </CardHeader>
          <CardContent className="flex-1 py-6">
            <div className="flex gap-3">
              <div className="h-6 w-16 bg-muted/50 rounded-md" />
              <div className="h-6 w-20 bg-muted/50 rounded-md" />
              <div className="h-6 w-14 bg-muted/50 rounded-md" />
            </div>
          </CardContent>
          <CardFooter className="pt-6 border-t border-border/20 flex justify-between items-center bg-muted/5">
            <div className="h-5 w-40 bg-muted/40 rounded-md" />
            <div className="h-9 w-24 bg-muted/40 rounded-lg" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );

  const renderProjectCard = (project: any) => {
    const isLead = currentUser?.id === project.team.leadId;
    const isAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'INSTITUTION';
    let basePath = "/dashboard/projects";
    if (location.pathname.startsWith('/admin')) basePath = "/admin/projects";
    if (location.pathname.startsWith('/mentor')) basePath = "/mentor/projects";
    
    return (
      <Card key={project.id} className="group hover:shadow-xl hover:border-primary/30 transition-all duration-300 cursor-pointer overflow-hidden relative" onClick={() => navigate(`${basePath}/${project.id}`)}>
        {/* Hover Highlight */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        
        <CardHeader className="pb-2 relative z-10">
          <div className="flex justify-between items-start">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-2.5 py-0.5 font-bold tracking-wider text-[10px] uppercase">
              {project.team.name}
            </Badge>
            {(isLead || isAdmin) && (
              <div className="flex gap-1">
                <Dialog open={editingProjectId === project.id} onOpenChange={(open) => !open && setEditingProjectId(null)}>
                  <DialogTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-full text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProjectId(project.id);
                        resetEdit({
                          title: project.title,
                          name: project.name || "",
                          description: project.description,
                          githubRepo: project.githubRepo || "",
                          techStack: project.techStack || "",
                          startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : "",
                          targetDeadline: project.targetDeadline ? new Date(project.targetDeadline).toISOString().split('T')[0] : "",
                          website: project.website || "",
                          documentation: project.documentation || ""
                        });
                      }}
                    >
                      <Settings size={16} />
                    </Button>
                  </DialogTrigger>
                  <DialogContent 
                    className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0 overflow-hidden bg-background/95 border-primary/20 shadow-2xl border border-border/50"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DialogHeader className="p-6 pb-2">
                      <DialogTitle className="text-2xl font-bold tracking-tight">Edit Project Details</DialogTitle>
                      <DialogDescription className="text-muted-foreground/80">Modify your project identity and timeline.</DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto px-8 py-4 border-y border-muted/30 min-h-0 bg-background/30">
                      <form id={`edit-project-form-${project.id}`} onSubmit={handleEditSubmit((data) => updateProjectMutation.mutate({ id: project.id, data }))}>
                        <ProjectDataForm control={editControl} teams={[]} isEdit={true} />
                      </form>
                    </div>
                    <DialogFooter className="p-6 pt-4 bg-muted/20">
                      <Button 
                        type="submit" 
                        form={`edit-project-form-${project.id}`}
                        disabled={updateProjectMutation.isPending}
                        className="w-full sm:w-auto px-8 h-11 font-bold shadow-lg shadow-primary/20"
                      >
                        {updateProjectMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {(project.type === 'TEMPORARY' || isAdmin) && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors" onClick={(e) => e.stopPropagation()}>
                        <Trash2 size={16} />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete your
                          project and all associated data.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => deleteProjectMutation.mutate(project.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Delete Project
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            )}
          </div>
          <CardTitle className="mt-2 md:mt-4 text-lg md:text-xl font-bold tracking-tight group-hover:text-primary transition-colors">{project.title}</CardTitle>
          <CardDescription className="line-clamp-2 mt-1.5 md:mt-2 leading-relaxed text-muted-foreground/90 text-xs md:text-sm">{project.description}</CardDescription>
        </CardHeader>
        {project.techStack && project.techStack.split(',').some(t => t.trim() !== "") && (
          <CardContent className="relative z-10">
            <div className="flex flex-wrap gap-1.5 mt-4">
              {project.techStack.split(',')
                .map((tech: string) => tech.trim())
                .filter((tech: string) => tech !== "")
                .map((tech: string, i: number) => (
                  <Badge key={i} variant="secondary" className="text-[10px] px-2 py-0 font-medium bg-muted/50 border-border/50">
                    {tech}
                  </Badge>
                ))
              }
            </div>
          </CardContent>
        )}
        <CardFooter className="flex justify-between text-xs font-medium text-muted-foreground pt-4 border-t border-border/30 relative z-10 mt-2">
          {project.targetDeadline && (
            <div className="flex items-center gap-1.5">
              <Clock size={14} className="text-primary/60" />
              <span>Due: {new Date(project.targetDeadline).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
            </div>
          )}
          {project.githubRepo && (
            <a href={project.githubRepo} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-primary transition-colors py-1 px-2 bg-muted/30 rounded-md border border-border/50">
              <Github size={14} />
              <span>Repository</span>
            </a>
          )}
        </CardFooter>
      </Card>
    );
  };

  // The ProjectDataForm component is now used instead of this function
  const isAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'INSTITUTION';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6 bg-card/50 backdrop-blur-sm p-5 md:p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 md:h-10 md:w-10 rounded-lg md:rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary shrink-0">
              <FolderKanban size={20} className="md:w-6 md:h-6" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Project Management</h1>
          </div>
          <p className="text-muted-foreground text-xs md:text-sm font-medium ml-1">
            Manage your academic records, hackathon builds, and team progress
          </p>
        </div>
      </div>

      {currentUser?.role === 'MENTOR' || isAdmin ? (
        <div className="mt-6 space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight">
                {isAdmin ? "Institutional Projects Overview" : "Assigned Academic Projects"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isAdmin ? "Global view of all department academic projects." : "Monitor progress and activity for teams you mentor."}
              </p>
            </div>
            <Badge variant="outline" className="px-3 py-1 bg-primary/5 text-primary border-primary/20 font-bold uppercase tracking-widest text-[10px]">
              {isAdmin ? "Admin Access" : "Mentor Access"}
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingProjects ? (
              <ProjectSkeleton />
            ) : (
              academicProjects.map(project => renderProjectCard(project))
            )}
            {!loadingProjects && academicProjects.length === 0 && (
              <div className="col-span-full py-20 text-center bg-muted/10 rounded-xl border-2 border-dashed border-muted/30">
                <div className="bg-background shadow-inner p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 border border-muted/20">
                  <FolderKanban className="text-muted-foreground" size={24} />
                </div>
                <h3 className="text-lg font-bold">No Projects Yet</h3>
                <p className="text-muted-foreground max-w-xs mx-auto mt-2">
                  {isAdmin ? "No academic projects have been created in this department yet." : "Once teams assign you as their mentor, their academic projects will appear here."}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <Tabs defaultValue="academic" className="w-full">
          <TabsList className="bg-muted p-1 h-auto rounded-xl border border-border/50 flex w-full sm:w-max mb-2">
            <TabsTrigger 
              value="academic" 
              className="flex-1 sm:flex-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 sm:px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
            >
              Academic Projects
            </TabsTrigger>
            <TabsTrigger 
              value="temporary" 
              className="flex-1 sm:flex-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 sm:px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
            >
              Hackathon Projects
            </TabsTrigger>
          </TabsList>
          
          {/* Academic Projects */}
          <TabsContent value="academic" className="mt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <h2 className="text-xl font-semibold">Your Academic Projects</h2>
              
              {isAcceptedAcademicMember ? (
                <p className="text-xs sm:text-sm text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-md font-medium w-fit">Your Team Lead must create the Academic Project.</p>
              ) : allAcademicTeamsHaveProject ? (
                <p className="text-xs sm:text-sm text-green-500 bg-green-500/10 px-3 py-1.5 rounded-md font-medium w-fit">✓ Your academic team already has a project.</p>
              ) : (
                <Dialog open={isAcademicDialogOpen} onOpenChange={setIsAcademicDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      disabled={academicTeamsWithoutProject.length === 0}
                      onClick={() => { resetAcademic(); setIsAcademicDialogOpen(true); }}
                      className="w-full sm:w-auto"
                    >
                      Create Academic Project
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0 overflow-hidden bg-background/95 -md border-primary/20 shadow-md border border-border/50">
                    <DialogHeader className="p-6 pb-2">
                      <DialogTitle className="text-2xl font-bold tracking-tight">Create Academic Project</DialogTitle>
                      <DialogDescription className="text-muted-foreground/80">Link your academic project repository here.</DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto px-8 py-4 border-y border-muted/30 min-h-0 bg-background/30">
                      <form id="academic-project-form" onSubmit={handleAcademicSubmit(onSubmitAcademic)}>
                        <ProjectDataForm control={academicControl} teams={academicTeamsWithoutProject} />
                      </form>
                    </div>
                    <DialogFooter className="p-6 pt-4 bg-muted/20">
                      <Button 
                        type="submit" 
                        form="academic-project-form"
                        disabled={createProjectMutation.isPending}
                        className="w-full sm:w-auto px-8 h-11 font-bold"
                      >
                        {createProjectMutation.isPending ? "Creating..." : "Submit Project"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loadingProjects ? (
                <ProjectSkeleton />
              ) : (
                academicProjects.map(project => renderProjectCard(project))
              )}
              {!loadingProjects && academicProjects.length === 0 && (
                <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
                  <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                    <FolderKanban className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">No Academic Projects</h3>
                  <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                    Link your team's GitHub repository to start tracking metrics.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Temporary Projects */}
          <TabsContent value="temporary" className="mt-6 space-y-6">
             <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <h2 className="text-xl font-semibold">Your Hackathon Projects</h2>
              
              <Dialog open={isTempDialogOpen} onOpenChange={setIsTempDialogOpen}>
                <DialogTrigger asChild>
                  <Button disabled={tempTeamsLed.length === 0} onClick={() => {resetTemp(); setIsTempDialogOpen(true);}} className="w-full sm:w-auto">
                    Create Hackathon Project
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0 overflow-hidden bg-background/95 -md border-primary/20 shadow-md border border-border/50">
                  <DialogHeader className="p-6 pb-2">
                    <DialogTitle className="text-2xl font-bold tracking-tight">Create Hackathon Project</DialogTitle>
                    <DialogDescription className="text-muted-foreground/80">Link your temporary team's project here.</DialogDescription>
                  </DialogHeader>
                  <div className="flex-1 overflow-y-auto px-8 py-4 border-y border-muted/30 min-h-0 bg-background/30">
                    <form id="hackathon-project-form" onSubmit={handleTempSubmit(onSubmitTemp)}>
                      <ProjectDataForm control={tempControl} teams={tempTeamsLed} hideDocumentation={true} />
                    </form>
                  </div>
                  <DialogFooter className="p-6 pt-4 bg-muted/20">
                    <Button 
                      type="submit" 
                      form="hackathon-project-form"
                      disabled={createProjectMutation.isPending}
                      className="w-full sm:w-auto px-8 h-11 font-bold"
                    >
                      {createProjectMutation.isPending ? "Creating..." : "Submit Project"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loadingProjects ? (
                <ProjectSkeleton />
              ) : (
                tempProjects.map(project => renderProjectCard(project))
              )}
              {!loadingProjects && tempProjects.length === 0 && (
                <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
                  <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                    <FolderKanban className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">No Hackathon Projects</h3>
                  <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                    Link a repository to showcase your hackathon builds.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      )}

    </div>
  );
};

export default ProjectsPage;
