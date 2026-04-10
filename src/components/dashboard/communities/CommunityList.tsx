
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search, Users, Hash } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import CommunityCard from "./CommunityCard";

const CommunityList = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  
  const { data: myCommunities = [] } = useQuery({
    queryKey: ['myCommunities'],
    queryFn: async () => await api.get('/dashboard/communities/mine')
  });
  
  const filteredCommunities = myCommunities.filter(
    (community: any) => community.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleNavigate = (communityId: string) => {
    navigate(`/dashboard/communities/${communityId}`);
  };

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search your communities..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-background/50"
        />
      </div>
      
      {filteredCommunities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Users className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No communities found</h3>
          <p className="text-muted-foreground mt-2 max-w-sm">
            Try adjusting your search or explore more communities to join
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCommunities.map((community) => (
            <CommunityCard
              key={community.id}
              community={community}
              onClick={() => handleNavigate(community.id)}
              isMember={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommunityList;
