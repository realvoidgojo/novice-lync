import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Users, UserPlus, Plus, Shield, Briefcase } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const TeamsPage = () => {
  const queryClient = useQueryClient();
  const [newTeamName, setNewTeamName] = useState("");

  const { data: myTeams = [], isLoading: loadingMy } = useQuery({
    queryKey: ['myTeams'],
    queryFn: async () => await api.get('/dashboard/teams/mine')
  });

  const { data: allTeams = [], isLoading: loadingAll } = useQuery({
    queryKey: ['allTeams'],
    queryFn: async () => await api.get('/dashboard/teams/all')
  });

  const createTeamMutation = useMutation({
    mutationFn: (name: string) => api.post('/dashboard/teams/create', { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      queryClient.invalidateQueries({ queryKey: ['allTeams'] });
      setNewTeamName("");
      toast.success("Team created successfully!");
    }
  });

  const joinTeamMutation = useMutation({
    mutationFn: (teamId: string) => api.post('/dashboard/teams/join', { teamId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      queryClient.invalidateQueries({ queryKey: ['allTeams'] });
      toast.success("Joined team successfully!");
    }
  });

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    createTeamMutation.mutate(newTeamName);
  };

  const isUserInTeam = (teamId: string) => {
    return myTeams.some((t: any) => t.id === teamId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
          <p className="text-muted-foreground">Manage your collaborations and discover new teams.</p>
        </div>
        <div className="flex gap-2">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Team
          </Button>
        </div>
      </div>

      <Tabs defaultValue="mine" className="w-full">
        <TabsList className="grid w-full sm:w-[400px] grid-cols-2">
          <TabsTrigger value="mine">My Teams</TabsTrigger>
          <TabsTrigger value="explore">Explore Teams</TabsTrigger>
        </TabsList>
        
        <TabsContent value="mine" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingMy ? (
              <p>Loading teams...</p>
            ) : myTeams.length === 0 ? (
              <Card className="col-span-full py-12">
                <CardContent className="flex flex-col items-center justify-center text-center">
                  <Users className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                  <h3 className="text-lg font-medium">No teams yet</h3>
                  <p className="text-muted-foreground mt-2 max-w-sm">
                    You haven't joined any teams. Explore existing teams or create your own to start collaborating.
                  </p>
                </CardContent>
              </Card>
            ) : (
              myTeams.map((team: any) => (
                <Card key={team.id} className="overflow-hidden border-primary/10 hover:border-primary/30 transition-colors">
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-xl font-bold">{team.name}</CardTitle>
                      <Badge variant="secondary" className="gap-1">
                        <Users className="h-3 w-3" />
                        {team.members.length}
                      </Badge>
                    </div>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Shield className="h-3 w-3 text-primary" />
                      Lead: {team.lead.name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pb-6">
                    <div className="flex -space-x-2 overflow-hidden mb-4">
                      {team.members.slice(0, 5).map((member: any) => (
                        <Avatar key={member.user.id} className="inline-block border-2 border-background ring-2 ring-background">
                          <AvatarImage src={member.user.avatar} />
                          <AvatarFallback>{member.user.name.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                      ))}
                      {team.members.length > 5 && (
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-muted text-muted-foreground text-xs font-medium border-2 border-background ring-2 ring-background">
                          +{team.members.length - 5}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground gap-2">
                      <Briefcase className="h-4 w-4" />
                      {team.projects.length} Projects
                    </div>
                  </CardContent>
                  <CardFooter className="bg-muted/30 pt-4 flex gap-2">
                    <Button variant="outline" className="w-full">Dashboard</Button>
                    <Button className="w-full">Details</Button>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
        
        <TabsContent value="explore" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingAll ? (
              <p>Loading all teams...</p>
            ) : allTeams.map((team: any) => (
              <Card key={team.id} className="overflow-hidden">
                <CardHeader>
                  <CardTitle>{team.name}</CardTitle>
                  <CardDescription>Led by {team.lead.name}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    {team.members.length} members
                  </div>
                </CardContent>
                <CardFooter>
                  {isUserInTeam(team.id) ? (
                    <Button variant="secondary" disabled className="w-full">Already a Member</Button>
                  ) : (
                    <Button 
                      className="w-full gap-2" 
                      onClick={() => joinTeamMutation.mutate(team.id)}
                      disabled={joinTeamMutation.isPending}
                    >
                      <UserPlus className="h-4 w-4" />
                      Join Team
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
          
          <Card className="mt-8 border-dashed border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Create a New Team
              </CardTitle>
              <CardDescription>Start a new collaboration project with other students.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTeam} className="flex gap-4">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="teamName" className="sr-only">Team Name</Label>
                  <Input 
                    id="teamName" 
                    placeholder="Enter team name..." 
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={createTeamMutation.isPending || !newTeamName.trim()}>
                  Initialize Team
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TeamsPage;
