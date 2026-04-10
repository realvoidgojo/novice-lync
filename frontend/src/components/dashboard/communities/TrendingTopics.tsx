
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, MessageSquare, Clock, ArrowUpRight } from "lucide-react";
import { dummyPosts } from "./posts/postData";
import { Post } from "./communityTypes";

interface TrendingTopicsProps {
  communityId: string;
}

const TrendingTopics = ({ communityId }: TrendingTopicsProps) => {
  const [timeFilter, setTimeFilter] = useState<'day' | 'week' | 'month'>('week');
  
  // Filter posts by community
  const communityPosts = dummyPosts.filter(post => post.communityId === communityId);
  
  // Sort posts by likes and get top ones
  const trendingPosts = [...communityPosts]
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 5);
    
  // Group posts by tags
  const postsByTag = communityPosts.reduce((acc, post) => {
    post.tags.forEach(tag => {
      if (!acc[tag]) {
        acc[tag] = [];
      }
      acc[tag].push(post);
    });
    return acc;
  }, {} as Record<string, Post[]>);
  
  // Get trending tags sorted by total likes
  const trendingTags = Object.entries(postsByTag)
    .map(([tag, posts]) => ({
      tag,
      posts: posts.length,
      likes: posts.reduce((sum, post) => sum + post.likes, 0),
    }))
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button 
            variant={timeFilter === 'day' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setTimeFilter('day')}
          >
            Today
          </Button>
          <Button 
            variant={timeFilter === 'week' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setTimeFilter('week')}
          >
            This Week
          </Button>
          <Button 
            variant={timeFilter === 'month' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setTimeFilter('month')}
          >
            This Month
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-lg font-medium flex items-center gap-2">
            <TrendingUp size={18} className="text-primary" />
            <span>Trending Posts</span>
          </h3>
          
          <div className="space-y-4">
            {trendingPosts.map((post, index) => (
              <Card key={post.id} className={`overflow-hidden transition-all hover:shadow-md hover:-translate-y-1 ${index === 0 ? 'border-primary/30 bg-primary/5' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center text-center min-w-10">
                      <div className="text-2xl font-bold text-primary">{index + 1}</div>
                      <div className="text-xs text-muted-foreground">Rank</div>
                    </div>
                    
                    <div className="flex-1">
                      <h4 className="font-medium line-clamp-2">{post.title}</h4>
                      <div className="flex items-center text-xs text-muted-foreground mt-1">
                        <span>By {post.authorName}</span>
                        <span className="mx-1">•</span>
                        <div className="flex items-center">
                          <MessageSquare size={12} className="mr-1" />
                          {post.comments}
                        </div>
                        <span className="mx-1">•</span>
                        <div className="flex items-center">
                          <Clock size={12} className="mr-1" />
                          {new Date(post.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-1 mt-2">
                        {post.tags.slice(0, 3).map(tag => (
                          <span key={tag} className="text-xs bg-secondary/10 text-secondary-foreground px-1.5 py-0.5 rounded-full">
                            #{tag}
                          </span>
                        ))}
                        {post.tags.length > 3 && (
                          <span className="text-xs text-muted-foreground">+{post.tags.length - 3} more</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-center bg-muted/30 rounded-lg px-2 py-1 min-w-16 text-center">
                      <span className="text-lg font-semibold">{post.likes}</span>
                      <span className="text-xs text-muted-foreground">Likes</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
        
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <TrendingUp size={18} className="text-secondary" />
              <span>Trending Tags</span>
            </h3>
            
            <div className="grid grid-cols-2 gap-3">
              {trendingTags.map((tagData, index) => (
                <Card 
                  key={tagData.tag} 
                  className={`overflow-hidden transition-all hover:shadow-md hover:-translate-y-1 ${
                    index === 0 ? 'col-span-2 border-secondary/30 bg-secondary/5' : ''
                  }`}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">#{tagData.tag}</h4>
                      <p className="text-xs text-muted-foreground">{tagData.posts} posts</p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="bg-muted/30 rounded-lg px-2 py-1 text-center">
                        <span className="text-sm font-semibold">{tagData.likes}</span>
                        <span className="text-xs text-muted-foreground ml-1">likes</span>
                      </div>
                      
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <ArrowUpRight size={16} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          
          <Card className="overflow-hidden border-accent/20">
            <CardContent className="p-4">
              <h3 className="text-lg font-medium mb-3">Engagement Statistics</h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Post Activity</span>
                    <span>78%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary to-secondary rounded-full" style={{ width: '78%' }}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Comment Activity</span>
                    <span>64%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-secondary to-accent rounded-full" style={{ width: '64%' }}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>User Growth</span>
                    <span>92%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-accent to-primary rounded-full" style={{ width: '92%' }}></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TrendingTopics;
