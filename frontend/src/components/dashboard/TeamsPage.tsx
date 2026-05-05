import { useState, useMemo, memo, useCallback } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Users, Info, Shield, Trash2, UserPlus, Search, X, Github } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import { useAuth } from "@/contexts/AuthContext";

const teamSchema = z.object({
  name: z.string().min(3, "Team name must be at least 3 characters"),
  mentorId: z.string().optional(),
  memberIds: z.array(z.string()).default([])
});

const MemberItem = memo(({ connection, isSelected, toggle }: any) => {
  const id = `member-${connection.id}`;
  return (
    <div className="group relative">
      <Label 
        htmlFor={id}
        className={`flex items-center space-x-3 p-2 rounded-md transition-all cursor-pointer border ${
          isSelected ? 'bg-primary/5 border-primary/20 shadow-sm' : 'hover:bg-muted/50 border-transparent'
        }`}
      >
        <Checkbox
          id={id}
          checked={isSelected}
          onCheckedChange={() => toggle(connection.id)}
          className="data-[state=checked]:bg-primary data-[state=checked]:border-primary shrink-0"
        />
        
        <Avatar className="h-8 w-8 border border-primary/10 shrink-0 pointer-events-none">
          <AvatarImage src={connection.avatar} />
          <AvatarFallback className="text-[10px] bg-primary/5 text-primary font-bold">
            {(connection.name || "UN").substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0 pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium leading-none truncate group-hover:text-primary transition-colors">
              {connection.name || "Unknown User"}
            </p>
          </div>
          <div className="flex flex-col gap-0.5 mt-1">
            <p className="text-[10px] text-muted-foreground truncate font-medium">{connection.primarySkill || "Student"}</p>
            {connection.email && <p className="text-[9px] text-muted-foreground/60 truncate">{connection.email}</p>}
          </div>
        </div>
      </Label>
      
      {/* GitHub link is positioned absolutely to prevent it from triggering the label click */}
      {connection.githubUsername && (
        <a 
          href={`https://github.com/${connection.githubUsername}`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[10px] text-primary/70 bg-primary/5 px-1.5 py-0.5 rounded-full border border-primary/10 hover:bg-primary/20 hover:text-primary transition-all z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <Github className="h-2.5 w-2.5" />
          <span className="hidden sm:inline truncate">@{connection.githubUsername}</span>
        </a>
      )}
    </div>
  );
});

const MemberSelector = ({ allConnections, availableConnections, value, onChange, placeholder = "Search connections..." }: any) => {
  const [search, setSearch] = useState("");
  
  const searchableList = useMemo(() => 
    availableConnections.filter((c: any) => 
      c.name.toLowerCase().includes(search.toLowerCase())
    ),
    [availableConnections, search]
  );

  const selectedMembers = useMemo(() => 
    allConnections.filter((c: any) => (value || []).includes(c.id)),
    [allConnections, value]
  );

  const toggleMember = useCallback((id: string) => {
    const currentValues = Array.isArray(value) ? value : [];
    if (currentValues.includes(id)) {
      onChange(currentValues.filter((val: string) => val !== id));
    } else {
      onChange([...currentValues, id]);
    }
  }, [value, onChange]);

  return (
    <div className="space-y-4">
      {/* Selected Tags */}
      {selectedMembers.length > 0 && (
        <div className="flex flex-wrap gap-2 p-2 bg-muted/20 rounded-lg border border-primary/10 min-h-[42px] items-center">
          {selectedMembers.map((m: any) => (
            <Badge key={m.id} variant="secondary" className="gap-1 pr-1 bg-primary/10 hover:bg-primary/20 text-primary border-primary/20 animate-in zoom-in-95 duration-200">
              {m.name}
              <Button 
                type="button" 
                variant="ghost" 
                size="icon" 
                className="h-4 w-4 p-0 hover:bg-transparent text-primary/70 hover:text-primary" 
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMember(m.id);
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder={placeholder} 
          value={search} 
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-muted/10 border-primary/10 focus-visible:ring-primary/20"
        />
      </div>

      <div className="flex flex-col gap-1 p-2 border border-primary/10 rounded-lg max-h-48 overflow-y-auto bg-muted/5 custom-scrollbar">
        {searchableList.map((c: any) => (
          <MemberItem
            key={c.id}
            connection={c}
            isSelected={(value || []).includes(c.id)}
            toggle={toggleMember}
          />
        ))}
        {searchableList.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-xs text-muted-foreground">No available connections found.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const TeamsPage = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const { data: myTeams = [], isLoading: loadingTeams } = useQuery({
    queryKey: ['myTeams'],
    queryFn: async () => await api.get('/dashboard/teams/mine')
  });

  const { data: mentors = [] } = useQuery({
    queryKey: ['mentors'],
    queryFn: async () => await api.get('/dashboard/teams/mentors')
  });

  const { data: connections = [] } = useQuery({
    queryKey: ['connections'],
    queryFn: async () => {
      const res: any = await api.get('/dashboard/connections/friends');
      return res.data || [];
    }
  });

  const createTeamMutation = useMutation({
    mutationFn: (data: any) => api.post('/dashboard/teams/create', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      toast.success("Team created successfully!");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to create team.");
    }
  });

  const deleteTeamMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/dashboard/teams/${id}`),
    onMutate: async (teamId) => {
      await queryClient.cancelQueries({ queryKey: ['myTeams'] });
      const previousTeams = queryClient.getQueryData(['myTeams']);
      
      queryClient.setQueryData(['myTeams'], (old: any) => {
        if (!old) return old;
        return old.filter((team: any) => team.id !== teamId);
      });
      
      return { previousTeams };
    },
    onError: (err: any, teamId, context) => {
      queryClient.setQueryData(['myTeams'], context?.previousTeams);
      toast.error(err.response?.data?.error || "Failed to delete team.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
    },
    onSuccess: () => {
      toast.success("Team deleted successfully!");
    }
  });

  const acceptInviteMutation = useMutation({
    mutationFn: (teamId: string) => api.post(`/dashboard/teams/${teamId}/accept`, {}),
    onMutate: async (teamId) => {
      await queryClient.cancelQueries({ queryKey: ['myTeams'] });
      const previousTeams = queryClient.getQueryData(['myTeams']);
      
      queryClient.setQueryData(['myTeams'], (old: any) => {
        if (!old) return old;
        return old.map((team: any) => {
          if (team.id === teamId) {
            return {
              ...team,
              members: team.members.map((m: any) => 
                m.userId === currentUser?.id ? { ...m, status: 'ACCEPTED' } : m
              )
            };
          }
          return team;
        });
      });
      
      return { previousTeams };
    },
    onError: (err: any, teamId, context) => {
      queryClient.setQueryData(['myTeams'], context?.previousTeams);
      toast.error(err.response?.data?.error || "Failed to join team.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
    },
    onSuccess: () => {
      toast.success("Joined team successfully!");
    }
  });

  const academicTeams = myTeams.filter((t: any) => t.type === 'ACADEMIC');
  const tempTeams = myTeams.filter((t: any) => t.type === 'TEMPORARY');

  const availableAcademic = useMemo(() => 
    connections.filter((c: any) => !c.hasAcademicTeam),
    [connections]
  );

  const hasAcademicTeam = academicTeams.some((t: any) => 
    t.leadId === currentUser?.id || 
    t.members.some((m: any) => m.userId === currentUser?.id && m.status === 'ACCEPTED')
  );

  const { control: academicControl, handleSubmit: handleAcademicSubmit, reset: resetAcademic } = useForm({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", mentorId: "", memberIds: [] }
  });

  const { control: tempControl, handleSubmit: handleTempSubmit, reset: resetTemp } = useForm({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", memberIds: [] }
  });

  const onSubmitAcademic = (data: any) => {
    if (!data.mentorId) {
      toast.error("Mentor is required for Academic Teams.");
      return;
    }
    createTeamMutation.mutate({ ...data, type: 'ACADEMIC' }, {
      onSuccess: () => resetAcademic()
    });
  };

  const onSubmitTemp = (data: any) => {
    createTeamMutation.mutate({ ...data, type: 'TEMPORARY' }, {
      onSuccess: () => resetTemp()
    });
  };

  const renderTeamCard = (team: any) => {
    const isLead = currentUser?.id === team.leadId;
    const isPending = team.members.find((m: any) => m.userId === currentUser?.id)?.status === 'PENDING';

    return (
      <Card key={team.id} className="overflow-hidden border-primary/10">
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
            Lead: {team.lead.fullName || team.lead.email}
          </CardDescription>
          {team.mentor && (
            <CardDescription className="text-blue-500 text-sm font-medium">
              Mentor: {team.mentor.fullName || team.mentor.email}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="pb-6 text-sm">
          <div className="font-semibold mb-2">Members:</div>
          <ul className="space-y-1">
            {team.members.map((m: any) => (
              <li key={m.id} className="flex justify-between">
                <span>{m.user.fullName || m.user.email}</span>
                <Badge variant={m.status === 'ACCEPTED' ? 'default' : 'outline'}>{m.status}</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter className="bg-muted/30 pt-4 flex gap-2">
          {isPending && (
            <Button onClick={() => acceptInviteMutation.mutate(team.id)} className="w-full">
              Accept Invite
            </Button>
          )}
          {isLead && team.type === 'TEMPORARY' && (
            <Button variant="destructive" onClick={() => deleteTeamMutation.mutate(team.id)} className="w-full gap-2">
              <Trash2 className="h-4 w-4" /> Delete Team
            </Button>
          )}
        </CardFooter>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
        <p className="text-muted-foreground">Manage your Academic and Temporary teams.</p>
      </div>

      <Tabs defaultValue="academic" className="w-full">
        <TabsList className="grid w-full sm:w-[400px] grid-cols-2">
          <TabsTrigger value="academic">Academic Teams</TabsTrigger>
          <TabsTrigger value="temporary">My Teams (Temp)</TabsTrigger>
        </TabsList>

        {/* Academic Teams Tab */}
        <TabsContent value="academic" className="mt-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {academicTeams.length > 0 ? academicTeams.map(renderTeamCard) : (
              <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No Academic Teams</h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                  You are not part of any academic teams yet. Create one below to start collaborating.
                </p>
              </div>
            )}
          </div>

          {!hasAcademicTeam ? (
            <Card className="border-dashed border-2">
              <CardHeader>
                <CardTitle>Create Academic Team</CardTitle>
                <CardDescription>Strictly limited to 1 per user. Requires a mentor.</CardDescription>
              </CardHeader>
              <CardContent>
                <Alert className="bg-blue-500/10 border-blue-500/50 mb-6">
                  <Info className="h-4 w-4 text-blue-500" />
                  <AlertTitle className="text-blue-500">Disclaimer</AlertTitle>
                  <AlertDescription className="text-blue-500/90 text-sm">
                    The Team Lead is responsible for managing the GitHub repository and all related administrative tasks. This team is permanent.
                  </AlertDescription>
                </Alert>
                <form onSubmit={handleAcademicSubmit(onSubmitAcademic)} className="space-y-4">
                  <div className="grid gap-2">
                    <Label>Team Name</Label>
                    <Controller name="name" control={academicControl} render={({ field }) => <Input {...field} placeholder="Enter team name" />} />
                  </div>
                  <div className="grid gap-2">
                    <Label>Team Mentor</Label>
                    <Controller
                      name="mentorId"
                      control={academicControl}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger><SelectValue placeholder="Select a mentor" /></SelectTrigger>
                          <SelectContent>
                            {mentors.map((m: any) => (
                              <SelectItem key={m.id} value={m.id}>{m.fullName || m.email}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Add Members from Connections</Label>
                    <Controller
                      name="memberIds"
                      control={academicControl}
                      render={({ field }) => (
                        <MemberSelector 
                          allConnections={connections}
                          availableConnections={availableAcademic}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Search connections for your academic project..."
                        />
                      )}
                    />
                  </div>
                  <Button type="submit" disabled={createTeamMutation.isPending}>Create Academic Team</Button>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Alert className="bg-amber-500/10 border-amber-500/50 mt-6">
              <Info className="h-4 w-4 text-amber-500" />
              <AlertTitle className="text-amber-500">Notice</AlertTitle>
              <AlertDescription className="text-amber-500/90 text-sm">
                You are already part of an Academic Team. A user can only belong to one Academic Team.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Temporary Teams Tab */}
        <TabsContent value="temporary" className="mt-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tempTeams.length > 0 ? tempTeams.map(renderTeamCard) : (
              <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No Temporary Teams</h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                  Create a temporary team for short-term collaborations like hackathons.
                </p>
              </div>
            )}
          </div>

          <Card className="border-dashed border-2">
            <CardHeader>
              <CardTitle>Create My Team (Temporary)</CardTitle>
              <CardDescription>Used for short-term things like hackathons. Can be deleted anytime.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTempSubmit(onSubmitTemp)} className="space-y-4">
                <div className="grid gap-2">
                  <Label>Team Name</Label>
                  <Controller name="name" control={tempControl} render={({ field }) => <Input {...field} placeholder="Enter team name" />} />
                </div>
                <div className="grid gap-2">
                  <Label>Add Members from Connections</Label>
                  <Controller
                    name="memberIds"
                    control={tempControl}
                    render={({ field }) => (
                      <MemberSelector 
                        allConnections={connections}
                        availableConnections={connections}
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Search for hackathon members..."
                      />
                    )}
                  />
                </div>
                <Button type="submit" disabled={createTeamMutation.isPending}>Create Temporary Team</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
};

export default TeamsPage;
