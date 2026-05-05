import { useMentees, useMentorAnalytics } from "@/hooks/useMentorData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { Users, BookOpen, BarChart3, ChevronRight, LayoutList } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const MentorDashboard = () => {
  const { data: mentees = [], isLoading: isMenteesLoading } = useMentees();
  const { data: stats, isLoading: isStatsLoading } = useMentorAnalytics();

  const isLoading = isMenteesLoading || isStatsLoading;

  if (isLoading) {
    return <div>Loading Dashboard...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-4 sm:p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1 text-center lg:text-left">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center justify-center lg:justify-start gap-3">
             <div className="p-2 rounded-xl bg-primary/10 border border-primary/20 text-primary">
               <Users size={24} />
             </div>
             Mentor Dashboard
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm font-medium">Manage your mentees and track their progress in real-time.</p>
        </div>
      </div>

      {/* Stats Overview */}
      {/* Stats Overview */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-3xl font-bold tracking-tight">{stats?.totalTeams || 0}</div>
          </CardContent>
        </Card>
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Projects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-3xl font-bold tracking-tight">{stats?.activeProjects || 0}</div>
          </CardContent>
        </Card>
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Progress</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-3xl font-bold tracking-tight">{stats?.averageProgress || 0}%</div>
            <Progress value={stats?.averageProgress || 0} className="mt-2 h-1 hidden sm:block" />
          </CardContent>
        </Card>
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Pending</CardTitle>
            <BookOpen className={`h-4 w-4 ${(stats?.pendingReviews || 0) > 0 ? 'text-amber-500' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-3xl font-bold tracking-tight">{stats?.pendingReviews || 0}</div>
            <p className="text-[9px] text-muted-foreground mt-1 truncate">Unreviewed logs</p>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Teams Table */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Assigned Academic Teams</h2>
        <Card className="border-border/40 shadow-sm overflow-hidden">
          <div className="w-full overflow-x-auto no-scrollbar">
            {mentees.length > 0 ? (
              <Table className="min-w-[800px]">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[300px] pl-6 py-4">Team & Project</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[200px]">Progress</TableHead>
                    <TableHead className="text-right pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mentees.map((team) => {
                    const progress = team.projects?.progress || 0;
                    const isNeedsReview = progress < 50 || team.projects?.status === 'Pending';
                    
                    return (
                      <TableRow key={team.id} className="hover:bg-muted/30 transition-colors group">
                        <TableCell className="pl-6 py-4">
                          <div className="font-bold text-foreground group-hover:text-primary transition-colors">{team.name}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-[250px] mt-0.5">
                            {team.projects?.title || "No project assigned"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex -space-x-2">
                            {team.members.map((m: any) => (
                              <img
                                key={m.user.id}
                                className="inline-block h-8 w-8 rounded-full border-2 border-background ring-1 ring-border/20 shadow-sm"
                                src={m.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.user.fullName}`}
                                alt={m.user.fullName}
                                title={m.user.fullName}
                              />
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={isNeedsReview ? 'outline' : 'default'} className={cn(
                            "text-[10px] font-black uppercase tracking-tight",
                            isNeedsReview ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20'
                          )}>
                            {isNeedsReview ? 'Needs Review' : 'On Track'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Progress value={progress} className="h-1.5 flex-1" />
                            <span className="text-xs font-bold w-8 text-right">{progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <Button variant="ghost" size="sm" className="h-8 hover:bg-primary/10 hover:text-primary border border-transparent hover:border-primary/20" asChild>
                            <Link to={`/mentor/team/${team.id}`}>
                              Review
                              <ChevronRight className="ml-1 h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                  <LayoutList className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No Mentees Assigned</h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                  You do not have any teams assigned for review yet.
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default MentorDashboard;
