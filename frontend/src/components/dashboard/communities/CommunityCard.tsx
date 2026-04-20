import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, ExternalLink, MapPin, Globe, Instagram, Github, Twitter, MessageCircle, ArrowRight } from "lucide-react";
import { Community } from "./communityTypes";
import { getFaviconUrl } from "@/lib/utils";

interface CommunityCardProps {
  community: Community;
  onClick: () => void;
  onJoin: (e: React.MouseEvent) => void;
  isMember?: boolean;
  isViewOnly?: boolean;
}

const CommunityCard = ({ community, onClick, onJoin, isMember, isViewOnly }: CommunityCardProps) => {
  const socialIcons: Record<string, any> = {
    twitter: Twitter,
    discord: MessageCircle,
    instagram: Instagram,
    github: Github,
    linkedin: Globe,
    whatsapp: MessageCircle
  };

  return (
    <Card 
      onClick={onClick}
      className="group relative overflow-hidden h-full flex flex-col cursor-pointer border-border/50 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 bg-card/50 backdrop-blur-sm"
    >
      {/* Banner / Header Gradient */}
      <div className="h-20 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent relative">
        <div className="absolute inset-0 bg-grid-white/5 opacity-20" />
      </div>
      
      {/* Content wrapper */}
      <div className="px-6 pb-6 mt-[-32px] flex flex-col flex-1 relative z-10">
        <div className="mb-4 flex justify-between items-end">
          <div className="h-16 w-16 rounded-xl bg-background shadow-lg border-2 border-primary/20 p-2 overflow-hidden flex items-center justify-center transform transition-transform group-hover:scale-105 duration-300">
            <img 
              src={getFaviconUrl(community.websiteUrl || `https://${community.name.toLowerCase().replace(/\s/g, '')}.com`)} 
              alt={community.name}
              className="w-full h-full object-contain"
            />
          </div>
          
          <div className="flex gap-1.5 translate-y-[-8px]">
            {community.socialLinks && Object.entries(community.socialLinks).map(([platform, url]) => {
              if (!url) return null;
              const Icon = socialIcons[platform] || ExternalLink;
              return (
                <a 
                  key={platform}
                  href={url as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="p-1.5 rounded-full bg-muted/80 hover:bg-primary/20 hover:text-primary transition-colors border border-border/50"
                  title={platform}
                >
                  <Icon size={14} />
                </a>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 flex-1">
          <div>
            <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">
              {community.name}
            </h3>
            
            {community.location && community.location.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {community.location.map((loc) => (
                  <Badge 
                    key={loc} 
                    variant="outline" 
                    className="text-[10px] px-1.5 py-0 font-normal bg-muted/30 border-primary/10 text-muted-foreground flex items-center gap-1"
                  >
                    <MapPin size={10} />
                    {loc}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
            {community.description}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10 text-[10px] uppercase tracking-wider font-bold">
              {community.topics?.[0] || 'Community'}
            </Badge>
          </div>
        </div>

        <div className="pt-6 flex items-center justify-between border-t border-border/40 mt-4">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Users size={16} />
            <span className="text-xs font-semibold tabular-nums">{community.memberCount.toLocaleString()}</span>
          </div>
          
          {!isViewOnly ? (
            <div className="flex items-center gap-2">
              {isMember ? (
                <Button 
                  size="sm"
                  variant="outline"
                  className="h-8 px-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                >
                  View <ArrowRight size={14} />
                </Button>
              ) : (
                <Button 
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onJoin(e);
                  }}
                  className="h-8 px-4 font-medium transition-all bg-primary shadow-sm hover:shadow-primary/20"
                >
                  Join Now
                </Button>
              )}
            </div>
          ) : (
            <div className="text-[10px] text-muted-foreground italic flex items-center gap-1">
              <Globe size={12} />
              Viewing mode
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default CommunityCard;
