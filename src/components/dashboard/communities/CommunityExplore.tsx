
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CommunityCard from "./CommunityCard";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Community } from "./communityTypes";

const CommunityExplore = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");
  
  const { data: exploreCommunities = [] } = useQuery<Community[]>({
    queryKey: ['exploreCommunities'],
    queryFn: async () => await api.get('/dashboard/communities/explore')
  });
  
  const filteredCommunities = exploreCommunities.filter(
    (community) => community.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
    (filter === "all" || (community.topics && community.topics.includes(filter)))
  );

  const joinMutation = useMutation({
    mutationFn: (communityId: string) => api.post('/dashboard/communities/join', { communityId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exploreCommunities'] });
      queryClient.invalidateQueries({ queryKey: ['myCommunities'] });
      toast.success(`Welcome to the community!`);
    }
  });

  const handleJoinCommunity = (communityId: string) => {
    joinMutation.mutate(communityId);
  };

  const handleNavigate = (communityId: string) => {
    navigate(`/dashboard/communities/${communityId}`);
  };

  // Get unique topics for filter
  const topics = [...new Set(exploreCommunities.flatMap((c) => c.topics || []))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search communities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background/50"
          />
        </div>
        
        <div className="w-full sm:w-48">
          <Select 
            value={filter}
            onValueChange={setFilter}
          >
            <SelectTrigger className="bg-background/50">
              <SelectValue placeholder="Filter by topic" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Topics</SelectItem>
              {topics.map(topic => (
                <SelectItem key={topic} value={topic}>{topic}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredCommunities.map((community) => (
          <CommunityCard
            key={community.id}
            community={community}
            onClick={() => handleNavigate(community.id)}
            onJoin={() => handleJoinCommunity(community.id)}
            isMember={community.isJoined}
          />
        ))}
      </div>
    </div>
  );
};

export default CommunityExplore;
