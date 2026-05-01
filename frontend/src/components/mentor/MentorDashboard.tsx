import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { Link } from "react-router-dom";
import { Users, BookOpen, BarChart3, ChevronRight, Star } from "lucide-react";

const MentorDashboard = () => {
  const [mentees, setMentees] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [menteesRes, statsRes] = await Promise.all([
          api.get('/mentor/mentees'),
          api.get('/mentor/analytics')
        ]);
        setMentees(menteesRes);
        setStats(statsRes);
      } catch (error) {
        console.error("Error fetching mentor data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  if (isLoading) {
    return <div>Loading Dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mentor Dashboard</h1>
          <p className="text-muted-foreground">Manage your mentees and track their progress.</p>
        </div>

      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalTeams || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeProjects || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Progress</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.averageProgress || 0}%</div>
            <Progress value={stats?.averageProgress || 0} className="mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviews Given</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalReviews || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Teams List */}
      <h2 className="text-xl font-semibold mt-8 mb-4">Your Mentees</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {mentees.length > 0 ? (
          mentees.map((team) => (
            <Card key={team.id} className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{team.name}</CardTitle>
                    <CardDescription>{team.projects?.title || "No project assigned"}</CardDescription>
                  </div>
                  <Badge variant={team.projects?.status === 'Completed' ? 'default' : 'secondary'}>
                    {team.projects?.status || 'Active'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex -space-x-2 overflow-hidden">
                  {team.members.map((m: any) => (
                    <img
                      key={m.user.id}
                      className="inline-block h-8 w-8 rounded-full ring-2 ring-background"
                      src={m.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.user.fullName}`}
                      alt={m.user.fullName}
                      title={m.user.fullName}
                    />
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>Project Progress</span>
                    <span>{team.projects?.progress || 0}%</span>
                  </div>
                  <Progress value={team.projects?.progress || 0} />
                </div>
                <Button variant="outline" className="w-full group" asChild>
                  <Link to={`/mentor/team/${team.id}`}>
                    Review Team Work
                    <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-12 text-center glass rounded-xl border-dashed">
            <Users className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
            <h3 className="mt-4 text-lg font-medium">No mentees assigned yet</h3>

          </div>
        )}
      </div>
    </div>
  );
};

export default MentorDashboard;
