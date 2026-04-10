
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const teamMembers = [
  {
    id: 1,
    name: "Alex Johnson",
    role: "Frontend Developer",
    avatar: null,
    status: "online",
    initials: "AJ",
  },
  {
    id: 2,
    name: "Samantha Lee",
    role: "UI/UX Designer",
    avatar: null,
    status: "offline",
    initials: "SL",
  },
  {
    id: 3,
    name: "David Kim",
    role: "Backend Developer",
    avatar: null,
    status: "online",
    initials: "DK",
  },
  {
    id: 4,
    name: "Maria Garcia",
    role: "Project Manager",
    avatar: null,
    status: "online",
    initials: "MG",
  },
];

const TeamMembers = () => {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Team Members</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {teamMembers.map((member) => (
            <div key={member.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarImage src={member.avatar || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {member.initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium leading-none">{member.name}</p>
                  <p className="text-sm text-muted-foreground">{member.role}</p>
                </div>
              </div>
              <Badge variant={member.status === "online" ? "default" : "outline"}>
                {member.status === "online" ? "Online" : "Offline"}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default TeamMembers;
