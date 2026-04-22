import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { useChatSocket } from "@/hooks/useChatSocket";

const TeamMembers = () => {
  const { user } = useAuth();
  const { onlineUsers } = useChatSocket(user?.id);

  const { data: myTeams = [] } = useQuery({
    queryKey: ['myTeams'],
    queryFn: async () => await api.get('/dashboard/teams/mine')
  });

  // Flatten all members from all teams the user is in
  const allMembers = myTeams.flatMap((team: any) => 
    team.members.map((m: any) => ({
      ...m.user,
      teamName: team.name
    }))
  );

  // Filter unique members by ID
  const uniqueMembers = Array.from(new Map(allMembers.map((m: any) => [m.id, m])).values());
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Team Network</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {uniqueMembers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Join a team to see your colleagues.</p>
          ) : (
            uniqueMembers.map((member: any) => {
              const isOnline = onlineUsers.includes(member.id);
              return (
                <div key={member.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar>
                        <AvatarImage src={member.avatar || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {(member.fullName || member.name || member.email || "UN").substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-green-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium leading-none">{member.fullName || member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.primarySkill || "Team Member"}</p>
                    </div>
                  </div>
                  <Badge 
                    variant={isOnline ? "default" : "secondary"} 
                    className={`text-[10px] ${isOnline ? "bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20" : ""}`}
                  >
                    {isOnline ? "Online" : "Offline"}
                  </Badge>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TeamMembers;
