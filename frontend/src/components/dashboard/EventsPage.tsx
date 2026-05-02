import { useState, useMemo } from "react";
import { 
  Card, 
  CardContent, 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search, 
  Calendar as CalendarIcon
} from "lucide-react";
import { format, isThisMonth, parseISO, startOfMonth } from "date-fns";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { CreateEventDialog } from "./CreateEventDialog";
import { EventCard } from "./EventCard";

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
  createdAt: string;
  isJoined: boolean;
};

const EventsPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: ['events'],
    queryFn: () => api.get('/events'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success("Event deleted successfully!");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to delete event");
    }
  });

  const joinMutation = useMutation({
    mutationFn: (id: string) => api.post(`/events/${id}/join`, {}),
    onSuccess: () => {
      toast.success("Joined event successfully!");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to join event");
    }
  });

  const groupedEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const filtered = events.filter(event => {
      const eventDate = new Date(event.date);
      eventDate.setHours(0, 0, 0, 0);
      
      const matchesSearch = event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.orgName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.location.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesSearch && eventDate >= today;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const groups: Record<string, Event[]> = {};

    filtered.forEach(event => {
      const date = parseISO(event.date);
      let monthKey = "";
      
      if (isThisMonth(date)) {
        monthKey = "This Month";
      } else {
        monthKey = format(date, "MMMM yyyy");
      }

      if (!groups[monthKey]) {
        groups[monthKey] = [];
      }
      groups[monthKey].push(event);
    });

    return groups;
  }, [events, searchTerm]);

  const monthHeaders = Object.keys(groupedEvents);

  return (
    <div className="container mx-auto py-8 space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Upcoming Events
          </h1>
          <p className="text-muted-foreground mt-1 text-lg font-medium">
            Discover community events, workshops, and meetups.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, org, or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-background/50 border-primary/20 focus:border-primary transition-all duration-300"
            />
          </div>
          
          {user && <CreateEventDialog />}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-muted animate-pulse border-2 border-primary/5" />
          ))}
        </div>
      ) : monthHeaders.length === 0 ? (
        <Card className="border-dashed border-2 bg-background/50 py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <div className="bg-primary/10 p-6 rounded-full mb-4">
              <CalendarIcon className="h-12 w-12 text-primary opacity-60" />
            </div>
            <h3 className="text-2xl font-semibold">No events found</h3>
            <p className="text-muted-foreground max-w-xs mt-2 text-lg">
              We couldn't find any events matching your criteria.
            </p>
            {searchTerm && (
              <Button variant="link" onClick={() => setSearchTerm("")} className="mt-4">
                Clear search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-12">
          {monthHeaders.map((month) => (
            <div key={month} className="space-y-6">
              <h2 className="text-3xl font-extrabold tracking-tight border-b pb-2 border-primary/10 inline-block">
                {month}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {groupedEvents[month].map((event) => (
                  <EventCard 
                    key={event.id} 
                    event={event} 
                    currentUserId={user?.id}
                    isJoined={event.isJoined}
                    onDelete={(id) => deleteMutation.mutate(id)}
                    onJoin={(id) => joinMutation.mutate(id)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventsPage;
