
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, Users, ArrowRight } from "lucide-react";
import { Community } from "./communityTypes";

interface CommunityCardProps {
  community: Community;
  isMember: boolean;
  onClick?: () => void;
  onJoin?: () => void;
}

const CommunityCard = ({ community, isMember, onClick, onJoin }: CommunityCardProps) => {
  return (
    <Card className="overflow-hidden h-full border group hover:shadow-md transition-all duration-300">
      <CardContent className="p-0 flex flex-col h-full">
        <div 
          className="h-28 bg-cover bg-center relative"
          style={{ backgroundImage: `url(${community.banner})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          
          <div className="absolute bottom-0 left-0 p-4">
            <h3 className="text-lg font-semibold tracking-tight text-white mb-1">
              {community.name}
            </h3>
            
            <div className="flex flex-wrap gap-1">
              {community.topics.slice(0, 2).map(topic => (
                <span key={topic} className="text-xs bg-primary/80 text-primary-foreground px-2 py-0.5 rounded-full">
                  {topic}
                </span>
              ))}
              {community.topics.length > 2 && (
                <span className="text-xs bg-muted/80 text-white px-2 py-0.5 rounded-full">
                  +{community.topics.length - 2}
                </span>
              )}
            </div>
          </div>
        </div>
        
        <div className="p-4 flex-1 flex flex-col">
          <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
            {community.description}
          </p>
          
          <div className="mt-auto flex justify-between items-center">
            <div className="flex gap-3">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Users size={14} />
                <span className="text-xs">{community.memberCount.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <MessageSquare size={14} />
                <span className="text-xs">{community.postCount.toLocaleString()}</span>
              </div>
            </div>
            
            <div>
              {isMember ? (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={onClick}
                  className="group-hover:translate-x-1 transition-transform"
                >
                  View <ArrowRight size={14} className="ml-1" />
                </Button>
              ) : (
                <Button size="sm" onClick={onJoin}>
                  Join
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CommunityCard;
