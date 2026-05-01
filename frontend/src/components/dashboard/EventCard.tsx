import { Card } from "@/components/ui/card";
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
  DollarSign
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
}

export function EventCard({ event, currentUserId, onDelete, onJoin }: EventCardProps) {
  const isCreator = currentUserId === event.creatorId;

  const handleCardClick = () => {
    window.open(event.websiteUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card 
      onClick={handleCardClick}
      className="group relative flex flex-col h-full bg-card hover:bg-accent/40 border-primary/10 hover:border-primary/50 transition-all duration-300 cursor-pointer overflow-hidden"
    >
      {/* Top Row: Org Badge & Favicon + Delete Button */}
      <div className="p-5 flex items-center justify-between pb-2">
        <Badge variant="outline" className="text-muted-foreground border-primary/10 flex items-center gap-1.5 px-3 py-1 font-medium bg-background/50">
          <Building2 className="h-3 w-3" />
          {event.orgName}
        </Badge>
        
        <div className="flex items-center gap-2">
          {isCreator && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete your
                    event and all associated data.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => onDelete(event.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete Event
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <div className="h-8 w-8 rounded-lg border border-primary/10 bg-background/80 p-1 flex items-center justify-center overflow-hidden shadow-sm group-hover:bg-background transition-colors">
            {event.websiteUrl ? (
              <img 
                src={getFaviconUrl(event.websiteUrl)}
                alt=""
                className="w-full h-full object-contain rounded-[2px]"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://www.google.com/s2/favicons?domain=github.com&sz=128';
                }}
              />
            ) : (
              <Globe className="h-4 w-4 text-primary" />
            )}
          </div>
        </div>
      </div>

      {/* Middle: Event Name */}
      <div className="px-5 py-2">
        <h3 className="text-2xl font-bold leading-tight group-hover:text-primary transition-colors">
          {event.name}
        </h3>
      </div>

      {/* Badges Row */}
      <div className="px-5 py-3 flex flex-wrap items-center gap-2">
        {/* Location Badge */}
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 px-3 py-1 text-xs font-semibold">
          <MapPin className="h-3 w-3 mr-1.5" />
          {event.location}
        </Badge>
        
        {/* Date Badge */}
        <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20 px-3 py-1 text-xs font-semibold">
          <CalendarIcon className="h-3 w-3 mr-1.5" />
          {format(new Date(event.date), "yyyy-MM-dd")}
        </Badge>

        {/* Price Badge */}
        <Badge 
          className={cn(
            "px-3 py-1 text-xs font-semibold",
            event.isFree 
              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" 
              : "bg-amber-500/10 text-amber-500 border-amber-500/20"
          )}
        >
          {event.isFree ? "Free Entry" : `₹${event.price || "Paid"}`}
        </Badge>

        {/* Calendar Action */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-7 w-7 ml-auto text-primary hover:bg-primary/10"
          onClick={(e) => {
            e.stopPropagation();
            handleCardClick();
          }}
        >
          <CalendarPlus className="h-4 w-4" />
        </Button>
      </div>

      {/* Venue Row */}
      <div className="px-5 pb-5 mt-auto flex flex-col gap-4">
        <div className="flex items-start gap-2.5 text-muted-foreground">
          <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span className="text-sm leading-relaxed font-medium line-clamp-1">{event.venue}</span>
        </div>
        {onJoin && (
          <Button 
            variant="default"
            className="w-full font-semibold"
            onClick={(e) => {
              e.stopPropagation();
              onJoin(event.id);
            }}
          >
            Join Event
          </Button>
        )}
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
