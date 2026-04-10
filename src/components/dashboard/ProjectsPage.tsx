
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ProjectProgressChart from "./ProjectProgressChart";
import { Check, Clock, Github, Code, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

// Mock projects data
const mockProjects = [
  {
    id: "proj-1",
    name: "Campus Navigator App",
    description: "A mobile application to help freshmen navigate the university campus and find resources.",
    progress: 75,
    status: "In Progress",
    role: "Developer",
    techStack: ["React Native", "Node.js", "MongoDB"],
    team: ["Alex Kim", "Jordan Lee", "Taylor Smith"],
    deadline: "2023-05-15",
    github: "https://github.com/campus-navigator"
  },
  {
    id: "proj-2",
    name: "AI Study Assistant",
    description: "An AI-powered tool that helps students organize study materials and prepare for exams.",
    progress: 40,
    status: "In Progress",
    role: "Project Manager",
    techStack: ["Python", "TensorFlow", "React"],
    team: ["Morgan Chen", "Jamie Wong", "Riley Johnson"],
    deadline: "2023-06-30",
    github: "https://github.com/ai-study-assistant"
  },
  {
    id: "proj-3",
    name: "Virtual Science Lab",
    description: "A virtual reality application that simulates laboratory experiments for remote learning.",
    progress: 90,
    status: "Nearly Complete",
    role: "UI Designer",
    techStack: ["Unity", "C#", "ThreeJS"],
    team: ["Casey Rivera", "Taylor Smith", "Alex Kim"],
    deadline: "2023-04-20",
    github: "https://github.com/virtual-science-lab"
  },
  {
    id: "proj-4",
    name: "Sustainable Campus",
    description: "An IoT network to monitor and reduce energy consumption across campus buildings.",
    progress: 20,
    status: "Just Started",
    role: "Hardware Engineer",
    techStack: ["Arduino", "Python", "MQTT", "React"],
    team: ["Jamie Wong", "Riley Johnson", "Morgan Chen"],
    deadline: "2023-08-10",
    github: "https://github.com/sustainable-campus"
  }
];

const ProjectsPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  
  const filteredProjects = mockProjects.filter(project => 
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.techStack.some(tech => tech.toLowerCase().includes(searchTerm.toLowerCase()))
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
