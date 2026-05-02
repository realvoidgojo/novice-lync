import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  MessageSquare, 
  Users, 
  Info, 
  PlusCircle, 
  TrendingUp, 
  Calendar, 
  Hash, 
  ArrowLeft,
  Globe
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import PostList from "./posts/PostList";
import CreatePost from "./posts/CreatePost";
import CommunityInfo from "./CommunityInfo";
import CommunityMembers from "./CommunityMembers";
import TrendingTopics from "./TrendingTopics";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const CommunityDetail = () => {
  const { communityId } = useParams<{ communityId: string }>();
  const [activeTab, setActiveTab] = useState("posts");
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: community, isLoading, error } = useQuery({
    queryKey: ['community', communityId],
    queryFn: async () => await api.get(`/dashboard/communities/${communityId}`),
    enabled: !!communityId
  });

  const joinMutation = useMutation({
    mutationFn: (id: string) => api.post('/dashboard/communities/join', { communityId: id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community', communityId] });
      toast.success(`You have joined ${community?.name}`);
    }
  });

  const handleJoinCommunity = () => {
    if (communityId) joinMutation.mutate(communityId);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full rounded-xl" />
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (error || !community) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground font-medium">Community not found or access denied.</p>
        <Button variant="outline" onClick={() => navigate('/dashboard/communities')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Communities
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="h-64 rounded-xl relative overflow-hidden group">
        <img 
          src={community.banner} 
          alt={community.name}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          width="1200"
          height="400"
          srcSet={`${community.banner}?w=400 400w, ${community.banner}?w=800 800w, ${community.banner}?w=1200 1200w`}
          sizes="(max-width: 768px) 100vw, 1200px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        
        <div className="absolute bottom-0 left-0 p-6 w-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-white">{community.name}</h1>
              <p className="text-white/80 mt-1 max-w-2xl">{community.description}</p>
              
              <div className="flex flex-wrap gap-2 mt-3">
                {community.topics.map(topic => (
                  <span key={topic} className="text-xs bg-primary/80 text-primary-foreground px-2 py-0.5 rounded-full backdrop-blur-sm">
                    {topic}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row gap-3 items-center">
              <div className="flex items-center gap-1 bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm text-white">
                <Users size={16} />
                <span>{community.memberCount.toLocaleString()}</span>
              </div>
              
              <div className="flex items-center gap-1 bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm text-white">
                <MessageSquare size={16} />
                <span>{community.postCount.toLocaleString()}</span>
              </div>
              
              {community.isJoined ? (
                <Button 
                  variant="outline" 
                  className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
                  disabled
                >
                  Joined
                </Button>
              ) : (
                <Button 
                  onClick={handleJoinCommunity}
                  className="bg-primary/90 hover:bg-primary"
                  disabled={joinMutation.isPending}
                >
                  {joinMutation.isPending ? "Joining..." : "Join Community"}
                </Button>
              )}

              {community.websiteUrl && (
                <Button 
                  variant="outline" 
                  size="icon"
                  asChild
                  className="bg-black/30 border-white/20 text-white hover:bg-black/50 backdrop-blur-sm"
                >
                  <a href={community.websiteUrl.startsWith('http') ? community.websiteUrl : `https://${community.websiteUrl}`} target="_blank" rel="noreferrer">
                    <Globe size={18} />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center flex-wrap gap-4">
        <Tabs 
          defaultValue="posts" 
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full md:w-auto"
        >
          <div className="w-full overflow-x-auto no-scrollbar">
            <TabsList className="inline-flex w-max min-w-full justify-start p-1">
              <TabsTrigger value="posts" className="flex items-center gap-2 px-4">
                <MessageSquare size={16} />
                <span>Posts</span>
              </TabsTrigger>
              <TabsTrigger value="trending" className="flex items-center gap-2 px-4">
                <TrendingUp size={16} />
                <span>Trending</span>
              </TabsTrigger>
              <TabsTrigger value="members" className="flex items-center gap-2 px-4">
                <Users size={16} />
                <span>Members</span>
              </TabsTrigger>
              <TabsTrigger value="about" className="flex items-center gap-2 px-4">
                <Info size={16} />
                <span>About</span>
              </TabsTrigger>
            </TabsList>
          </div>
        </Tabs>
        
        <Button onClick={() => setIsCreatingPost(true)} className="flex items-center gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90">
          <PlusCircle size={16} />
          <span>Create Post</span>
        </Button>
      </div>

      {isCreatingPost ? (
        <Card className="border-primary/20 animate-fade-in backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Create a New Post</CardTitle>
            <CardDescription>Share your thoughts with the community</CardDescription>
          </CardHeader>
          <CardContent>
            <CreatePost 
              communityId={communityId!} 
              onCancel={() => setIsCreatingPost(false)}
              onSuccess={() => {
                setIsCreatingPost(false);
                toast.success("Post created successfully!");
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <Tabs value={activeTab}>
          <TabsContent value="posts" className="m-0 animate-fade-in">
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              <div className="xl:col-span-3">
                <PostList communityId={communityId!} />
              </div>
              
              <div className="space-y-6">
                <Card className="overflow-hidden border-secondary/20">
                  <CardHeader className="bg-gradient-to-r from-secondary/10 to-primary/10 pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Calendar size={16} />
                      <span>Upcoming Events</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="bg-primary/10 text-primary rounded-md px-2 py-1 text-center min-w-14">
                          <div className="text-xs">APR</div>
                          <div className="text-lg font-bold">24</div>
                        </div>
                        <div>
                          <h4 className="font-medium">Community Meetup</h4>
                          <p className="text-xs text-muted-foreground">Virtual • 3:00 PM EST</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <div className="bg-secondary/10 text-secondary rounded-md px-2 py-1 text-center min-w-14">
                          <div className="text-xs">MAY</div>
                          <div className="text-lg font-bold">10</div>
                        </div>
                        <div>
                          <h4 className="font-medium">AMA with Community Leaders</h4>
                          <p className="text-xs text-muted-foreground">Discord • 6:00 PM EST</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <div className="bg-accent/10 text-accent rounded-md px-2 py-1 text-center min-w-14">
                          <div className="text-xs">MAY</div>
                          <div className="text-lg font-bold">18</div>
                        </div>
                        <div>
                          <h4 className="font-medium">Hackathon Kickoff</h4>
                          <p className="text-xs text-muted-foreground">Online • All Day</p>
                        </div>
                      </div>
                    </div>
                    
                    <Button variant="ghost" className="w-full mt-4 text-xs">View All Events</Button>
                  </CardContent>
                </Card>
                
                <Card className="overflow-hidden border-primary/20">
                  <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Hash size={16} />
                      <span>Popular Tags</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="rounded-full">
                        #react
                        <span className="ml-1 text-xs text-muted-foreground">(342)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #typescript
                        <span className="ml-1 text-xs text-muted-foreground">(210)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #webdev
                        <span className="ml-1 text-xs text-muted-foreground">(189)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #ai
                        <span className="ml-1 text-xs text-muted-foreground">(156)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #beginner
                        <span className="ml-1 text-xs text-muted-foreground">(112)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #career
                        <span className="ml-1 text-xs text-muted-foreground">(98)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #help
                        <span className="ml-1 text-xs text-muted-foreground">(84)</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="trending" className="m-0 animate-fade-in">
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              <div className="xl:col-span-3">
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold">Trending This Week</h2>
                  <TrendingTopics communityId={communityId!} />
                </div>
              </div>
              
              <div className="space-y-6">
                <Card className="overflow-hidden border-secondary/20">
                  <CardHeader className="bg-gradient-to-r from-secondary/10 to-primary/10 pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Calendar size={16} />
                      <span>Upcoming Events</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="bg-primary/10 text-primary rounded-md px-2 py-1 text-center min-w-14">
                          <div className="text-xs">APR</div>
                          <div className="text-lg font-bold">24</div>
                        </div>
                        <div>
                          <h4 className="font-medium">Community Meetup</h4>
                          <p className="text-xs text-muted-foreground">Virtual • 3:00 PM EST</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <div className="bg-secondary/10 text-secondary rounded-md px-2 py-1 text-center min-w-14">
                          <div className="text-xs">MAY</div>
                          <div className="text-lg font-bold">10</div>
                        </div>
                        <div>
                          <h4 className="font-medium">AMA with Community Leaders</h4>
                          <p className="text-xs text-muted-foreground">Discord • 6:00 PM EST</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <div className="bg-accent/10 text-accent rounded-md px-2 py-1 text-center min-w-14">
                          <div className="text-xs">MAY</div>
                          <div className="text-lg font-bold">18</div>
                        </div>
                        <div>
                          <h4 className="font-medium">Hackathon Kickoff</h4>
                          <p className="text-xs text-muted-foreground">Online • All Day</p>
                        </div>
                      </div>
                    </div>
                    
                    <Button variant="ghost" className="w-full mt-4 text-xs">View All Events</Button>
                  </CardContent>
                </Card>
                
                <Card className="overflow-hidden border-primary/20">
                  <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Hash size={16} />
                      <span>Popular Tags</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="rounded-full">
                        #react
                        <span className="ml-1 text-xs text-muted-foreground">(342)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #typescript
                        <span className="ml-1 text-xs text-muted-foreground">(210)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #webdev
                        <span className="ml-1 text-xs text-muted-foreground">(189)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #ai
                        <span className="ml-1 text-xs text-muted-foreground">(156)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #beginner
                        <span className="ml-1 text-xs text-muted-foreground">(112)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #career
                        <span className="ml-1 text-xs text-muted-foreground">(98)</span>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full">
                        #help
                        <span className="ml-1 text-xs text-muted-foreground">(84)</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="members" className="m-0 animate-fade-in">
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">Community Members</h2>
              <CommunityMembers communityId={communityId!} />
            </div>
          </TabsContent>
          
          <TabsContent value="about" className="m-0 animate-fade-in">
            <CommunityInfo community={community} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default CommunityDetail;
