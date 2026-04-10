
import { useState } from "react";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardFooter,
  CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calendar,
  CalendarClock, 
  ChevronDown, 
  Edit2, 
  Filter,
  ImageIcon, 
  MapPin, 
  Plus, 
  Search, 
  Tag, 
  User, 
  Users
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";

// Type definitions
type EventType = {
  id: string;
  name: string;
  location: string;
  date: Date;
  conductedBy: string;
  domain: string[];
  description: string;
  image: string;
  teams: TeamType[];
};

type TeamType = {
  id: string;
  eventId: string;
  name: string;
  owner: string;
  members: string[];
  requiredSkills: string[];
  requests: RequestType[];
};

type RequestType = {
  id: string;
  userId: string;
  userName: string;
  userImage: string;
  skills: string[];
  status: "pending" | "accepted" | "rejected";
};

// Validation schemas
const eventFormSchema = z.object({
  name: z.string().min(3, {
    message: "Event name must be at least 3 characters.",
  }),
  location: z.string().min(3, {
    message: "Location must be at least 3 characters.",
  }),
  date: z.date({
    required_error: "A date is required.",
  }),
  conductedBy: z.string().min(3, {
    message: "Organizer must be at least 3 characters.",
  }),
  domain: z.array(z.string()).min(1, {
    message: "Select at least one domain.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  image: z.string().optional(),
});

const teamFormSchema = z.object({
  name: z.string().min(3, {
    message: "Team name must be at least 3 characters.",
  }),
  requiredSkills: z.array(z.string()).min(1, {
    message: "Select at least one required skill.",
  }),
});

// Mock data
const DOMAINS = [
  "Web Development",
  "Mobile Development",
  "AI/ML",
  "Data Science",
  "Blockchain",
  "Cybersecurity",
  "UI/UX Design",
  "Cloud Computing",
  "IoT",
  "Game Development",
];

const SKILLS = [
  "JavaScript",
  "Python",
  "React",
  "Node.js",
  "Java",
  "Angular",
  "Vue.js",
  "Flutter",
  "Docker",
  "Kubernetes",
  "AWS",
  "Firebase",
  "MongoDB",
  "SQL",
  "Swift",
  "Kotlin",
  "C++",
  "C#",
  "Ruby",
  "PHP",
  "TypeScript",
  "Figma",
  "Adobe XD",
  "Git",
  "GraphQL",
  "TensorFlow",
  "PyTorch",
];

// Mock events data
const mockEvents: EventType[] = [
  {
    id: "1",
    name: "DEV Hackathon 2025",
    location: "Campus Center",
    date: new Date("2025-05-20T09:00:00"),
    conductedBy: "Computer Science Department",
    domain: ["Web Development", "AI/ML"],
    description: "A 48-hour hackathon focused on building innovative solutions for educational challenges.",
    image: "https://images.unsplash.com/photo-1605810230434-7631ac76ec81?w=800&auto=format&fit=crop",
    teams: [
      {
        id: "t1",
        eventId: "1",
        name: "CodeCrafters",
        owner: "John Doe",
        members: ["John Doe", "Anna Smith"],
        requiredSkills: ["JavaScript", "React", "Node.js"],
        requests: [
          {
            id: "r1",
            userId: "u3",
            userName: "Michael Brown",
            userImage: "https://i.pravatar.cc/150?u=michael",
            skills: ["JavaScript", "Python", "MongoDB"],
            status: "pending"
          }
        ]
      },
      {
        id: "t2",
        eventId: "1",
        name: "Data Wizards",
        owner: "Emma Wilson",
        members: ["Emma Wilson"],
        requiredSkills: ["Python", "TensorFlow", "SQL"],
        requests: []
      }
    ]
  },
  {
    id: "2",
    name: "Mobile App Challenge",
    location: "Innovation Hub",
    date: new Date("2025-06-15T10:00:00"),
    conductedBy: "Tech Innovation Club",
    domain: ["Mobile Development", "UI/UX Design"],
    description: "Design and develop a mobile app that solves a real-world problem in just 24 hours.",
    image: "https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?w=800&auto=format&fit=crop",
    teams: [
      {
        id: "t3",
        eventId: "2",
        name: "App Innovators",
        owner: "Lisa Johnson",
        members: ["Lisa Johnson", "Robert Chen"],
        requiredSkills: ["Flutter", "Figma", "Firebase"],
        requests: []
      }
    ]
  },
  {
    id: "3",
    name: "AI for Social Good",
    location: "Virtual Event",
    date: new Date("2025-07-10T13:00:00"),
    conductedBy: "AI Research Lab",
    domain: ["AI/ML", "Data Science"],
    description: "Use AI to create projects that have a positive social impact. Open to beginners and experts alike.",
    image: "https://images.unsplash.com/photo-1500673922987-e212871fec22?w=800&auto=format&fit=crop",
    teams: []
  }
];

// Main component
const EventsPage = () => {
  const [events, setEvents] = useState<EventType[]>(mockEvents);
  const [selectedEvent, setSelectedEvent] = useState<EventType | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<TeamType | null>(null);
  const [activeTab, setActiveTab] = useState("all-events");
  const [filterDomains, setFilterDomains] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showNewTeamDialog, setShowNewTeamDialog] = useState(false);
  
  // Event creation form
  const eventForm = useForm<z.infer<typeof eventFormSchema>>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: "",
      location: "",
      conductedBy: "",
      domain: [],
      description: "",
      image: "",
    },
  });

  // Team creation form
  const teamForm = useForm<z.infer<typeof teamFormSchema>>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: {
      name: "",
      requiredSkills: [],
    },
  });

  // Filter events by domain and search term
  const filteredEvents = events.filter(event => {
    // Filter by domain if any domains are selected
    const domainMatch = filterDomains.length === 0 || 
      event.domain.some(domain => filterDomains.includes(domain));
    
    // Filter by search term
    const searchMatch = event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.conductedBy.toLowerCase().includes(searchTerm.toLowerCase());
    
    return domainMatch && searchMatch;
  });

  // Handle event creation
  const onEventSubmit = (formData: z.infer<typeof eventFormSchema>) => {
    // Fix: Explicitly cast all required properties to ensure they're not optional
    const newEvent: EventType = {
      id: `e${events.length + 1}`,
      name: formData.name, // Explicitly assign to ensure it's not optional
      location: formData.location, // Explicitly assign
      date: formData.date, // Explicitly assign
      conductedBy: formData.conductedBy, // Explicitly assign
      domain: formData.domain, // Explicitly assign
      description: formData.description, // Explicitly assign
      image: formData.image || "https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=800&auto=format&fit=crop", // Provide default for optional
      teams: [], // Initialize with empty array
    };
    
    setEvents([...events, newEvent]);
    toast.success("Event created successfully!");
    eventForm.reset();
  };

  // Handle team creation
  const onTeamSubmit = (data: z.infer<typeof teamFormSchema>) => {
    if (!selectedEvent) return;
    
    const newTeam: TeamType = {
      id: `t${selectedEvent.teams.length + 1}`,
      eventId: selectedEvent.id,
      name: data.name,
      owner: "Current User", // Would come from auth in a real app
      members: ["Current User"],
      requiredSkills: data.requiredSkills,
      requests: [],
    };
    
    const updatedEvents = events.map(event => 
      event.id === selectedEvent.id 
        ? { ...event, teams: [...event.teams, newTeam] } 
        : event
    );
    
    setEvents(updatedEvents);
    setSelectedEvent({
      ...selectedEvent,
      teams: [...selectedEvent.teams, newTeam]
    });
    
    toast.success("Team created successfully!");
    teamForm.reset();
    setShowNewTeamDialog(false);
  };

  // Handle join team request
  const handleJoinTeamRequest = (teamId: string) => {
    if (!selectedEvent) return;
    
    const mockRequest: RequestType = {
      id: `r${Math.random().toString(36).substr(2, 9)}`,
      userId: "current-user-id",
      userName: "Current User",
      userImage: "https://i.pravatar.cc/150?u=current",
      skills: ["JavaScript", "React", "Node.js"],
      status: "pending"
    };
    
    const updatedEvents = events.map(event => {
      if (event.id === selectedEvent.id) {
        const updatedTeams = event.teams.map(team => {
          if (team.id === teamId) {
            // Check if user already sent a request or is a member
            const alreadyRequested = team.requests.some(req => req.userId === mockRequest.userId);
            const alreadyMember = team.members.includes(mockRequest.userName);
            
            if (alreadyRequested || alreadyMember) {
              toast.error(alreadyMember ? "You are already a member of this team" : "You have already requested to join this team");
              return team;
            }
            
            return {
              ...team,
              requests: [...team.requests, mockRequest]
            };
          }
          return team;
        });
        
        return {
          ...event,
          teams: updatedTeams
        };
      }
      return event;
    });
    
    setEvents(updatedEvents);
    
    // Update the selected event
    const updatedEvent = updatedEvents.find(e => e.id === selectedEvent.id) || null;
    setSelectedEvent(updatedEvent);
    
    toast.success("Request sent to join the team!");
  };

  // Handle accepting or rejecting a join request
  const handleRequestResponse = (teamId: string, requestId: string, status: "accepted" | "rejected") => {
    if (!selectedEvent) return;
    
    const updatedEvents = events.map(event => {
      if (event.id === selectedEvent.id) {
        const updatedTeams = event.teams.map(team => {
          if (team.id === teamId) {
            const updatedRequests = team.requests.map(req => 
              req.id === requestId ? { ...req, status } : req
            );
            
            // If accepted, add to members
            let updatedMembers = [...team.members];
            if (status === "accepted") {
              const acceptedRequest = team.requests.find(r => r.id === requestId);
              if (acceptedRequest && !updatedMembers.includes(acceptedRequest.userName)) {
                updatedMembers.push(acceptedRequest.userName);
              }
            }
            
            return {
              ...team,
              members: updatedMembers,
              requests: updatedRequests
            };
          }
          return team;
        });
        
        return {
          ...event,
          teams: updatedTeams
        };
      }
      return event;
    });
    
    setEvents(updatedEvents);
    
    // Update the selected event
    const updatedEvent = updatedEvents.find(e => e.id === selectedEvent.id) || null;
    setSelectedEvent(updatedEvent);
    
    toast.success(status === "accepted" ? "Request accepted!" : "Request rejected!");
  };

  // Toggle domain filter
  const toggleDomainFilter = (domain: string) => {
    setFilterDomains(prev => 
      prev.includes(domain) 
        ? prev.filter(d => d !== domain)
        : [...prev, domain]
    );
  };

  // Reset all filters
  const resetFilters = () => {
    setFilterDomains([]);
    setSearchTerm("");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Events</h1>
        
        <div className="flex gap-2">
          {/* Search */}
          <div className="relative w-64">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
          
          {/* Filters */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex items-center gap-1">
                <Filter className="h-4 w-4" />
                <span>Filter</span>
                <ChevronDown className="h-4 w-4 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 p-2">
              <div className="space-y-2 p-2">
                <h4 className="font-medium text-sm">Domains</h4>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {DOMAINS.map((domain) => (
                    <Badge 
                      key={domain}
                      variant={filterDomains.includes(domain) ? "default" : "outline"} 
                      className="cursor-pointer"
                      onClick={() => toggleDomainFilter(domain)}
                    >
                      {domain}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="border-t my-2" />
              <Button variant="ghost" size="sm" onClick={resetFilters} className="w-full justify-start">
                Reset filters
              </Button>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Create Event */}
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-1" />
                Add Event
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
                <DialogDescription>
                  Fill in the details for your event. Click create when you're done.
                </DialogDescription>
              </DialogHeader>
              
              <Form {...eventForm}>
                <form onSubmit={eventForm.handleSubmit(onEventSubmit)} className="space-y-4">
                  <FormField
                    control={eventForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Hackathon 2025" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={eventForm.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input placeholder="Campus Center" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={eventForm.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <Calendar className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <CalendarComponent
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                                className="p-3 pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={eventForm.control}
                    name="conductedBy"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Conducted By</FormLabel>
                        <FormControl>
                          <Input placeholder="Computer Science Department" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={eventForm.control}
                    name="domain"
                    render={() => (
                      <FormItem>
                        <div className="mb-4">
                          <FormLabel className="text-base">Domains</FormLabel>
                          <FormDescription>
                            Select the relevant domains for your event.
                          </FormDescription>
                        </div>
                        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                          {DOMAINS.map((domain) => (
                            <FormField
                              key={domain}
                              control={eventForm.control}
                              name="domain"
                              render={({ field }) => {
                                return (
                                  <FormItem key={domain} className="flex items-start space-x-2 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(domain)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value, domain])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== domain
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="font-normal cursor-pointer">
                                      {domain}
                                    </FormLabel>
                                  </FormItem>
                                )
                              }}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={eventForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe your event..." 
                            className="resize-none" 
                            rows={3}
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={eventForm.control}
                    name="image"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Image URL</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input placeholder="https://example.com/image.jpg" {...field} />
                            <Button type="button" variant="outline" className="shrink-0">
                              <ImageIcon className="h-4 w-4 mr-1" />
                              Browse
                            </Button>
                          </div>
                        </FormControl>
                        <FormDescription>
                          Provide a URL to an image that represents your event
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <DialogFooter>
                    <Button type="submit">Create Event</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      
      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="all-events">All Events</TabsTrigger>
          <TabsTrigger value="my-events">My Events</TabsTrigger>
          <TabsTrigger value="my-teams">My Teams</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all-events" className="mt-0">
          {filteredEvents.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center pt-6 pb-6">
                <div className="rounded-full bg-muted p-3 mb-3">
                  <Calendar className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-medium">No events found</h3>
                <p className="text-muted-foreground text-sm">Try changing your filters or create a new event.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <Card key={event.id} className="overflow-hidden flex flex-col h-full">
                  <div className="aspect-video relative overflow-hidden">
                    <img 
                      src={event.image} 
                      alt={event.name} 
                      className="object-cover w-full h-full transition-transform hover:scale-105 duration-200"
                    />
                  </div>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xl">{event.name}</CardTitle>
                    <CardDescription>
                      <div className="flex items-center text-muted-foreground">
                        <MapPin className="h-4 w-4 mr-1" />
                        {event.location}
                      </div>
                      <div className="flex items-center text-muted-foreground mt-1">
                        <CalendarClock className="h-4 w-4 mr-1" />
                        {format(new Date(event.date), "PPP 'at' p")}
                      </div>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="flex flex-wrap gap-1 mb-3">
                      {event.domain.map((domain) => (
                        <Badge key={domain} variant="secondary" className="text-xs">
                          {domain}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-sm line-clamp-3">{event.description}</p>
                  </CardContent>
                  <CardFooter className="flex justify-between mt-auto pt-2">
                    <div className="text-sm text-muted-foreground">
                      <Users className="h-4 w-4 inline mr-1" />
                      {event.teams.length} teams
                    </div>
                    <Button onClick={() => setSelectedEvent(event)}>View Details</Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="my-events" className="mt-0">
          <div className="text-center py-10">
            <h3 className="text-lg font-medium">My Events</h3>
            <p className="text-muted-foreground">This tab will show events you've created or registered for.</p>
          </div>
        </TabsContent>
        
        <TabsContent value="my-teams" className="mt-0">
          <div className="text-center py-10">
            <h3 className="text-lg font-medium">My Teams</h3>
            <p className="text-muted-foreground">This tab will show teams you're a part of or have created.</p>
          </div>
        </TabsContent>
      </Tabs>
      
      {/* Event Details Dialog */}
      {selectedEvent && (
        <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">{selectedEvent.name}</DialogTitle>
              <DialogDescription>
                <div className="flex items-center gap-2 mt-2">
                  <MapPin className="h-4 w-4" />
                  <span>{selectedEvent.location}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <CalendarClock className="h-4 w-4" />
                  <span>{format(new Date(selectedEvent.date), "PPP 'at' p")}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <User className="h-4 w-4" />
                  <span>Conducted by {selectedEvent.conductedBy}</span>
                </div>
              </DialogDescription>
            </DialogHeader>
            
            <div className="mt-4">
              <div className="aspect-video rounded-md overflow-hidden mb-4">
                <img 
                  src={selectedEvent.image} 
                  alt={selectedEvent.name} 
                  className="object-cover w-full h-full"
                />
              </div>
              
              <div className="flex flex-wrap gap-1 mb-4">
                {selectedEvent.domain.map((domain) => (
                  <Badge key={domain} variant="secondary">
                    {domain}
                  </Badge>
                ))}
              </div>
              
              <div className="mb-6">
                <h4 className="text-lg font-semibold mb-2">About this event</h4>
                <p className="text-muted-foreground whitespace-pre-line">{selectedEvent.description}</p>
              </div>
              
              <div className="mb-4 flex items-center justify-between">
                <h4 className="text-lg font-semibold">Teams ({selectedEvent.teams.length})</h4>
                <Button onClick={() => setShowNewTeamDialog(true)}>
                  <Plus className="h-4 w-4 mr-1" />
                  Create Team
                </Button>
              </div>
              
              {selectedEvent.teams.length === 0 ? (
                <div className="text-center py-6 bg-muted/30 rounded-lg">
                  <Users className="h-8 w-8 mx-auto text-muted-foreground" />
                  <h3 className="mt-2 font-medium">No teams yet</h3>
                  <p className="text-sm text-muted-foreground mt-1">Be the first to create a team for this event!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedEvent.teams.map((team) => (
                    <Card key={team.id} className="overflow-hidden">
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center justify-between">
                          {team.name}
                          <Badge variant="outline" className="ml-2">
                            {team.members.length} members
                          </Badge>
                        </CardTitle>
                        <CardDescription>
                          Created by {team.owner}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pb-2">
                        <div className="mb-2">
                          <h5 className="text-sm font-medium flex items-center">
                            <Tag className="h-3.5 w-3.5 mr-1" />
                            Required Skills:
                          </h5>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {team.requiredSkills.map((skill) => (
                              <Badge key={skill} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="flex justify-end pt-2">
                        {team.owner === "Current User" ? (
                          <Button variant="outline" onClick={() => setSelectedTeam(team)}>
                            <Edit2 className="h-4 w-4 mr-1" />
                            Manage Team
                          </Button>
                        ) : (
                          <Button onClick={() => handleJoinTeamRequest(team.id)}>
                            <User className="h-4 w-4 mr-1" />
                            Join Team
                          </Button>
                        )}
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
      
      {/* Team Creation Dialog */}
      <Dialog open={showNewTeamDialog} onOpenChange={setShowNewTeamDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create a New Team</DialogTitle>
            <DialogDescription>
              Create a team for {selectedEvent?.name}. Specify the skills you're looking for in teammates.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...teamForm}>
            <form onSubmit={teamForm.handleSubmit(onTeamSubmit)} className="space-y-4">
              <FormField
                control={teamForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Team Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Dream Team" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={teamForm.control}
                name="requiredSkills"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel className="text-base">Required Skills</FormLabel>
                      <FormDescription>
                        Select the skills you're looking for in team members.
                      </FormDescription>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                      {SKILLS.map((skill) => (
                        <FormField
                          key={skill}
                          control={teamForm.control}
                          name="requiredSkills"
                          render={({ field }) => {
                            return (
                              <FormItem key={skill} className="flex items-start space-x-2 space-y-0">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(skill)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value, skill])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== skill
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer text-sm">
                                  {skill}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowNewTeamDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Team</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Team Management Dialog */}
      {selectedTeam && (
        <Dialog open={!!selectedTeam} onOpenChange={(open) => !open && setSelectedTeam(null)}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Manage Team: {selectedTeam.name}</DialogTitle>
              <DialogDescription>
                Review join requests and manage your team members.
              </DialogDescription>
            </DialogHeader>
            
            <Tabs defaultValue="requests" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="requests">Join Requests</TabsTrigger>
                <TabsTrigger value="members">Members</TabsTrigger>
                <TabsTrigger value="settings">Team Settings</TabsTrigger>
              </TabsList>
              
              <TabsContent value="requests" className="space-y-4">
                {selectedTeam.requests.length === 0 ? (
                  <div className="text-center py-6 bg-muted/30 rounded-lg">
                    <User className="h-8 w-8 mx-auto text-muted-foreground" />
                    <h3 className="mt-2 font-medium">No pending requests</h3>
                    <p className="text-sm text-muted-foreground mt-1">When someone requests to join your team, they'll appear here.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedTeam.requests
                      .filter(req => req.status === "pending")
                      .map((request) => (
                        <Card key={request.id}>
                          <CardContent className="p-4">
                            <div className="flex items-center space-x-4">
                              <div className="h-10 w-10 rounded-full overflow-hidden">
                                <img 
                                  src={request.userImage} 
                                  alt={request.userName} 
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-medium">{request.userName}</h4>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {request.skills.map((skill) => (
                                    <Badge key={skill} variant="outline" className="text-xs">
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <div className="flex space-x-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleRequestResponse(selectedTeam.id, request.id, "rejected")}
                                >
                                  Decline
                                </Button>
                                <Button 
                                  size="sm"
                                  onClick={() => handleRequestResponse(selectedTeam.id, request.id, "accepted")}
                                >
                                  Accept
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="members">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedTeam.members.map((member, index) => (
                      <TableRow key={member}>
                        <TableCell>{member}</TableCell>
                        <TableCell>{member === selectedTeam.owner ? "Owner" : "Member"}</TableCell>
                        <TableCell>{index === 0 ? "At creation" : "Recently"}</TableCell>
                        <TableCell className="text-right">
                          {member !== selectedTeam.owner && (
                            <Button variant="ghost" size="sm" className="h-8 px-2">
                              Remove
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>
              
              <TabsContent value="settings">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Required Skills</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedTeam.requiredSkills.map((skill) => (
                        <Badge key={skill} className="text-sm">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <Button variant="destructive">
                      Delete Team
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default EventsPage;
