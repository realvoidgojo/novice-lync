import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, MapPin, Globe, ArrowRight, Share2, ExternalLink } from "lucide-react";
import { Community } from "./communityTypes";
import { getFaviconUrl, parseSocialIcons } from "@/utils/communityUtils";
import { Separator } from "@/components/ui/separator";

interface CommunityCardProps {
  community: Community;
  onClick: () => void;
  onJoin: (e: React.MouseEvent) => void;
  isMember?: boolean;
  isViewOnly?: boolean;
}

const CommunityCard = ({ community, onClick, onJoin, isMember, isViewOnly }: CommunityCardProps) => {
  // Safe parsing of social links
  const rawSocialLinks = community.socialLinks || [];
  const socialLinksArray = Array.isArray(rawSocialLinks) 
    ? rawSocialLinks 
    : Object.values(rawSocialLinks);
    
  const icons = parseSocialIcons(socialLinksArray as string[]);

  const handleCardClick = (e: React.MouseEvent) => {
    // Prevent navigation if clicking on a link or button inside the card
    if ((e.target as HTMLElement).closest('a') || (e.target as HTMLElement).closest('button')) {
      return;
    }
    onClick();
  };

  return (
    <Card 
      onClick={handleCardClick}
      className="group relative overflow-hidden h-full flex flex-col cursor-pointer border-slate-800 bg-slate-900/40 hover:bg-slate-900/60 hover:border-primary/30 transition-all duration-300 shadow-xl rounded-2xl"
    >
      <div className="p-6 flex flex-col flex-1">
        {/* Header Section: Logo + Title/Location */}
        <div className="flex items-start gap-5 mb-6">
          <div className="h-20 w-20 rounded-full bg-slate-950 border-2 border-primary/20 p-3 shrink-0 flex items-center justify-center group-hover:border-primary/50 transition-colors shadow-2xl relative">
            <div className="absolute inset-0 rounded-full bg-primary/5 blur-md" />
            <img 
              src={getFaviconUrl(community.websiteUrl)} 
              alt={community.name}
              className="w-full h-full object-contain relative z-10"
            />
          </div>
          
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center justify-between min-w-0">
              <h3 className="font-black text-xl tracking-tight text-slate-100 group-hover:text-primary transition-colors truncate pr-2">
                {community.name}
              </h3>
              {community.websiteUrl && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-full shrink-0"
                  asChild
                  onClick={(e) => e.stopPropagation()}
                >
                  <a href={community.websiteUrl.startsWith('http') ? community.websiteUrl : `https://${community.websiteUrl}`} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              )}
            </div>
            
            <div className="flex flex-wrap gap-2">
              {community.type === 'LOCAL' ? (
                <Badge variant="outline" className="text-[9px] px-2.5 py-0.5 font-black bg-amber-500/10 border-amber-500/20 text-amber-500 uppercase tracking-widest">
                  Local
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[9px] px-2.5 py-0.5 font-black bg-blue-500/10 border-blue-500/20 text-blue-400 uppercase tracking-widest">
                  Global
                </Badge>
              )}

              {community.location && community.location.length > 0 && community.location.map((loc) => (
                <Badge 
                  key={loc} 
                  variant="outline" 
                  className="text-[9px] px-2.5 py-0.5 font-black bg-emerald-500/10 border-emerald-500/20 text-emerald-400 uppercase tracking-widest"
                >
                  {loc}
                </Badge>
              ))}
              
              {community.domain && community.domain.trim() !== "" && (
                <Badge variant="outline" className="text-[9px] px-2.5 py-0.5 font-black border-slate-800 text-slate-500 uppercase tracking-widest">
                  {community.domain}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Body Section: Description */}
        <div className="flex-1">
          <p className="text-sm text-slate-400 leading-relaxed font-medium opacity-80 group-hover:opacity-100 transition-opacity">
            {community.description}
          </p>
        </div>

        {/* Separator Line */}
        <Separator className="my-6 bg-slate-800/50" />

        {/* Footer Section: Social Icons + Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {icons.length > 0 ? (
              icons.slice(0, 4).map((social, idx) => (
                <a 
                  key={idx}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-slate-500 hover:text-primary transition-colors p-1 rounded-md hover:bg-primary/10"
                  title={social.label}
                >
                  <div className="w-5 h-5">
                    {social.icon}
                  </div>
                </a>
              ))
            ) : (
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">No Links</span>
            )}
          </div>

          <div className="flex items-center gap-4">
          </div>
        </div>
      </div>
    </Card>
  );
};

export default CommunityCard;
