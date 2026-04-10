
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ProjectProgressChart from "./ProjectProgressChart";
import { Check, Clock, Github, Code, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

const ProjectsPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  
  const { data: dbProjects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get('/dashboard/projects');
      return response.map((p: any) => ({
        id: p.id,
        name: p.title,
        description: p.description,
        progress: Math.floor(Math.random() * 100),
        status: "In Progress",
        role: "Team Member",
        techStack: p.requiredRoles || [],
        team: p.team ? [p.team.name] : ["Unknown Team"],
        deadline: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
        github: "#"
      }));
    }
  });

  const filteredProjects = dbProjects.filter((project: any) => 
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.techStack.some((tech: string) => tech.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
        <Button className="flex items-center gap-1">
          <Plus size={18} /> New Project
        </Button>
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
                <Badge variant="outline" className={`${getStatusColor(project.status)} text-white`}>
                  {project.status}
                </Badge>
                <Badge variant="secondary">{project.role}</Badge>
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
        <ProjectProgressChart />
      </div>
    </div>
  );
};

export default ProjectsPage;
