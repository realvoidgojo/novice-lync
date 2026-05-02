import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { 
  Building2, 
  MapPin, 
  Calendar as CalendarIcon, 
  Trash2, 
  CalendarPlus,
  DollarSign,
  Check,
  Plus
} from "lucide-react";
import { format } from "date-fns";
import { cn, getFaviconUrl } from "@/lib/utils";

type Event = {
  id: string;
  orgName: string;
  name: string;
  location: string;
  date: string;
  venue: string;
  isFree: boolean;
  price: number | null;
  websiteUrl: string;
  creatorId: string;
};

interface EventCardProps {
  event: Event;
  currentUserId?: string;
  onDelete: (id: string) => void;
  onJoin?: (id: string) => void;
  isJoined?: boolean;
}

export function EventCard({ event, currentUserId, onDelete, onJoin, isJoined: initialJoined }: EventCardProps) {
  const isCreator = currentUserId === event.creatorId;
  const [isJoined, setIsJoined] = useState(initialJoined || false);

  const getGCalUrl = (event: Event) => {
    const dateStr = format(new Date(event.date), "yyyyMMdd");
    const text = encodeURIComponent(event.name);
    const details = encodeURIComponent(`Read more at: ${event.websiteUrl}`);
    const location = encodeURIComponent(`${event.venue}, ${event.location}`);
    const dates = `${dateStr}/${dateStr}`;
    return `https://calendar.google.com/calendar/u/0/r/eventedit?text=${text}&details=${details}&location=${location}&dates=${dates}`;
  };

  const handleJoin = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onJoin && !isJoined) {
      onJoin(event.id);
      setIsJoined(true);
    }
  };

  const handleCardClick = () => {
    window.open(event.websiteUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card 
      onClick={handleCardClick}
      className={cn(
        "group relative flex flex-col h-full bg-card border-primary/10 transition-all duration-500 cursor-pointer overflow-hidden",
        "hover:shadow-[0_0_20px_-5px_rgba(var(--primary-rgb),0.3)] hover:border-primary/40"
      )}
    >
      {/* Subtle Hover Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      {/* Corner Glow Effect */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 blur-3xl rounded-full -mr-10 -mt-10 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

      {/* Top Row: Org Badge & Favicon + Delete Button */}
      <div className="p-4 flex items-center justify-between pb-2 z-10">
        <div className="flex items-center gap-2 border border-foreground/10 bg-background/50 rounded-lg px-2 py-1 pr-3 shadow-sm">
           <div className="h-6 w-6 rounded-md border border-primary/5 bg-background p-1 flex items-center justify-center overflow-hidden">
            <img 
              src={getFaviconUrl(event.websiteUrl)}
              alt=""
              className="w-full h-full object-contain rounded-[1px]"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://www.google.com/s2/favicons?domain=github.com&sz=128';
              }}
            />
          </div>
          <span className="text-[10px] font-bold tracking-tight text-foreground/80 uppercase">
            {event.orgName}
          </span>
        </div>
        
        <div className="flex items-center gap-1">
          {isCreator && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Event?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action will permanently remove this event.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => onDelete(event.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Middle: Event Name */}
      <div className="px-5 py-2 z-10">
        <h3 className="text-xl font-bold leading-tight tracking-tight text-foreground/90 group-hover:text-primary transition-colors duration-300">
          {event.name}
        </h3>
      </div>

      {/* Badges Row */}
      <div className="px-5 py-2 flex flex-wrap items-center gap-2 z-10">
        <div className="flex items-center gap-1 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">
          <MapPin size={10} />
          {event.location}
        </div>
        
        <div className="flex items-center gap-1 bg-blue-500/10 text-blue-600 border border-blue-500/20 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">
          <CalendarIcon size={10} />
          {format(new Date(event.date), "d/MMM/yyyy")}
        </div>

        <div className={cn(
          "flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border",
          event.isFree 
            ? "bg-amber-500/10 text-amber-600 border-amber-500/20" 
            : "bg-blue-500/10 text-blue-600 border-blue-500/20"
        )}>
          {event.isFree ? (
            "Free Entry"
          ) : (
            <span className="flex items-center gap-1">
              <DollarSign size={10} />
              ₹{event.price}
            </span>
          )}
        </div>
      </div>

      {/* Venue Row */}
      <div className="px-5 pb-4 mt-3 flex flex-col gap-4 z-10">
        <div className="flex items-start gap-2 text-muted-foreground/70">
          <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0 mt-0.5" />
          <span className="text-[11px] leading-relaxed font-medium line-clamp-2 italic">{event.venue}</span>
        </div>
        
        <div className="flex items-center justify-between gap-3 pt-1">
          {onJoin && (
            <Button 
              variant={isJoined ? "outline" : "default"}
              size="sm"
              className={cn(
                "h-8 text-[11px] font-bold px-4 transition-all duration-300 rounded-lg",
                isJoined 
                  ? "bg-green-500/10 text-green-600 border-green-500/30 hover:bg-green-500/20" 
                  : "bg-primary hover:bg-primary/90 shadow-sm"
              )}
              onClick={handleJoin}
            >
              {isJoined ? (
                <span className="flex items-center gap-1.5">
                  <Check size={12} className="animate-in zoom-in duration-300" />
                  Interested
                </span>
              ) : (
                "I'm Interested"
              )}
            </Button>
          )}

          <a 
            href={getGCalUrl(event)}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-md bg-background/50 border border-foreground/10 text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all shadow-sm"
            onClick={(e) => e.stopPropagation()}
            title="Add to Google Calendar"
          >
            <CalendarPlus size={16} />
          </a>
        </div>
      </div>
    </Card>
  );
}

function Globe({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20"/><path d="M2 12h20"/><path d="M12 2a14.5 14.5 0 0 1 0 20"/>
    </svg>
  );
}
