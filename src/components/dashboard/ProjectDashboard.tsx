import { useState, useEffect } from "react";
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
  MessageSquare
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import ProjectCommunication from "./project/ProjectCommunication";

// Mock data for project details
const projectsData = {
  "proj-1": {
    id: "proj-1",
    name: "Campus Navigator App",
    description: "A mobile application to help freshmen navigate the university campus and find resources. The app includes interactive maps, classroom locators, event listings, and emergency contact information. Students can add custom points of interest and share them with friends.",
    status: "In Progress",
    progress: 75,
    startDate: "2023-01-15",
    deadline: "2023-05-15",
    repository: "https://github.com/campus-navigator",
    website: "https://campus-navigator.example.com",
    techStack: ["React Native", "Node.js", "MongoDB", "Express", "AWS", "Firebase"],
    team: [
      { id: "user-1", name: "Alex Kim", role: "Lead Developer", avatar: "/placeholder.svg", contribution: 40 },
      { id: "user-2", name: "Jordan Lee", role: "UI/UX Designer", avatar: "/placeholder.svg", contribution: 35 },
      { id: "user-3", name: "Taylor Smith", role: "Backend Developer", avatar: "/placeholder.svg", contribution: 25 }
    ],
    milestones: [
      { id: "ms-1", name: "Project Setup", deadline: "2023-01-30", completed: true, progress: 100 },
      { id: "ms-2", name: "UI Design", deadline: "2023-02-28", completed: true, progress: 100 },
      { id: "ms-3", name: "Core Functionality", deadline: "2023-03-30", completed: true, progress: 100 },
      { id: "ms-4", name: "Testing & Iteration", deadline: "2023-04-30", completed: false, progress: 60 },
      { id: "ms-5", name: "Deployment", deadline: "2023-05-15", completed: false, progress: 0 }
    ],
    activities: [
      { date: "2023-04-01", user: "Alex Kim", action: "Added location bookmarking feature" },
      { date: "2023-03-28", user: "Jordan Lee", action: "Completed UI for event listings" },
      { date: "2023-03-25", user: "Taylor Smith", action: "Fixed map rendering issues" },
      { date: "2023-03-22", user: "Alex Kim", action: "Optimized database queries" },
      { date: "2023-03-20", user: "Jordan Lee", action: "Updated color scheme per feedback" }
    ],
    codeContribution: [
      { name: "Alex Kim", additions: 12500, deletions: 3200, commits: 87 },
      { name: "Taylor Smith", additions: 8700, deletions: 2100, commits: 54 },
      { name: "Jordan Lee", additions: 5200, deletions: 1800, commits: 38 }
    ],
    weeklyActivity: [
      { week: "Week 1", commits: 12, issues: 5 },
      { week: "Week 2", commits: 18, issues: 8 },
      { week: "Week 3", commits: 24, issues: 6 },
      { week: "Week 4", commits: 16, issues: 4 },
      { week: "Week 5", commits: 22, issues: 7 },
      { week: "Week 6", commits: 28, issues: 5 },
      { week: "Week 7", commits: 20, issues: 3 },
      { week: "Week 8", commits: 15, issues: 2 }
    ],
    tasks: [
      { id: "task-1", name: "Implement user authentication", assignee: "Alex Kim", status: "Completed", priority: "High" },
      { id: "task-2", name: "Design home screen layout", assignee: "Jordan Lee", status: "Completed", priority: "Medium" },
      { id: "task-3", name: "Create map integration API", assignee: "Taylor Smith", status: "In Progress", priority: "High" },
      { id: "task-4", name: "Optimize app performance", assignee: "Alex Kim", status: "In Progress", priority: "Medium" },
      { id: "task-5", name: "Add notification system", assignee: "Unassigned", status: "Not Started", priority: "Low" }
    ]
  },
  "proj-2": {
    id: "proj-2",
    name: "AI Study Assistant",
    description: "An AI-powered tool that helps students organize study materials and prepare for exams.",
    status: "In Progress",
    progress: 40,
    startDate: "2023-02-15",
    deadline: "2023-06-30",
    repository: "https://github.com/ai-study-assistant",
    website: "https://ai-study-assistant.example.com",
    techStack: ["Python", "TensorFlow", "React", "FastAPI", "PostgreSQL", "Docker"],
    team: [
      { id: "user-4", name: "Morgan Chen", role: "Project Manager", avatar: "/placeholder.svg", contribution: 30 },
      { id: "user-5", name: "Jamie Wong", role: "Machine Learning Engineer", avatar: "/placeholder.svg", contribution: 45 },
      { id: "user-6", name: "Riley Johnson", role: "Frontend Developer", avatar: "/placeholder.svg", contribution: 25 }
    ],
    milestones: [
      { id: "ms-6", name: "Project Setup", deadline: "2023-02-28", completed: true, progress: 100 },
      { id: "ms-7", name: "Data Collection", deadline: "2023-03-30", completed: true, progress: 100 },
      { id: "ms-8", name: "ML Model Development", deadline: "2023-04-30", completed: false, progress: 70 },
      { id: "ms-9", name: "UI Implementation", deadline: "2023-05-30", completed: false, progress: 20 },
      { id: "ms-10", name: "Testing & Deployment", deadline: "2023-06-30", completed: false, progress: 0 }
    ],
    activities: [
      { date: "2023-04-02", user: "Jamie Wong", action: "Improved ML model accuracy" },
      { date: "2023-03-29", user: "Riley Johnson", action: "Added dashboard components" },
      { date: "2023-03-27", user: "Morgan Chen", action: "Updated project timeline" },
      { date: "2023-03-24", user: "Jamie Wong", action: "Completed data preprocessing" },
      { date: "2023-03-21", user: "Riley Johnson", action: "Fixed responsive layout issues" }
    ],
    codeContribution: [
      { name: "Jamie Wong", additions: 15800, deletions: 2900, commits: 92 },
      { name: "Riley Johnson", additions: 7400, deletions: 1500, commits: 47 },
      { name: "Morgan Chen", additions: 3200, deletions: 900, commits: 25 }
    ],
    weeklyActivity: [
      { week: "Week 1", commits: 15, issues: 7 },
      { week: "Week 2", commits: 21, issues: 9 },
      { week: "Week 3", commits: 18, issues: 5 },
      { week: "Week 4", commits: 24, issues: 8 },
      { week: "Week 5", commits: 19, issues: 6 },
      { week: "Week 6", commits: 22, issues: 4 },
      { week: "Week 7", commits: 17, issues: 5 },
      { week: "Week 8", commits: 14, issues: 3 }
    ],
    tasks: [
      { id: "task-6", name: "Collect training data", assignee: "Jamie Wong", status: "Completed", priority: "High" },
      { id: "task-7", name: "Create project roadmap", assignee: "Morgan Chen", status: "Completed", priority: "Medium" },
      { id: "task-8", name: "Develop ML algorithms", assignee: "Jamie Wong", status: "In Progress", priority: "High" },
      { id: "task-9", name: "Implement user dashboard", assignee: "Riley Johnson", status: "In Progress", priority: "Medium" },
      { id: "task-10", name: "Plan integration testing", assignee: "Morgan Chen", status: "Not Started", priority: "Low" }
    ]
  },
  "proj-3": {
    id: "proj-3",
    name: "Virtual Science Lab",
    description: "A virtual reality application that simulates laboratory experiments for remote learning.",
    status: "Nearly Complete",
    progress: 90,
    startDate: "2022-12-10",
    deadline: "2023-04-20",
    repository: "https://github.com/virtual-science-lab",
    website: "https://virtual-science-lab.example.com",
    techStack: ["Unity", "C#", "ThreeJS", "WebGL", "ASP.NET"],
    team: [
      { id: "user-7", name: "Casey Rivera", role: "VR Developer", avatar: "/placeholder.svg", contribution: 50 },
      { id: "user-3", name: "Taylor Smith", role: "3D Modeler", avatar: "/placeholder.svg", contribution: 30 },
      { id: "user-1", name: "Alex Kim", role: "Technical Advisor", avatar: "/placeholder.svg", contribution: 20 }
    ],
    milestones: [
      { id: "ms-11", name: "Project Setup", deadline: "2022-12-30", completed: true, progress: 100 },
      { id: "ms-12", name: "3D Asset Creation", deadline: "2023-01-30", completed: true, progress: 100 },
      { id: "ms-13", name: "VR Interactions", deadline: "2023-02-28", completed: true, progress: 100 },
      { id: "ms-14", name: "Experiment Simulations", deadline: "2023-03-30", completed: true, progress: 100 },
      { id: "ms-15", name: "Testing & Optimization", deadline: "2023-04-20", completed: false, progress: 80 }
    ],
    activities: [
      { date: "2023-04-05", user: "Casey Rivera", action: "Optimized rendering performance" },
      { date: "2023-04-03", user: "Taylor Smith", action: "Completed final 3D assets" },
      { date: "2023-03-31", user: "Alex Kim", action: "Reviewed simulation accuracy" },
      { date: "2023-03-28", user: "Casey Rivera", action: "Fixed collision detection issues" },
      { date: "2023-03-25", user: "Taylor Smith", action: "Updated laboratory equipment models" }
    ],
    codeContribution: [
      { name: "Casey Rivera", additions: 18600, deletions: 4200, commits: 115 },
      { name: "Taylor Smith", additions: 9500, deletions: 1800, commits: 72 },
      { name: "Alex Kim", additions: 3800, deletions: 900, commits: 29 }
    ],
    weeklyActivity: [
      { week: "Week 1", commits: 22, issues: 9 },
      { week: "Week 2", commits: 18, issues: 7 },
      { week: "Week 3", commits: 24, issues: 8 },
      { week: "Week 4", commits: 27, issues: 6 },
      { week: "Week 5", commits: 19, issues: 5 },
      { week: "Week 6", commits: 23, issues: 4 },
      { week: "Week 7", commits: 26, issues: 3 },
      { week: "Week 8", commits: 21, issues: 2 }
    ],
    tasks: [
      { id: "task-11", name: "Create lab environment", assignee: "Taylor Smith", status: "Completed", priority: "High" },
      { id: "task-12", name: "Implement VR controls", assignee: "Casey Rivera", status: "Completed", priority: "High" },
      { id: "task-13", name: "Design chemistry experiments", assignee: "Alex Kim", status: "Completed", priority: "Medium" },
      { id: "task-14", name: "Optimize for WebGL", assignee: "Casey Rivera", status: "Completed", priority: "Medium" },
      { id: "task-15", name: "Conduct user testing", assignee: "Taylor Smith", status: "In Progress", priority: "High" }
    ]
  },
  "proj-4": {
    id: "proj-4",
    name: "Sustainable Campus",
    description: "An IoT network to monitor and reduce energy consumption across campus buildings.",
    status: "Just Started",
    progress: 20,
    startDate: "2023-03-10",
    deadline: "2023-08-10",
    repository: "https://github.com/sustainable-campus",
    website: "https://sustainable-campus.example.com",
    techStack: ["Arduino", "Python", "MQTT", "React", "Grafana", "InfluxDB"],
    team: [
      { id: "user-5", name: "Jamie Wong", role: "Hardware Engineer", avatar: "/placeholder.svg", contribution: 45 },
      { id: "user-6", name: "Riley Johnson", role: "Software Developer", avatar: "/placeholder.svg", contribution: 30 },
      { id: "user-4", name: "Morgan Chen", role: "Data Analyst", avatar: "/placeholder.svg", contribution: 25 }
    ],
    milestones: [
      { id: "ms-16", name: "Project Setup", deadline: "2023-03-30", completed: true, progress: 100 },
      { id: "ms-17", name: "Sensor Network Design", deadline: "2023-04-30", completed: false, progress: 60 },
      { id: "ms-18", name: "Data Collection System", deadline: "2023-05-30", completed: false, progress: 20 },
      { id: "ms-19", name: "Dashboard Development", deadline: "2023-06-30", completed: false, progress: 0 },
      { id: "ms-20", name: "Testing & Deployment", deadline: "2023-08-10", completed: false, progress: 0 }
    ],
    activities: [
      { date: "2023-04-04", user: "Jamie Wong", action: "Set up initial sensor prototypes" },
      { date: "2023-04-01", user: "Riley Johnson", action: "Created data collection API" },
      { date: "2023-03-29", user: "Morgan Chen", action: "Designed database schema" },
      { date: "2023-03-26", user: "Jamie Wong", action: "Tested sensor accuracy" },
      { date: "2023-03-23", user: "Riley Johnson", action: "Set up development environment" }
    ],
    codeContribution: [
      { name: "Riley Johnson", additions: 5800, deletions: 900, commits: 37 },
      { name: "Morgan Chen", additions: 3200, deletions: 400, commits: 22 },
      { name: "Jamie Wong", additions: 2100, deletions: 300, commits: 18 }
    ],
    weeklyActivity: [
      { week: "Week 1", commits: 14, issues: 8 },
      { week: "Week 2", commits: 16, issues: 6 },
      { week: "Week 3", commits: 12, issues: 5 },
      { week: "Week 4", commits: 18, issues: 7 }
    ],
    tasks: [
      { id: "task-16", name: "Design sensor layout", assignee: "Jamie Wong", status: "Completed", priority: "High" },
      { id: "task-17", name: "Create API endpoints", assignee: "Riley Johnson", status: "In Progress", priority: "Medium" },
      { id: "task-18", name: "Set up InfluxDB", assignee: "Morgan Chen", status: "In Progress", priority: "Medium" },
      { id: "task-19", name: "Order sensor components", assignee: "Jamie Wong", status: "Completed", priority: "High" },
      { id: "task-20", name: "Plan dashboard UX", assignee: "Riley Johnson", status: "Not Started", priority: "Low" }
    ]
  }
};

// Project dashboard component
const ProjectDashboard = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<any | null>(null);
  
  useEffect(() => {
    if (projectId && projectsData[projectId as keyof typeof projectsData]) {
      setProject(projectsData[projectId as keyof typeof projectsData]);
    } else {
      navigate("/dashboard/projects");
    }
  }, [projectId, navigate]);
  
  if (!project) {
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
      day: 'numeric'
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
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
            <p className="text-muted-foreground mt-1 max-w-3xl">{project.description}</p>
          </div>
          <Badge variant="outline" className={`${getStatusColor(project.status)} text-white py-1 px-3`}>
            {project.status}
          </Badge>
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
            <div className="text-2xl font-bold">
              {calculateDaysLeft(project.deadline)} days left
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {formatDate(project.startDate)} - {formatDate(project.deadline)}
            </div>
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
                  <AvatarFallback>{member.name.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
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
            <div className="text-2xl font-bold">{project.techStack.length} technologies</div>
            <div className="flex flex-wrap gap-1 mt-2">
              {project.techStack.slice(0, 3).map((tech: string, i: number) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
              {project.techStack.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{project.techStack.length - 3} more
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="overview" className="mt-6">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="milestones">Milestones</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="communication" className="flex items-center gap-1">
            <MessageSquare size={14} />
            <span>Communication</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Project Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Github size={20} className="text-muted-foreground" />
                    <span>Repository</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-8" asChild>
                    <a href={project.repository} target="_blank" rel="noreferrer">
                      <Link2 size={14} className="mr-1" /> Open
                    </a>
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe size={20} className="text-muted-foreground" />
                    <span>Website</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-8" asChild>
                    <a href={project.website} target="_blank" rel="noreferrer">
                      <Link2 size={14} className="mr-1" /> Open
                    </a>
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText size={20} className="text-muted-foreground" />
                    <span>Documentation</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-8" disabled>
                    <Link2 size={14} className="mr-1" /> Open
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Recent Activities</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {project.activities.map((activity: any, index: number) => (
                    <div key={index} className="flex items-start gap-2 pb-4 border-b last:border-0 last:pb-0">
                      <div className="h-2 w-2 rounded-full bg-primary mt-2"></div>
                      <div className="flex-1">
                        <div className="font-medium">{activity.user}</div>
                        <div className="text-sm text-muted-foreground">{activity.action}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDate(activity.date)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tech Stack</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {project.techStack.map((tech: string, index: number) => (
                  <Badge key={index} className="px-3 py-1 text-sm bg-muted/50">
                    {tech}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team Contribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={project.team}
                      dataKey="contribution"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={120}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {project.team.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="milestones" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Project Milestones</CardTitle>
              <CardDescription>Track the progress of each milestone</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {project.milestones.map((milestone: any) => (
                  <div key={milestone.id} className="border-b pb-5 last:pb-0 last:border-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {milestone.completed ? (
                          <CheckCircle2 size={18} className="text-green-500" />
                        ) : (
                          <Clock size={18} className="text-amber-500" />
                        )}
                        <h3 className="font-medium">{milestone.name}</h3>
                      </div>
                      <Badge variant={milestone.completed ? "default" : "outline"}>
                        {milestone.completed ? "Completed" : "In progress"}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                      <div>Deadline: {formatDate(milestone.deadline)}</div>
                      <div>{milestone.progress}% complete</div>
                    </div>
                    
                    <Progress value={milestone.progress} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Milestone Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={project.milestones.map((m: any) => ({
                      name: m.name,
                      progress: m.progress,
                      date: new Date(m.deadline).getTime()
                    }))}
                    margin={{ top: 20, right: 30, left: 20, bottom: 50 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tickFormatter={(timestamp) => new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      label={{ value: 'Deadline', position: 'insideBottom', offset: -25 }}
                    />
                    <YAxis 
                      label={{ value: 'Progress (%)', angle: -90, position: 'insideLeft' }}
                      domain={[0, 100]}
                    />
                    <Tooltip
                      labelFormatter={(value) => `Deadline: ${new Date(value).toLocaleDateString()}`}
                      formatter={(value) => [`${value}%`, 'Progress']}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="progress" stroke="#8884d8" activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="team" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team Members</CardTitle>
              <CardDescription>People working on this project</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {project.team.map((member: any) => (
                  <div key={member.id} className="flex items-start gap-4 pb-6 border-b last:border-0 last:pb-0">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={member.avatar} alt={member.name} />
                      <AvatarFallback>{member.name.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="font-medium text-lg">{member.name}</div>
                      <div className="text-muted-foreground">{member.role}</div>
                      <div className="flex items-center gap-1 mt-2">
                        <Star size={14} className="text-amber-400" />
                        <span className="text-sm">{member.contribution}% contribution</span>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      View Profile
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Code Contributions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={project.codeContribution}
                    margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="additions" fill="#4ade80" name="Additions" />
                    <Bar dataKey="deletions" fill="#f87171" name="Deletions" />
                    <Bar dataKey="commits" fill="#60a5fa" name="Commits" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Weekly Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={project.weeklyActivity}
                    margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="commits" stroke="#8884d8" activeDot={{ r: 8 }} />
                    <Line type="monotone" dataKey="issues" stroke="#82ca9d" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Milestone Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={project.milestones.map((m: any) => ({
                        name: m.name.slice(0, 10) + (m.name.length > 10 ? '...' : ''),
                        progress: m.progress,
                        remaining: 100 - m.progress
                      }))}
                      layout="vertical"
                      margin={{ top: 20, right: 30, left: 40, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} />
                      <YAxis dataKey="name" type="category" />
                      <Tooltip formatter={(value) => `${value}%`} />
                      <Legend />
                      <Bar dataKey="progress" stackId="a" fill="#4ade80" name="Completed" />
                      <Bar dataKey="remaining" stackId="a" fill="#e5e7eb" name="Remaining" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Team Productivity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={project.team.map((member: any) => ({
                          name: member.name,
                          value: member.contribution
                        }))}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                      >
                        {project.team.map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${value}%`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="tasks" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Project Tasks</CardTitle>
              <CardDescription>Track and manage project tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {project.tasks.map((task: any) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.name}</TableCell>
                      <TableCell>
                        {task.assignee !== "Unassigned" ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">
                                {task.assignee.split(' ').map((n: string) => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <span>{task.assignee}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`${getStatusColor(task.status)} text-white`}>
                          {task.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={
                          task.priority === "High" ? "border-red-500 text-red-500" :
                          task.priority === "Medium" ? "border-amber-500 text-amber-500" :
                          "border-blue-500 text-blue-500"
                        }>
                          {task.priority}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="communication" className="space-y-6">
          {project && (
            <ProjectCommunication projectId={project.id} team={project.team} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProjectDashboard;
