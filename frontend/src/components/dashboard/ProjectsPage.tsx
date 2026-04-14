
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ProjectProgressChart from "./ProjectProgressChart";
import { Check, Clock, Github, Code, Plus, Search, Trash2, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from "sonner";

const ProjectsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: "", description: "", repository: "", techStack: "", startDate: "", deadline: "" });
  
  const { data: dbProjects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get('/dashboard/projects');
      return response.map((p: any) => ({
        id: p.id,
        name: p.title,
        description: p.description,
        progress: p.progress !== undefined ? p.progress : 0,
        status: p.status || "In Progress",
        role: "Team Member",
        techStack: p.requiredRoles || [],
        team: p.team ? [p.team.name] : ["Unknown Team"],
        deadline: p.deadline ? new Date(p.deadline).toISOString() : new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
        startDate: p.startDate ? new Date(p.startDate).toISOString() : new Date().toISOString(),
        github: p.repository || "#"
      }));
    }
  });

  const filteredProjects = dbProjects.filter((project: any) => 
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.techStack.some((tech: string) => tech.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  const createProjectMutation = useMutation({
    mutationFn: (data: any) => api.post('/dashboard/projects', data),
    onSuccess: (newProject) => {
      toast.success("Project created successfully!");
      setIsDialogOpen(false);
      setFormData({ title: "", description: "", repository: "", techStack: "", startDate: "", deadline: "" });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      // Optionally redirect straight to the new project dashboard:
      // navigate(`/dashboard/projects/${newProject.id}`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to create project");
    }
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (projectId: string) => api.delete(`/dashboard/projects/${projectId}`),
    onSuccess: () => {
      toast.success("Project removed successfully!");
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to remove project");
    }
  });

  const verifyConnectionMutation = useMutation({
    mutationFn: (repoUrl: string) => api.get(`/github/insights?repoUrl=${repoUrl}`),
    onSuccess: () => {
      toast.success("GitHub repository connection verified & synced!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to verify repository connection");
    }
  });

  const handleVerifyConnection = (e: React.MouseEvent, repoUrl?: string) => {
    e.stopPropagation();
    if (!repoUrl || repoUrl === "#") {
      toast.error("No repository linked to this project");
      return;
    }
    toast.info("Verifying project connection...");
    verifyConnectionMutation.mutate(repoUrl);
  };

  const handleDeleteProject = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    setProjectToDelete(projectId);
  };

  const confirmDelete = () => {
    if (projectToDelete) {
      deleteProjectMutation.mutate(projectToDelete);
      setProjectToDelete(null);
    }
  };

  const handleCreateProject = () => {
    if (!formData.title || !formData.description) {
      toast.error("Please fill in the title and description");
      return;
    }
    createProjectMutation.mutate(formData);
  };
  
  const navigateToProject = (projectId: string) => {
    navigate(`/dashboard/projects/${projectId}`);
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "In Progress": return "bg-blue-500";
      case "Nearly Complete": return "bg-green-500";
      case "Just Started": return "bg-amber-500";
      case "Completed": return "bg-gray-500";
      default: return "bg-gray-500";
    }
  };

  const chartData = filteredProjects.map((p: any) => ({
    name: p.name,
    completed: p.progress,
    remaining: 100 - p.progress
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-1">
              <Plus size={18} /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
              <DialogDescription>
                Start a new project. You can link your GitHub repository now or later.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Project Title</Label>
                <Input 
                  id="title" 
                  value={formData.title} 
                  onChange={(e) => setFormData({...formData, title: e.target.value})} 
                  placeholder="e.g. AI Study Buddy" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description" 
                  value={formData.description} 
                  onChange={(e) => setFormData({...formData, description: e.target.value})} 
                  placeholder="What is this project about?" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="repository">GitHub Repository URL (Optional)</Label>
                <Input 
                  id="repository" 
                  value={formData.repository} 
                  onChange={(e) => setFormData({...formData, repository: e.target.value})} 
                  placeholder="https://github.com/username/repo" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tech">Tech Stack (Optional)</Label>
                <Input 
                  id="tech" 
                  value={formData.techStack} 
                  onChange={(e) => setFormData({...formData, techStack: e.target.value})} 
                  placeholder="React, Node.js, Prisma (comma separated)" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input 
                    id="startDate" 
                    type="date"
                    value={formData.startDate} 
                    onChange={(e) => setFormData({...formData, startDate: e.target.value})} 
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="deadline">Target Deadline</Label>
                  <Input 
                    id="deadline" 
                    type="date"
                    value={formData.deadline} 
                    onChange={(e) => setFormData({...formData, deadline: e.target.value})} 
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateProject} disabled={createProjectMutation.isPending}>
                {createProjectMutation.isPending ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="flex mb-6">
        <div className="relative flex-grow">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects by name, description, or tech stack..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <Card 
            key={project.id} 
            className="hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => navigateToProject(project.id)}
          >
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex gap-2">
                  <Badge variant="outline" className={`${getStatusColor(project.status)} text-white`}>
                    {project.status}
                  </Badge>
                  <Badge variant="secondary">{project.role}</Badge>
                </div>
                <div className="flex gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-primary transition-colors"
                    onClick={(e) => handleVerifyConnection(e, project.github)}
                    disabled={verifyConnectionMutation.isPending}
                    title="Verify Connection"
                  >
                    <RefreshCw size={14} className={verifyConnectionMutation.isPending ? "animate-spin" : ""} />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors"
                    onClick={(e) => handleDeleteProject(e, project.id)}
                    disabled={deleteProjectMutation.isPending}
                    title="Remove Project"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
              <CardTitle className="mt-2">{project.name}</CardTitle>
              <CardDescription className="line-clamp-2">{project.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Progress</span>
                    <span>{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>
                
                <div className="flex flex-wrap gap-1">
                  {project.techStack.map((tech, index) => (
                    <Badge key={index} variant="outline" className="bg-muted/50">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock size={14} />
                <span>Due {new Date(project.deadline).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-1">
                <Github size={14} />
                <span>GitHub</span>
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
      
      <div className="mt-12">
        <h2 className="text-xl font-semibold mb-4">Project Progress Overview</h2>
        <ProjectProgressChart data={chartData} />
      </div>

      <AlertDialog open={!!projectToDelete} onOpenChange={(open) => !open && setProjectToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the project
              and its associated team data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteProjectMutation.isPending ? "Removing..." : "Remove Project"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProjectsPage;
