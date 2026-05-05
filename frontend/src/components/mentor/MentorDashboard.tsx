import { useMentees, useMentorAnalytics } from "@/hooks/useMentorData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { Users, BookOpen, BarChart3, ChevronRight, LayoutList } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const MentorDashboard = () => {
  const { data: mentees = [], isLoading: isMenteesLoading } = useMentees();
  const { data: stats, isLoading: isStatsLoading } = useMentorAnalytics();

  const isLoading = isMenteesLoading || isStatsLoading;

  if (isLoading) {
    return <div>Loading Dashboard...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Mentor Dashboard</h1>
          <p className="text-muted-foreground">Manage your mentees and track their progress.</p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight">{stats?.totalTeams || 0}</div>
          </CardContent>
        </Card>
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight">{stats?.activeProjects || 0}</div>
          </CardContent>
        </Card>
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Progress</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight">{stats?.averageProgress || 0}%</div>
            <Progress value={stats?.averageProgress || 0} className="mt-2 h-1" />
          </CardContent>
        </Card>
        <Card className="hover:bg-muted/10 border-border/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Logs</CardTitle>
            <BookOpen className={`h-4 w-4 ${(stats?.pendingReviews || 0) > 0 ? 'text-amber-500' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight">{stats?.pendingReviews || 0}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Unreviewed weekly logs</p>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Teams Table */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Assigned Academic Teams</h2>
        <Card className="border-border/40 shadow-sm overflow-hidden">
          {mentees.length > 0 ? (
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[300px]">Team & Project</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[200px]">Progress</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mentees.map((team) => {
                  const progress = team.projects?.progress || 0;
                  const isNeedsReview = progress < 50 || team.projects?.status === 'Pending';
                  
                  return (
                    <TableRow key={team.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <div className="font-semibold text-foreground">{team.name}</div>
                        <div className="text-sm text-muted-foreground truncate max-w-[250px]">
                          {team.projects?.title || "No project assigned"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex -space-x-2">
                          {team.members.map((m: any) => (
                            <img
                              key={m.user.id}
                              className="inline-block h-8 w-8 rounded-full border-2 border-background"
                              src={m.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.user.fullName}`}
                              alt={m.user.fullName}
                              title={m.user.fullName}
                            />
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isNeedsReview ? 'outline' : 'default'} className={isNeedsReview ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20'}>
                          {isNeedsReview ? 'Status: Needs Review' : 'Status: On Track'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress value={progress} className="h-2 flex-1" />
                          <span className="text-xs font-medium w-8 text-right">{progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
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
        </Card>
      </div>
    </div>
  );
};

export default MentorDashboard;
