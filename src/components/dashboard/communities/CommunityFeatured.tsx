
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, Clock, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const CommunityFeatured = () => {
  const navigate = useNavigate();
  
  const handleJoinCommunity = (communityId: string) => {
    toast.success(`Request to join community sent!`);
  };

  const handleNavigate = (communityId: string) => {
    navigate(`/dashboard/communities/${communityId}`);
  };

  const { data: exploreCommunities = [] } = useQuery({
    queryKey: ['exploreCommunities'],
    queryFn: async () => await api.get('/dashboard/communities/explore')
  });

  const featuredCommunities = exploreCommunities.slice(0, 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        {featuredCommunities.map((community: any, index: number) => (
          <Card key={community.id} className={`overflow-hidden ${index === 0 ? 'border-primary/20' : ''}`}>
            <div className="md:flex">
              <div 
                className="h-48 md:h-auto md:w-1/3 bg-cover bg-center"
                style={{ backgroundImage: `url(${community.banner})` }}
              />
              <div className="p-6 md:w-2/3">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm font-medium text-muted-foreground">Featured Community</span>
                </div>
                
                <h3 className="text-xl font-bold mb-2">{community.name}</h3>
                <p className="text-muted-foreground mb-4">{community.description}</p>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {community.topics.map(topic => (
                    <span key={topic} className="text-xs bg-secondary/10 text-secondary-foreground px-2 py-0.5 rounded-full">
                      {topic}
                    </span>
                  ))}
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{community.memberCount.toLocaleString()} members</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Active daily</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {!community.isJoined && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleJoinCommunity(community.id)}
                      >
                        Join
                      </Button>
                    )}
                    <Button 
                      size="sm"
                      onClick={() => handleNavigate(community.id)}
                      className="flex items-center gap-1"
                    >
                      View <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CommunityFeatured;
