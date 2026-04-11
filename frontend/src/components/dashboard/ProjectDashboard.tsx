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
  MessageSquare,
  GitCommit,
  BarChart2
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import ProjectCommunication from "./project/ProjectCommunication";
import ProjectGitHubInsights from "./project/ProjectGitHubInsights";
import ProjectCommitHistory from "./project/ProjectCommitHistory";
import ProjectContributorStats from "./project/ProjectContributorStats";
import { useAuth } from "@/contexts/AuthContext";

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

// Project dashboard component
const ProjectDashboard = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: projectData, isLoading, error } = useQuery({
    queryKey: ['projectDetails', projectId],
    queryFn: async () => await api.get(`/dashboard/projects/${projectId}`)
  });

  const project = projectData ? { 
    ...projectData, 
    ...(projectData.analytics || {}),
    // Transform Prisma relational objects into the flat arrays expected by the UI
    team: Array.isArray(projectData.team) 
      ? projectData.team 
      : (projectData.team?.members?.map((m: any) => ({
          ...m.user,
          contribution: m.contribution || Math.floor(Math.random() * 30) + 10,
          role: m.role || "Developer"
        })) || []),
    activities: projectData.activities || projectData.analytics?.activities || [],
    milestones: projectData.milestones || projectData.analytics?.milestones || [],
    codeContribution: projectData.codeContribution || projectData.analytics?.codeContribution || [],
    weeklyActivity: projectData.weeklyActivity || projectData.analytics?.weeklyActivity || [],
    tasks: projectData.tasks || projectData.analytics?.tasks || [],
  } : null;
  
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
            <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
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
            <div className="text-2xl font-bold">{project.requiredRoles ? project.requiredRoles.length : 0} technologies</div>
            <div className="flex flex-wrap gap-1 mt-2">
              {project.requiredRoles && project.requiredRoles.slice(0, 3).map((tech: string, i: number) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
              {project.requiredRoles && project.requiredRoles.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{project.requiredRoles.length - 3} more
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
                {project.requiredRoles && project.requiredRoles.map((tech: string, index: number) => (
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
        
        <TabsContent value="github" className="space-y-6">
          <ProjectGitHubInsights 
            projectId={project.id as string} 
            projectRepository={project.repository} 
            isGithubAppConnected={!!user?.githubInstallationId} 
          />
        </TabsContent>
        
        <TabsContent value="commits" className="space-y-6">
          <ProjectCommitHistory 
            projectId={project.id as string} 
            repoUrl={project.repository} 
          />
        </TabsContent>
        
        <TabsContent value="stats" className="space-y-6">
          <ProjectContributorStats 
            repoUrl={project.repository} 
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProjectDashboard;
