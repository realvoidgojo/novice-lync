
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Users, UserPlus, Shield, Crown, Star, MoreHorizontal, MessageSquare } from "lucide-react";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

interface Member {
  id: string;
  name: string;
  avatar?: string;
  role: 'admin' | 'moderator' | 'member';
  joinDate: string;
  postCount: number;
  status: 'online' | 'offline' | 'away';
}

interface CommunityMembersProps {
  communityId: string;
}

// Dummy data for members
const dummyMembers: Member[] = [
  {
    id: "1",
    name: "Alex Johnson",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
    role: 'admin',
    joinDate: '2022-01-10',
    postCount: 42,
    status: 'online'
  },
  {
    id: "2",
    name: "Sarah Williams",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
    role: 'moderator',
    joinDate: '2022-02-15',
    postCount: 28,
    status: 'online'
  },
  {
    id: "3",
    name: "Michael Davis",
    role: 'member',
    joinDate: '2022-03-20',
    postCount: 16,
    status: 'offline'
  },
  {
    id: "4",
    name: "Emily Brown",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
    role: 'moderator',
    joinDate: '2022-04-05',
    postCount: 34,
    status: 'away'
  },
  {
    id: "5",
    name: "David Miller",
    role: 'member',
    joinDate: '2022-05-12',
    postCount: 7,
    status: 'online'
  },
  {
    id: "6",
    name: "Lisa Anderson",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
    role: 'member',
    joinDate: '2022-06-18',
    postCount: 12,
    status: 'offline'
  },
  {
    id: "7",
    name: "Robert Wilson",
    role: 'member',
    joinDate: '2022-07-22',
    postCount: 5,
    status: 'online'
  },
  {
    id: "8",
    name: "Jennifer Taylor",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
    role: 'member',
    joinDate: '2022-08-30',
    postCount: 9,
    status: 'away'
  }
];

const CommunityMembers = ({ communityId }: CommunityMembersProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'admin' | 'moderator' | 'member'>('all');
  
  // Filter members based on search and role
  const filteredMembers = dummyMembers.filter(member => {
    const matchesSearch = member.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filter === 'all' || member.role === filter;
    return matchesSearch && matchesFilter;
  });
  
  const getRoleIcon = (role: Member['role']) => {
    switch (role) {
      case 'admin':
        return <Crown size={14} className="text-amber-500" />;
      case 'moderator':
        return <Shield size={14} className="text-emerald-500" />;
      case 'member':
        return <Star size={14} className="text-sky-500" />;
    }
  };
  
  const getStatusIndicator = (status: Member['status']) => {
    switch (status) {
      case 'online':
        return <span className="h-2 w-2 rounded-full bg-emerald-500"></span>;
      case 'away':
        return <span className="h-2 w-2 rounded-full bg-amber-500"></span>;
      case 'offline':
        return <span className="h-2 w-2 rounded-full bg-gray-400"></span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search members..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background/50"
          />
        </div>
        
        <div className="flex gap-2">
          <Button
            variant={filter === 'all' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('all')}
            className="flex gap-1 items-center"
          >
            <Users size={14} />
            All
          </Button>
          <Button
            variant={filter === 'admin' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('admin')}
            className="flex gap-1 items-center"
          >
            <Crown size={14} />
            Admins
          </Button>
          <Button
            variant={filter === 'moderator' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('moderator')}
            className="flex gap-1 items-center"
          >
            <Shield size={14} />
            Mods
          </Button>
          <Button
            variant={filter === 'member' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('member')}
            className="flex gap-1 items-center"
          >
            <Star size={14} />
            Members
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMembers.map(member => (
          <Card key={member.id} className="overflow-hidden hover:shadow-md transition-all border-muted/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Avatar className="h-12 w-12 border-2 border-background">
                    {member.avatar ? (
                      <AvatarImage src={member.avatar} alt={member.name} />
                    ) : (
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {member.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background flex items-center justify-center bg-background">
                    {getStatusIndicator(member.status)}
                  </div>
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-1">
                    <h4 className="font-medium">{member.name}</h4>
                    {getRoleIcon(member.role)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Joined {new Date(member.joinDate).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MessageSquare size={16} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal size={16} />
                  </Button>
                </div>
              </div>
              
              <div className="mt-3 pt-3 border-t flex justify-between text-xs text-muted-foreground">
                <span>
                  <span className="font-medium">{member.postCount}</span> posts
                </span>
                <span className="flex items-center gap-1">
                  {member.role === 'admin' && "Administrator"}
                  {member.role === 'moderator' && "Moderator"}
                  {member.role === 'member' && "Member"}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#" isActive>1</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#">2</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#">3</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
};

export default CommunityMembers;
