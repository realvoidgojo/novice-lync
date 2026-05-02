import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { CreateEventDialog } from "@/components/dashboard/CreateEventDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const AdminEvents = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedEventMembers, setSelectedEventMembers] = useState<any[]>([]);
  const [isMembersDialogOpen, setIsMembersDialogOpen] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await api.get("/events");
      setEvents(response);
    } catch (error) {
      console.error("Error fetching events", error);
      toast.error("Failed to load events");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEventMembers = async (eventId: string) => {
    try {
      setIsLoadingMembers(true);
      const response = await api.get(`/admin/events/${eventId}/attendees`);
      // Extract the user object from the EventAttendee record
      setSelectedEventMembers(response.map((m: any) => m.user));
      setIsMembersDialogOpen(true);
    } catch (error) {
      console.error("Error fetching event members:", error);
      toast.error("Failed to load members");
    } finally {
      setIsLoadingMembers(false);
    }
  };

  const handleDelete = async (eventId: string) => {
    if (!confirm("Are you sure you want to delete this event?")) return;
    
    try {
      await api.delete(`/events/${eventId}`);
      toast.success("Event deleted successfully");
      fetchEvents();
    } catch (error) {
      toast.error("Failed to delete event");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Event Management</h2>
        <CreateEventDialog onSuccess={fetchEvents} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-primary/5 border-primary/20 shadow-sm overflow-hidden relative">
          <div className="absolute top-0 right-0 w-16 h-16 bg-primary/10 blur-2xl -mr-8 -mt-8" />
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Total Events</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-bold text-primary">{events.length}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-emerald-500/5 border-emerald-500/20 shadow-sm overflow-hidden relative">
          <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/10 blur-2xl -mr-8 -mt-8" />
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Global Interest</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-bold text-emerald-600">
              {events.reduce((acc, curr) => acc + (curr._count?.attendees || 0), 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Platform Events</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead className="text-center">Interested</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-medium">{event.name}</TableCell>
                    <TableCell>{format(new Date(event.date), "d/MMM/yyyy")}</TableCell>
                    <TableCell>{event.orgName}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-primary/20">
                          {event.creator?.avatar ? (
                            <img src={event.creator.avatar} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-primary">
                              {event.creator?.fullName?.charAt(0) || 'S'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-foreground leading-none">
                              {event.creator?.fullName || 'System'}
                            </span>
                            {event.creator?.year && (
                              <Badge variant="outline" className="text-[9px] h-3.5 px-1 font-bold bg-primary/5 border-primary/20">
                                Year {event.creator.year}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                              {event.creator?.department || 'Institution'}
                            </span>
                            {event.creator?.githubUsername && (
                              <button 
                                onClick={() => navigate(`/@${event.creator.githubUsername}`)}
                                className="text-[10px] text-primary hover:underline font-bold"
                              >
                                Profile
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="font-bold">
                        {event._count?.attendees || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => fetchEventMembers(event.id)}
                        disabled={isLoadingMembers}
                      >
                        <Users className="h-4 w-4 mr-2" />
                        View Members
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDelete(event.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {events.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                      No events found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Members Dialog */}
      <Dialog open={isMembersDialogOpen} onOpenChange={setIsMembersDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Event Attendees</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {selectedEventMembers.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No attendees found for this event.</p>
            ) : (
              <div className="space-y-4">
                {selectedEventMembers.map((member: any) => (
                  <div key={member.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:border-primary/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border">
                        {member.avatar ? (
                          <img src={member.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-semibold text-primary text-lg">
                            {member.fullName?.charAt(0) || '?'}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-foreground">{member.fullName || 'Unknown User'}</p>
                          {member.year && (
                            <Badge variant="outline" className="text-[10px] h-4 px-1 bg-primary/5">
                              Year {member.year}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {member.department && (
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-secondary text-secondary-foreground uppercase tracking-wider">
                          {member.department}
                        </span>
                      )}
                      {member.githubUsername && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 text-[10px] text-primary hover:text-primary hover:bg-primary/10"
                          onClick={() => navigate(`/@${member.githubUsername}`)}
                        >
                          Profile
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEvents;
