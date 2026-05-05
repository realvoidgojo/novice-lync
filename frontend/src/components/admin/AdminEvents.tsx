import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { CreateEventDialog } from "@/components/dashboard/CreateEventDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Users, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const AdminEvents = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [memberSearchTerm, setMemberSearchTerm] = useState("");
  const [selectedEventMembers, setSelectedEventMembers] = useState<any[]>([]);
  const [isMembersDialogOpen, setIsMembersDialogOpen] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const activeEvents = events.filter(e => new Date(e.date) >= new Date(new Date().setHours(0,0,0,0)));
  const pastEvents = events.filter(e => new Date(e.date) < new Date(new Date().setHours(0,0,0,0)));

  const filteredMembers = selectedEventMembers.filter(member => 
    member.fullName?.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
    member.email?.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
    member.department?.toLowerCase().includes(memberSearchTerm.toLowerCase())
  );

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
      setMemberSearchTerm(""); // Reset search when opening new event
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
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-4 sm:p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <Calendar size={24} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Event Management</h1>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm font-medium ml-1">
            Organize institutional workshops and track student interest
          </p>
        </div>
        <div className="flex justify-center lg:justify-end">
          <CreateEventDialog onSuccess={fetchEvents} />
        </div>
      </div>



      <Card className="bg-card/30 border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 border-b border-border py-4 px-6">
          <CardTitle className="text-sm font-bold text-muted-foreground">
            Platform Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="w-full overflow-x-auto no-scrollbar">
              <Table className="min-w-[800px]">
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="text-xs font-bold py-4 text-foreground">Event Name</TableHead>
                    <TableHead className="text-xs font-bold text-foreground">Date</TableHead>
                    <TableHead className="text-xs font-bold text-foreground">Organization</TableHead>
                    <TableHead className="text-xs font-bold text-foreground">Created By</TableHead>
                    <TableHead className="text-center text-xs font-bold text-foreground">Students</TableHead>
                    <TableHead className="text-right text-xs font-bold text-foreground pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeEvents.map((event) => (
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
                                  onClick={() => navigate(`/u/@${event.creator.githubUsername}`)}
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
                  {activeEvents.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                        No live events found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Past Events Archive */}
      {pastEvents.length > 0 && (
        <Card className="opacity-80 bg-card/20 border-border shadow-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between bg-muted/20 border-b border-border py-3 px-6">
            <CardTitle className="text-sm font-bold text-muted-foreground">Past Event Records</CardTitle>
            <Badge variant="outline" className="text-[10px] font-bold bg-muted border-border">Archive</Badge>
          </CardHeader>
          <CardContent>
            <div className="w-full overflow-x-auto no-scrollbar">
              <Table className="min-w-[800px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Event Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead className="text-center">Students</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pastEvents.map((event) => (
                    <TableRow key={event.id} className="bg-muted/30">
                      <TableCell className="font-medium text-muted-foreground">{event.name}</TableCell>
                      <TableCell className="text-muted-foreground">{format(new Date(event.date), "d/MMM/yyyy")}</TableCell>
                      <TableCell className="text-muted-foreground">{event.orgName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3 opacity-70">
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
                                  onClick={() => navigate(`/u/@${event.creator.githubUsername}`)}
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
                        <Badge variant="outline" className="font-bold opacity-60">
                          {event._count?.attendees || 0}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => fetchEventMembers(event.id)}
                          disabled={isLoadingMembers}
                        >
                          Records
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => handleDelete(event.id)}
                        >
                          Purge
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Members Dialog */}
      <Dialog open={isMembersDialogOpen} onOpenChange={setIsMembersDialogOpen}>
        <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              Interested Students
            </DialogTitle>
            <div className="relative mt-4">
              <Input
                placeholder="Search students by name, email or dept..."
                value={memberSearchTerm}
                onChange={(e) => setMemberSearchTerm(e.target.value)}
                className="pl-4 bg-muted/50 border-primary/10"
              />
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 pt-2">
            {filteredMembers.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">
                {selectedEventMembers.length === 0 
                  ? "No students have joined this event yet." 
                  : "No students match your search criteria."}
              </p>
            ) : (
              <div className="space-y-3">
                {filteredMembers.map((member: any) => (
                  <div key={member.id} className="flex items-center justify-between p-3 rounded-xl border bg-card/50 hover:border-primary/30 transition-all hover:bg-card">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-primary/5">
                        {member.avatar ? (
                          <img src={member.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-bold text-primary">
                            {member.fullName?.charAt(0) || '?'}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-foreground">{member.fullName || 'Unknown User'}</p>
                          {member.year && (
                            <Badge variant="outline" className="text-[9px] h-3.5 px-1 bg-primary/5 font-bold">
                              Year {member.year}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {member.department && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground uppercase tracking-wider">
                          {member.department}
                        </span>
                      )}
                      {member.githubUsername && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 text-[10px] text-primary hover:text-primary hover:bg-primary/10 font-bold"
                          onClick={() => navigate(`/u/@${member.githubUsername}`)}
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
