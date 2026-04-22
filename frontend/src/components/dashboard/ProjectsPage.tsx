import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Github, Clock, Settings, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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

const projectSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  name: z.string().min(3, "Name must be at least 3 characters"),
  description: z.string().min(10, "Description is required"),
  githubRepo: z.string().url("Must be a valid URL"),
  teamId: z.string().min(1, "Please select a team"),
  techStack: z.string().optional(),
  startDate: z.string().optional(),
  targetDeadline: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  documentation: z.string().optional()
});

const ProjectsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAcademicDialogOpen, setIsAcademicDialogOpen] = useState(false);
  const [isTempDialogOpen, setIsTempDialogOpen] = useState(false);

  useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const res = await api.get('/users/me');
      setCurrentUser(res);
      return res;
    }
  });

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => await api.get('/dashboard/projects')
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
    resolver: zodResolver(projectSchema),
    defaultValues: { title: "", name: "", description: "", githubRepo: "", teamId: "", techStack: "", startDate: "", targetDeadline: "", website: "", documentation: "" }
  });

  const { control: tempControl, handleSubmit: handleTempSubmit, reset: resetTemp } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: { title: "", name: "", description: "", githubRepo: "", teamId: "", techStack: "", startDate: "", targetDeadline: "", website: "", documentation: "" }
  });

  const onSubmitAcademic = (data: any) => {
    createProjectMutation.mutate({ ...data, type: 'ACADEMIC' });
  };

  const onSubmitTemp = (data: any) => {
    createProjectMutation.mutate({ ...data, type: 'TEMPORARY' });
  };

  const renderProjectCard = (project: any) => {
    const isLead = currentUser?.id === project.team.leadId;
    return (
      <Card key={project.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate(`/dashboard/projects/${project.id}`)}>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
              {project.team.name}
            </Badge>
            {isLead && (
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={(e) => e.stopPropagation()}>
                  <Settings size={16} />
                </Button>
                {project.type === 'TEMPORARY' && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={(e) => e.stopPropagation()}>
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
          <CardTitle className="mt-2 text-xl">{project.title}</CardTitle>
          <CardDescription className="line-clamp-2">{project.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1 mt-4">
            {project.techStack?.split(',').map((tech: string, i: number) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {tech.trim()}
              </Badge>
            ))}
          </div>
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground pt-4 border-t">
          {project.targetDeadline && (
            <div className="flex items-center gap-1">
              <Clock size={14} />
              <span>Due: {new Date(project.targetDeadline).toLocaleDateString()}</span>
            </div>
          )}
          {project.githubRepo && (
            <a href={project.githubRepo} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary transition-colors">
              <Github size={14} />
              <span>Repo</span>
            </a>
          )}
        </CardFooter>
      </Card>
    );
  };

  const renderProjectForm = (control: any, teams: any[], isAcademic: boolean) => (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label>Project Title</Label>
        <Controller name="title" control={control} render={({field, fieldState}) => (
          <div>
            <Input {...field} placeholder="e.g. Smart IoT Dashboard" />
            {fieldState.error && <span className="text-xs text-destructive">{fieldState.error.message}</span>}
          </div>
        )} />
      </div>
      <div className="grid gap-2">
        <Label>Project Name (Short)</Label>
        <Controller name="name" control={control} render={({field, fieldState}) => (
           <div>
             <Input {...field} placeholder="e.g. smart-iot" />
             {fieldState.error && <span className="text-xs text-destructive">{fieldState.error.message}</span>}
           </div>
        )} />
      </div>
      <div className="grid gap-2">
        <Label>Description</Label>
        <Controller name="description" control={control} render={({field, fieldState}) => (
           <div>
             <Textarea {...field} placeholder="Detailed description..." />
             {fieldState.error && <span className="text-xs text-destructive">{fieldState.error.message}</span>}
           </div>
        )} />
      </div>
      <div className="grid gap-2">
        <Label>GitHub Repository</Label>
        <Controller name="githubRepo" control={control} render={({field, fieldState}) => (
           <div>
             <Input {...field} placeholder="https://github.com/..." />
             {fieldState.error && <span className="text-xs text-destructive">{fieldState.error.message}</span>}
           </div>
        )} />
      </div>
      <div className="grid gap-2">
        <Label>Website Link (Optional)</Label>
        <Controller name="website" control={control} render={({field, fieldState}) => (
           <div>
             <Input {...field} placeholder="https://..." />
             {fieldState.error && <span className="text-xs text-destructive">{fieldState.error.message}</span>}
           </div>
        )} />
      </div>
      <div className="grid gap-2">
        <Label>Documentation (Upload)</Label>
        <Controller name="documentation" control={control} render={({field}) => (
           <FileUpload 
             onUploadComplete={(url) => field.onChange(url)}
             onRemove={() => field.onChange("")}
             defaultValue={field.value}
           />
        )} />
      </div>
      <div className="grid gap-2">
        <Label>Assign Team</Label>
        <Controller name="teamId" control={control} render={({field, fieldState}) => (
           <div>
             <Select onValueChange={field.onChange} value={field.value}>
               <SelectTrigger><SelectValue placeholder="Select team you lead" /></SelectTrigger>
               <SelectContent>
                 {teams.map((t: any) => (
                   <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                 ))}
               </SelectContent>
             </Select>
             {fieldState.error && <span className="text-xs text-destructive">{fieldState.error.message}</span>}
           </div>
        )} />
      </div>
      <div className="grid gap-2">
        <Label>Tech Stack (Optional)</Label>
        <Controller name="techStack" control={control} render={({field}) => (
           <Input {...field} placeholder="React, Node.js, etc." />
        )} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Start Date (Optional)</Label>
          <Controller name="startDate" control={control} render={({field}) => (
             <Input type="date" {...field} />
          )} />
        </div>
        <div className="grid gap-2">
          <Label>Target Deadline (Optional)</Label>
          <Controller name="targetDeadline" control={control} render={({field}) => (
             <Input type="date" {...field} />
          )} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">Manage your Academic and Hackathon projects.</p>
        </div>
      </div>

      <Tabs defaultValue="academic" className="w-full">
        <TabsList className="grid w-full sm:w-[400px] grid-cols-2">
          <TabsTrigger value="academic">Academic Projects</TabsTrigger>
          <TabsTrigger value="temporary">Hackathon / Temp Projects</TabsTrigger>
        </TabsList>
        
        {/* Academic Projects */}
        <TabsContent value="academic" className="mt-6 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Your Academic Projects</h2>
            
            {isAcceptedAcademicMember ? (
              <p className="text-sm text-amber-500 bg-amber-500/10 px-3 py-1 rounded-md font-medium">Your Team Lead must create the Academic Project.</p>
            ) : allAcademicTeamsHaveProject ? (
              <p className="text-sm text-green-500 bg-green-500/10 px-3 py-1 rounded-md font-medium">✓ Your academic team already has a project.</p>
            ) : (
              <Dialog open={isAcademicDialogOpen} onOpenChange={setIsAcademicDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    disabled={academicTeamsWithoutProject.length === 0}
                    onClick={() => { resetAcademic(); setIsAcademicDialogOpen(true); }}
                  >
                    Create Academic Project
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]">
                  <DialogHeader>
                    <DialogTitle>Create Academic Project</DialogTitle>
                    <DialogDescription>Link your academic project repository here.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAcademicSubmit(onSubmitAcademic)}>
                    {renderProjectForm(academicControl, academicTeamsWithoutProject, true)}
                    <DialogFooter>
                      <Button type="submit" disabled={createProjectMutation.isPending}>Submit</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {academicProjects.length > 0 ? academicProjects.map(renderProjectCard) : (
              <p className="text-muted-foreground col-span-full py-8 text-center border-2 border-dashed rounded-lg">No academic projects found.</p>
            )}
          </div>
        </TabsContent>

        {/* Temporary Projects */}
        <TabsContent value="temporary" className="mt-6 space-y-6">
           <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Your Hackathon Projects</h2>
            
            <Dialog open={isTempDialogOpen} onOpenChange={setIsTempDialogOpen}>
              <DialogTrigger asChild>
                <Button disabled={tempTeamsLed.length === 0} onClick={() => {resetTemp(); setIsTempDialogOpen(true);}}>
                  Create Hackathon Project
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Create Hackathon Project</DialogTitle>
                  <DialogDescription>Link your temporary team's project here.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleTempSubmit(onSubmitTemp)}>
                  {renderProjectForm(tempControl, tempTeamsLed, false)}
                  <DialogFooter>
                    <Button type="submit" disabled={createProjectMutation.isPending}>Submit</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tempProjects.length > 0 ? tempProjects.map(renderProjectCard) : (
              <p className="text-muted-foreground col-span-full py-8 text-center border-2 border-dashed rounded-lg">No hackathon projects found.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProjectsPage;
