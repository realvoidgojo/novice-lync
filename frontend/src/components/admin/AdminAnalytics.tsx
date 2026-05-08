import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Users, Building, Calendar, Globe, Briefcase, ExternalLink, Github, Mail, BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

const AdminAnalytics = () => {
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'analytics', 'dashboard'],
    queryFn: () => api.get("/admin/analytics/dashboard"),
    staleTime: 0,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const { metrics, academicTeams, academicProjects, department } = (data as any) || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-6 lg:p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary shrink-0">
              <BarChart3 size={24} />
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
              {department && department !== 'All' ? `${department} Analytics` : 'Platform Analytics'}
            </h1>
          </div>
          <p className="text-muted-foreground text-xs lg:text-sm font-medium">
            Real-time data visualization of institutional engagement and project progress
          </p>
        </div>
      </div>

      {/* Metrics Cards - Horizontal Scroll on Mobile */}
      <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4 no-scrollbar lg:grid lg:grid-cols-3 xl:grid-cols-5 lg:gap-6 lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0">
        <Card className="min-w-[140px] flex-1 bg-card/40 border-border/50 shadow-sm hover:border-primary/30 transition-all duration-300 overflow-hidden shrink-0">
          <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center justify-center space-y-2 sm:space-y-3">
            <div className="p-2 sm:p-3 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <Users className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-xl sm:text-3xl font-bold">{metrics?.totalUsers || 0}</h3>
              <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Users</p>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-[140px] flex-1 bg-card/40 border-border/50 shadow-sm hover:border-primary/30 transition-all duration-300 overflow-hidden shrink-0">
          <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center justify-center space-y-2 sm:space-y-3">
            <div className="p-2 sm:p-3 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <Building className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-xl sm:text-3xl font-bold">{metrics?.totalTeams || 0}</h3>
              <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Teams</p>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-[140px] flex-1 bg-card/40 border-border/50 shadow-sm hover:border-primary/30 transition-all duration-300 overflow-hidden shrink-0">
          <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center justify-center space-y-2 sm:space-y-3">
            <div className="p-2 sm:p-3 rounded-xl bg-green-500/10 text-green-500 border border-green-500/20">
              <Briefcase className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-xl sm:text-3xl font-bold">{metrics?.totalProjects || 0}</h3>
              <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Projects</p>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-[140px] flex-1 bg-card/40 border-border/50 shadow-sm hover:border-primary/30 transition-all duration-300 overflow-hidden shrink-0">
          <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center justify-center space-y-2 sm:space-y-3">
            <div className="p-2 sm:p-3 rounded-xl bg-purple-500/10 text-purple-500 border border-purple-500/20">
              <Globe className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-xl sm:text-3xl font-bold">{metrics?.totalCommunities || 0}</h3>
              <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Communities</p>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-[140px] flex-1 bg-card/40 border-border/50 shadow-sm hover:border-primary/30 transition-all duration-300 overflow-hidden shrink-0">
          <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center justify-center space-y-2 sm:space-y-3">
            <div className="p-2 sm:p-3 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20">
              <Calendar className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-xl sm:text-3xl font-bold">{metrics?.totalEvents || 0}</h3>
              <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Events</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        {/* Academic Teams */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2 text-foreground">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <Building className="h-4 w-4" />
            </div>
            Academic Teams
          </h3>
          <div className="grid gap-3">
            {academicTeams && academicTeams.length > 0 ? (
              academicTeams.map((team: any) => (
                <Card 
                  key={team.id} 
                  className="hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedTeam(team)}
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="font-medium">{team.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        Lead: {team.lead?.fullName} • {team.members?.length || 0} Members
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0">Academic</Badge>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-sm text-muted-foreground italic">No academic teams found.</p>
            )}
          </div>
        </div>

        {/* Academic Projects */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2 text-foreground">
            <div className="p-1.5 rounded-lg bg-green-500/10 text-green-500 border border-green-500/20">
              <Briefcase className="h-4 w-4" />
            </div>
            Academic Projects
          </h3>
          <div className="grid gap-3">
            {academicProjects && academicProjects.length > 0 ? (
              academicProjects.map((project: any) => (
                <Card 
                  key={project.id} 
                  className="hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedProject(project)}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="font-medium">{project.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        Team: {project.team?.name} • Status: {project.status}
                      </p>
                    </div>
                    <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
                      {project.progress}%
                    </Badge>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-sm text-muted-foreground italic">No academic projects found.</p>
            )}
          </div>
        </div>
      </div>

      {/* Team Details Dialog */}
      <Dialog open={!!selectedTeam} onOpenChange={() => setSelectedTeam(null)}>
        <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Building className="h-6 w-6 text-indigo-500" />
              {selectedTeam?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Lead Details</h4>
              <div className="flex items-center gap-4 bg-muted/30 p-4 rounded-lg">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{selectedTeam?.lead?.fullName?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <p className="font-medium">{selectedTeam?.lead?.fullName}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {selectedTeam?.lead?.email}</span>
                    <span className="bg-indigo-500/10 text-indigo-500 px-2 py-0.5 rounded">{selectedTeam?.lead?.department}</span>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div>
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Team Members ({selectedTeam?.members?.length || 0})</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedTeam?.members?.map((member: any) => (
                  <div key={member.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 transition-colors">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={member.user?.avatar} />
                      <AvatarFallback>{member.user?.fullName?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <p className="text-sm font-medium">{member.user?.fullName}</p>
                  </div>
                ))}
              </div>
            </div>

            {selectedTeam?.projects && (
              <>
                <Separator />
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Project</h4>
                  <div className="bg-green-500/5 border border-green-500/10 p-4 rounded-lg flex items-center justify-between">
                    <div>
                      <p className="font-medium text-green-700 dark:text-green-400">{selectedTeam.projects.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{selectedTeam.projects.description}</p>
                    </div>
                    <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
                      {selectedTeam.projects.progress}%
                    </Badge>
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Project Details Dialog */}
      <Dialog open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
        <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Briefcase className="h-6 w-6 text-green-500" />
              {selectedProject?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</h4>
              <p className="text-sm leading-relaxed text-foreground/80">{selectedProject?.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase">Status</p>
                <Badge variant="outline">{selectedProject?.status}</Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase">Progress</p>
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-green-500" style={{ width: `${selectedProject?.progress}%` }} />
                  </div>
                  <span className="text-xs font-bold">{selectedProject?.progress}%</span>
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Associated Team</h4>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-md">
                    <Building className="h-4 w-4 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{selectedProject?.team?.name}</p>
                    <p className="text-xs text-muted-foreground">Lead: {selectedProject?.team?.lead?.fullName}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Project Info</h4>
                <div className="space-y-2">
                  {selectedProject?.githubRepo && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Github className="h-4 w-4" />
                      <a href={`https://github.com/${selectedProject.githubRepo}`} target="_blank" rel="noreferrer" className="hover:text-primary flex items-center gap-1">
                        Repository <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                  {selectedProject?.targetDeadline && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Deadline: {new Date(selectedProject.targetDeadline).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {selectedProject?.techStack && (
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tech Stack</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedProject.techStack.split(',').map((tech: string) => (
                    <Badge key={tech} variant="outline" className="bg-muted/30">
                      {tech.trim()}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminAnalytics;
