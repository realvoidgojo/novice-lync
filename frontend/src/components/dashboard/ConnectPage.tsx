
import { useState } from "react";
import { 
  Search, 
  UserPlus, 
  X, 
  Users,
  Check, 
  MapPin, 
  Filter, 
  Clock, 
  Plus,
  UserCheck,
  ChevronDown,
  MessageCircle,
  Send,
  GraduationCap,
  Github
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useEffect } from "react";

// Types for our data
type Skill = {
  id: string;
  name: string;
};

type Student = {
  id: string;
  name: string;
  avatar?: string;
  location: string;
  githubUsername?: string;
  primarySkill: string;
  skills: Skill[];
  timeAgo: string;
};

type PendingRequest = Student & {
  type: "incoming" | "outgoing";
};

const ConnectPage = () => {
  const [recommendedStudents, setRecommendedStudents] = useState<Student[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [allUsers, setAllUsers] = useState<Student[]>([]);
  const [friends, setFriends] = useState<Student[]>([]);
  const [activeChat, setActiveChat] = useState<Student | null>(null);
  const [messageText, setMessageText] = useState("");
  const queryClient = useQueryClient();

  const { data: dbRecommended } = useQuery({
    queryKey: ['recommendedConnections'],
    queryFn: async () => await api.get('/dashboard/connections/recommended')
  });

  const { data: dbAll } = useQuery({
    queryKey: ['allConnections'],
    queryFn: async () => await api.get('/dashboard/connections/all')
  });

  const { data: dbPending } = useQuery({
    queryKey: ['pendingConnections'],
    queryFn: async () => await api.get('/dashboard/connections/pending')
  });

  const { data: dbFriends } = useQuery({
    queryKey: ['friendsConnections'],
    queryFn: async () => await api.get('/dashboard/connections/friends')
  });

  const { data: chatMessages, refetch: refetchMessages } = useQuery({
    queryKey: ['chatMessages', activeChat?.id],
    queryFn: async () => {
      if (!activeChat) return [];
      return await api.get(`/dashboard/connections/chat/${activeChat.id}`);
    },
    enabled: !!activeChat,
    refetchInterval: 3000
  });

  const sendMessageMutation = useMutation({
    mutationFn: (content: string) => api.post(`/dashboard/connections/chat/${activeChat?.id}`, { content }),
    onSuccess: () => {
      setMessageText("");
      refetchMessages();
    }
  });

  const handleSendMessage = () => {
    if (messageText.trim() && activeChat) {
      sendMessageMutation.mutate(messageText);
    }
  };

  const acceptMutation = useMutation({
    mutationFn: (requestId: string) => api.post('/dashboard/connections/accept', { requestId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingConnections'] });
      toast.success("Connection request accepted!");
    }
  });

  const declineMutation = useMutation({
    mutationFn: (requestId: string) => api.post('/dashboard/connections/decline', { requestId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingConnections'] });
      toast.info("Connection request declined.");
    }
  });

  const handleAccept = (id: string) => {
    acceptMutation.mutate(id);
  };

  const handleDecline = (id: string) => {
    declineMutation.mutate(id);
  };

  useEffect(() => {
    if (dbRecommended) setRecommendedStudents(dbRecommended);
  }, [dbRecommended]);

  useEffect(() => {
    if (dbAll) setAllUsers(dbAll);
  }, [dbAll]);

  useEffect(() => {
    if (dbPending) setPendingRequests(dbPending);
  }, [dbPending]);

  useEffect(() => {
    if (dbFriends) setFriends(dbFriends);
  }, [dbFriends]);

  // All available skills for filtering
  const allSkills: Skill[] = [
    { id: "s1", name: "React" },
    { id: "s2", name: "JavaScript" },
    { id: "s3", name: "Node.js" },
    { id: "s4", name: "React Native" },
    { id: "s5", name: "Flutter" },
    { id: "s6", name: "Swift" },
    { id: "s7", name: "Python" },
    { id: "s8", name: "TensorFlow" },
    { id: "s9", name: "Machine Learning" },
    { id: "s10", name: "Figma" },
    { id: "s11", name: "Adobe XD" },
    { id: "s12", name: "Sketch" },
    { id: "s13", name: "Java" },
    { id: "s14", name: "Spring Boot" },
    { id: "s15", name: "Microservices" },
    { id: "s16", name: "AWS" },
    { id: "s17", name: "Docker" },
    { id: "s18", name: "Kubernetes" },
    { id: "s19", name: "CI/CD" },
    { id: "s20", name: "Jenkins" },
    { id: "s21", name: "GitLab" },
    { id: "s22", name: "Solidity" },
    { id: "s23", name: "Web3.js" },
    { id: "s24", name: "Ethereum" }
  ];

  // State for search and filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("recommended");

  // Handler for sending connection request
  const connectMutation = useMutation({
    mutationFn: (receiverId: string) => api.post('/dashboard/connections/request', { receiverId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingConnections'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedConnections'] });
      toast.success("Connection request sent!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to send connection request");
    }
  });

  const handleConnect = (id: string) => {
    console.log(`[Connect Debug] Initiating connection to ID: ${id}`);
    connectMutation.mutate(id);
  };

  // Filter students based on search query and selected skills
  const filteredStudents = recommendedStudents.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.githubUsername?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.primarySkill.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSkills = selectedSkills.length === 0 || 
                         student.skills.some(skill => selectedSkills.includes(skill.id));
    
    return matchesSearch && matchesSkills;
  });

  const filteredAllUsers = allUsers.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.githubUsername?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.primarySkill.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSkills = selectedSkills.length === 0 || 
                         student.skills.some(skill => selectedSkills.includes(skill.id));
    
    return matchesSearch && matchesSkills;
  });

  const filteredFriends = friends.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.githubUsername?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.primarySkill.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSkills = selectedSkills.length === 0 || 
                         student.skills.some(skill => selectedSkills.includes(skill.id));
    
    return matchesSearch && matchesSkills;
  });

  // Filter requests based on search query
  const filteredRequests = pendingRequests.filter(request => {
    return request.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           request.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
           request.githubUsername?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           request.primarySkill.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Toggle skill selection
  const toggleSkill = (skillId: string) => {
    setSelectedSkills(prev => 
      prev.includes(skillId)
        ? prev.filter(id => id !== skillId)
        : [...prev, skillId]
    );
  };

  // Clear all selected skills
  const clearSkills = () => {
    setSelectedSkills([]);
  };

  // Render student card
  const renderStudentCard = (student: Student) => (
    <div key={student.id} className="flex items-start gap-4 p-4 bg-card rounded-lg border">
      <Avatar className="h-12 w-12">
        <AvatarImage src={student.avatar} alt={student.name} />
        <AvatarFallback>{student.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-medium">{student.name}</h3>
            <div className="flex flex-col gap-1 mt-1">
              <div className="flex items-center text-sm text-muted-foreground">
                <GraduationCap className="w-3.5 h-3.5 mr-1" />
                <span>{student.location}</span>
              </div>
              {student.githubUsername && (
                <div className="flex items-center text-xs text-primary font-medium">
                  <Github className="w-3.5 h-3.5 mr-1" />
                  <span>@{student.githubUsername}</span>
                </div>
              )}
            </div>
          </div>
          <div className="text-xs text-muted-foreground flex items-center">
            <Clock className="w-3.5 h-3.5 mr-1" />
            {student.timeAgo}
          </div>
        </div>
        
        <div className="mt-2">
          <Badge variant="secondary" className="mr-2">{student.primarySkill}</Badge>
          {student.skills.slice(0, 2).map(skill => (
            <Badge key={skill.id} variant="outline" className="mr-2">{skill.name}</Badge>
          ))}
          {student.skills.length > 2 && (
            <Badge variant="outline">+{student.skills.length - 2}</Badge>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Connect with Students</h1>
        
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:min-w-[300px]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, department, skills..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex gap-2">
                <Filter className="h-4 w-4" />
                <span className="hidden sm:inline-block">Filter Skills</span>
                {selectedSkills.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {selectedSkills.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[200px] max-h-[400px] overflow-y-auto">
              {selectedSkills.length > 0 && (
                <div className="flex items-center justify-between px-2 py-1.5">
                  <span className="text-sm font-medium">Selected: {selectedSkills.length}</span>
                  <Button variant="ghost" size="sm" className="h-8 px-2" onClick={clearSkills}>
                    Clear all
                  </Button>
                </div>
              )}
              {allSkills.map(skill => (
                <DropdownMenuCheckboxItem
                  key={skill.id}
                  checked={selectedSkills.includes(skill.id)}
                  onCheckedChange={() => toggleSkill(skill.id)}
                >
                  {skill.name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="recommended" className="flex gap-2">
            <UserPlus className="h-4 w-4" />
            Recommended
            <Badge variant="secondary">{filteredStudents.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="all" className="flex gap-2">
            <Users className="h-4 w-4" />
            All Users
            <Badge variant="secondary">{filteredAllUsers.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="friends" className="flex gap-2">
            <UserCheck className="h-4 w-4" />
            Friends
            <Badge variant="secondary">{filteredFriends.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="flex gap-2">
            <Clock className="h-4 w-4" />
            Pending
            <Badge variant="secondary">{filteredRequests.length}</Badge>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="recommended" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recommended Students</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {filteredStudents.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredStudents.map(student => (
                    <div key={student.id} className="flex flex-col">
                      {renderStudentCard(student)}
                      <Button 
                        className="mt-2 ml-auto" 
                        size="sm"
                        onClick={() => handleConnect(student.id)}
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Connect
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-muted-foreground">No students match your criteria</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="all" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">All Users</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {filteredAllUsers.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredAllUsers.map(student => (
                    <div key={student.id} className="flex flex-col">
                      {renderStudentCard(student)}
                      <Button 
                        className="mt-2 ml-auto" 
                        size="sm"
                        onClick={() => handleConnect(student.id)}
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Connect
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-muted-foreground">No users match your criteria</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="friends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">My Friends</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {filteredFriends.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredFriends.map(student => (
                    <div key={student.id} className="flex flex-col">
                      {renderStudentCard(student)}
                      <Button 
                        className="mt-2 ml-auto" 
                        size="sm"
                        variant="secondary"
                        onClick={() => setActiveChat(student)}
                      >
                        <MessageCircle className="mr-2 h-4 w-4" />
                        Chat
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-muted-foreground">No friends found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pending Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredRequests.length > 0 ? (
                <div className="space-y-6">
                  {filteredRequests.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium mb-3">Incoming Requests</h3>
                      <div className="space-y-4">
                        {filteredRequests
                          .filter(request => request.type === "incoming")
                          .map(request => (
                            <div key={request.id} className="flex flex-col">
                              {renderStudentCard(request)}
                              <div className="flex justify-end gap-2 mt-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleDecline(request.id)}
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  Decline
                                </Button>
                                <Button 
                                  size="sm"
                                  onClick={() => handleAccept(request.id)}
                                >
                                  <Check className="mr-2 h-4 w-4" />
                                  Accept
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                  
                  {filteredRequests.filter(request => request.type === "outgoing").length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium mb-3">Outgoing Requests</h3>
                      <div className="space-y-4">
                        {filteredRequests
                          .filter(request => request.type === "outgoing")
                          .map(request => (
                            <div key={request.id} className="flex flex-col">
                              {renderStudentCard(request)}
                              <div className="flex justify-end gap-2 mt-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleDecline(request.id)}
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-muted-foreground">No pending requests</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!activeChat} onOpenChange={(open) => !open && setActiveChat(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Chat with {activeChat?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col h-[400px]">
             <ScrollArea className="flex-1 pr-4 mb-4">
                <div className="space-y-4">
                  {chatMessages?.map((msg: any) => (
                    <div key={msg.id} className={`flex flex-col ${msg.senderId === activeChat?.id ? 'items-start' : 'items-end'}`}>
                      <div className={`px-4 py-2 rounded-lg max-w-[80%] ${msg.senderId === activeChat?.id ? 'bg-secondary text-secondary-foreground' : 'bg-primary text-primary-foreground'}`}>
                        {msg.content}
                      </div>
                      <span className="text-xs text-muted-foreground mt-1">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                  {(!chatMessages || chatMessages.length === 0) && (
                    <div className="text-center text-muted-foreground py-10">
                      No messages yet. Say hi!
                    </div>
                  )}
                </div>
             </ScrollArea>
             <div className="flex gap-2 mt-auto">
               <Input 
                 placeholder="Type a message..." 
                 value={messageText}
                 onChange={(e) => setMessageText(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
               />
               <Button size="icon" onClick={handleSendMessage} disabled={!messageText.trim()}>
                 <Send className="h-4 w-4" />
               </Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConnectPage;
