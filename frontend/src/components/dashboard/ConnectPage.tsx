import { useState, useCallback, useEffect, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { 
  Search, UserPlus, X, Users, Check, MapPin, Filter, Clock, 
  UserCheck, MessageCircle, Send, GraduationCap, Github, Sparkles, Lock, Unlock, Eye
} from "lucide-react";
import { ViewOnceMessage } from "@/components/chat/ViewOnceMessage";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuTrigger,
  DropdownMenuCheckboxItem
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from "@/contexts/AuthContext";
import { useChatSocket } from "@/hooks/useChatSocket";
import { 
  getIdentityPrivateKey, 
  importExternalPublicKey, 
  deriveAESKey, 
  encryptE2E,
  decryptE2E
} from "@/utils/crypto";

// Types
type Skill = { id: string; name: string };
type Student = {
  id: string; name: string; avatar?: string; location: string;
  githubUsername?: string; primarySkill: string; skills: Skill[]; timeAgo: string;
  isFriend?: boolean; isPending?: boolean; publicKey?: string; unreadCount?: number;
};
type PendingRequest = Student & { type: "incoming" | "outgoing" };

const MessageContent = ({ message, isMe, friendPublicKey }: { message: any, isMe: boolean, friendPublicKey?: string }) => {
  const { user } = useAuth();
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    const decrypt = async () => {
      if (message.isOptimistic || !message.content || message.content === '[Deleted]') {
        setDecrypted(message.content);
        return;
      }

      try {
        const { getIdentityPrivateKey } = await import('@/utils/crypto');
        if (!user?.id) return;
        const privKey = await getIdentityPrivateKey(user.id);
        // If I am the sender, I used the receiver's public key at that time.
        // If I am the receiver, I use the sender's public key at that time.
        const pubKeyStr = isMe 
          ? (message.receiverPublicKeyAtSend || friendPublicKey) 
          : (message.senderPublicKey);
        
        if (!privKey || !pubKeyStr) {
          setDecrypted(message.content);
          return;
        }

        const pubKey = await importExternalPublicKey(pubKeyStr);
        const aesKey = await deriveAESKey(privKey, pubKey);
        const text = await decryptE2E(message.content, aesKey);
        setDecrypted(text);
        setIsError(false);
      } catch (e) {
        // Handle decryption failure
        if (message.encryptionVersion >= 2) {
          setDecrypted("Encrypted message cannot be decrypted on this device");
          setIsError(true);
        } else {
          // Fallback for legacy plaintext messages
          setDecrypted(message.content);
          if (message.content && message.content.length > 50) {
            setIsError(true);
          }
        }
      }
    };

    decrypt();
  }, [message.content, isMe, friendPublicKey, message.senderPublicKey, message.receiverPublicKeyAtSend, message.encryptionVersion]);

  return (
    <div className={`px-4 py-2.5 rounded-xl max-w-[85%] text-sm shadow-sm transition-all duration-300 break-words whitespace-pre-wrap overflow-wrap-anywhere ${
      isMe ? 'bg-indigo-600 text-white rounded-br-none shadow-indigo-500/10' : 'bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 rounded-bl-none shadow-black/5'
    }`}>
      {decrypted === null ? (
        <span className="flex items-center gap-2 opacity-50 italic">
          <Lock className="h-3 w-3 animate-pulse" /> Decrypting...
        </span>
      ) : (
        <>
          {decrypted}
          {isError && (
            <span className="text-[10px] block mt-1 opacity-60 flex items-center gap-1 text-amber-500 font-medium">
              <Unlock className="h-2.5 w-2.5" /> Potential decryption error
            </span>
          )}
        </>
      )}
    </div>
  );
};

const ConnectPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { socket, onlineUsers } = useChatSocket(user?.id);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("recommended");
  const [activeChat, setActiveChat] = useState<Student | null>(null);
  const [messageText, setMessageText] = useState("");
  const [isViewOnce, setIsViewOnce] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Handle incoming messages for unread counts
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: any) => {
      // If we are currently chatting with this person, we don't increment unread
      // (The message will be marked as read immediately anyway or is already being viewed)
      if (activeChat?.id === message.senderId) {
        return;
      }

      // Update unread count in all relevant query caches
      const queryKeys = [
        ['friendsConnections', debouncedSearchQuery, selectedSkills],
        ['allConnections', debouncedSearchQuery, selectedSkills],
        ['recommendedConnections']
      ];

      queryKeys.forEach(key => {
        queryClient.setQueryData(key, (old: any) => {
          if (!old) return old;
          
          // Handle both infinite and simple queries
          if (old.pages) {
            return {
              ...old,
              pages: old.pages.map((page: any) => ({
                ...page,
                data: page.data.map((item: any) => 
                  item.id === message.senderId 
                    ? { ...item, unreadCount: (item.unreadCount || 0) + 1 } 
                    : item
                )
              }))
            };
          } else if (Array.isArray(old)) {
            return old.map((item: any) => 
              item.id === message.senderId 
                ? { ...item, unreadCount: (item.unreadCount || 0) + 1 } 
                : item
            );
          }
          return old;
        });
      });
    };

    socket.on('new_message', handleNewMessage);
    return () => {
      socket.off('new_message', handleNewMessage);
    };
  }, [socket, activeChat?.id, queryClient]);

  const { friendId } = useParams();
  const chatScrollRef = useRef<HTMLDivElement>(null);
  
  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [activeChat, chatScrollRef]);

  // Fetch specific user if friendId is in URL
  const { data: directUser } = useQuery({
    queryKey: ['user', friendId],
    queryFn: () => api.get(`/dashboard/connections/user/${friendId}`),
    enabled: !!friendId && !activeChat
  });

  useEffect(() => {
    if (friendId && directUser && !activeChat) {
      setActiveChat(directUser);
    }
  }, [directUser, activeChat, friendId]);

  // Data Fetching
  const { data: dbRecommended } = useQuery({
    queryKey: ['recommendedConnections'],
    queryFn: async () => await api.get('/dashboard/connections/recommended')
  });

  const { data: dbPending } = useQuery({
    queryKey: ['pendingConnections'],
    queryFn: async () => await api.get('/dashboard/connections/pending')
  });

  // Infinite Queries for All Users & Connections
  const fetchAllUsers = async ({ pageParam }: { pageParam: string | undefined }) => {
    const params = new URLSearchParams();
    if (pageParam) params.append('cursor', pageParam);
    if (debouncedSearchQuery) params.append('search', debouncedSearchQuery);
    selectedSkills.forEach(skill => params.append('skill', skill));
    return await api.get(`/dashboard/connections/all?${params.toString()}`);
  };

  const { 
    data: allUsersData, fetchNextPage: fetchNextAllUsers, 
    hasNextPage: hasNextAllUsers, isFetchingNextPage: isFetchingAllUsers 
  } = useInfiniteQuery({
    queryKey: ['allConnections', debouncedSearchQuery, selectedSkills],
    queryFn: fetchAllUsers,
    getNextPageParam: (lastPage: any) => lastPage?.meta?.nextCursor || undefined,
    initialPageParam: undefined
  });

  const fetchConnections = async ({ pageParam }: { pageParam: string | undefined }) => {
    const params = new URLSearchParams();
    if (pageParam) params.append('cursor', pageParam);
    if (debouncedSearchQuery) params.append('search', debouncedSearchQuery);
    selectedSkills.forEach(skill => params.append('skill', skill));
    return await api.get(`/dashboard/connections/friends?${params.toString()}`);
  };

  const { 
    data: friendsData, fetchNextPage: fetchNextConnections, 
    hasNextPage: hasNextConnections, isFetchingNextPage: isFetchingConnections 
  } = useInfiniteQuery({
    queryKey: ['friendsConnections', debouncedSearchQuery, selectedSkills],
    queryFn: fetchConnections,
    getNextPageParam: (lastPage: any) => lastPage?.meta?.nextCursor || undefined,
    initialPageParam: undefined
  });

  // Chat Data (No Polling now, handled by socket)
  const { data: chatMessages, refetch: refetchMessages } = useQuery({
    queryKey: ['chatMessages', activeChat?.id],
    queryFn: async () => {
      if (!activeChat) return [];
      return await api.get(`/dashboard/connections/chat/${activeChat.id}`);
    },
    enabled: !!activeChat,
  });

  const markReadMutation = useMutation({
    mutationFn: (friendId: string) => api.patch(`/dashboard/connections/chat/${friendId}/read`, {}),
    onMutate: async (friendId) => {
      // Optimistically update the unread count in ALL relevant caches
      const queryKeys = [
        ['friendsConnections', debouncedSearchQuery, selectedSkills],
        ['allConnections', debouncedSearchQuery, selectedSkills],
        ['recommendedConnections']
      ];

      queryKeys.forEach(key => {
        queryClient.setQueryData(key, (old: any) => {
          if (!old) return old;
          if (old.pages) {
            return {
              ...old,
              pages: old.pages.map((page: any) => ({
                ...page,
                data: page.data.map((item: any) => 
                  item.id === friendId ? { ...item, unreadCount: 0 } : item
                )
              }))
            };
          } else if (Array.isArray(old)) {
            return old.map((item: any) => 
              item.id === friendId ? { ...item, unreadCount: 0 } : item
            );
          }
          return old;
        });
      });
      
      const previousFriends = queryClient.getQueryData(['friendsConnections', debouncedSearchQuery, selectedSkills]);
      return { previousFriends };
    },
    onError: (err, friendId, context) => {
      queryClient.setQueryData(['friendsConnections'], context?.previousFriends);
    }
  });

  useEffect(() => {
    if (activeChat) {
      markReadMutation.mutate(activeChat.id);
    }
  }, [activeChat?.id]);

  // Mutations
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      let finalContent = content;
      const { getDeviceId } = await import("@/utils/crypto");
      const senderDeviceId = getDeviceId();

      if (activeChat?.publicKey) {
        try {
          const { getIdentityPrivateKey } = await import("@/utils/crypto");
          const privKey = await getIdentityPrivateKey(user!.id);
          if (!privKey) throw new Error("No identity key found. Please re-login.");
          const pubKey = await importExternalPublicKey(activeChat.publicKey);
          const aesKey = await deriveAESKey(privKey, pubKey);
          finalContent = await encryptE2E(content, aesKey);
        } catch (e: any) {
          console.error("Encryption failed", e);
          toast.error(e.message || "Security handshake failed. Try refreshing.");
          throw e;
        }
      }
      return await api.post(`/dashboard/connections/chat/${activeChat?.id}`, { 
        content: finalContent, 
        isViewOnce,
        senderDeviceId
      });
    },
    onMutate: async (content) => {
      // Optimistically add the message to the chat
      await queryClient.cancelQueries({ queryKey: ['chatMessages', activeChat?.id] });
      const previousMessages = queryClient.getQueryData(['chatMessages', activeChat?.id]);

      const tempId = Date.now().toString();
      const newMessage = {
        id: tempId,
        senderId: user?.id,
        receiverId: activeChat?.id,
        content: content, // Showing raw content optimistically (it will be replaced by server version anyway)
        createdAt: new Date().toISOString(),
        isOptimistic: true
      };

      queryClient.setQueryData(['chatMessages', activeChat?.id], (old: any) => {
        return [...(old || []), newMessage];
      });

      setMessageText("");
      setIsViewOnce(false);

      return { previousMessages };
    },
    onError: (err, content, context) => {
      queryClient.setQueryData(['chatMessages', activeChat?.id], context?.previousMessages);
      toast.error("Failed to send message");
    },
    onSuccess: (serverMessage, content, context) => {
      // Replace optimistic message with server message
      queryClient.setQueryData(['chatMessages', activeChat?.id], (old: any) => {
        if (!old) return [serverMessage];
        return old.map((msg: any) => msg.isOptimistic ? serverMessage : msg);
      });
    }
  });

  const markViewOnceReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/dashboard/connections/chat/message/${id}/view`, {}),
    onSuccess: (_, variables) => {
      queryClient.setQueryData(['chatMessages', activeChat?.id], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.map((msg: any) => 
          msg.id === variables ? { ...msg, isViewed: true, content: '[Deleted]' } : msg
        );
      });
    }
  });

  const handleSendMessage = () => {
    if (messageText.trim() && activeChat) {
      if (isViewOnce && !activeChat.publicKey) {
        toast.error("Cannot send encrypted message: User has not shared their public key.");
        return;
      }
      sendMessageMutation.mutate(messageText);
    }
  };

  const acceptMutation = useMutation({
    mutationFn: (requestId: string) => api.post('/dashboard/connections/accept', { requestId }),
    onMutate: async (requestId) => {
      await queryClient.cancelQueries({ queryKey: ['pendingConnections'] });
      await queryClient.cancelQueries({ queryKey: ['friendsConnections'] });
      
      const previousPending = queryClient.getQueryData(['pendingConnections']);
      const previousConnections = queryClient.getQueryData(['friendsConnections']);

      // Optimistically remove from pending and move to friends if possible
      // (Friend list update is harder due to pagination, so we mostly focus on hiding from pending)
      queryClient.setQueryData(['pendingConnections'], (old: any) => {
        if (!old) return old;
        return old.filter((req: any) => req.id !== requestId);
      });

      return { previousPending, previousConnections };
    },
    onError: (err, requestId, context) => {
      queryClient.setQueryData(['pendingConnections'], context?.previousPending);
      queryClient.setQueryData(['friendsConnections'], context?.previousConnections);
      toast.error("Failed to accept request");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingConnections'] });
      queryClient.invalidateQueries({ queryKey: ['friendsConnections'] });
      toast.success("Connection request accepted!");
    }
  });

  const declineMutation = useMutation({
    mutationFn: (requestId: string) => api.post('/dashboard/connections/decline', { requestId }),
    onMutate: async (requestId) => {
      await queryClient.cancelQueries({ queryKey: ['pendingConnections'] });
      const previousPending = queryClient.getQueryData(['pendingConnections']);

      queryClient.setQueryData(['pendingConnections'], (old: any) => {
        if (!old) return old;
        return old.filter((req: any) => req.id !== requestId);
      });

      return { previousPending };
    },
    onError: (err, requestId, context) => {
      queryClient.setQueryData(['pendingConnections'], context?.previousPending);
      toast.error("Failed to decline request");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingConnections'] });
      toast.info("Connection request declined.");
    }
  });

  const connectMutation = useMutation({
    mutationFn: (receiverId: string) => api.post('/dashboard/connections/request', { receiverId }),
    onMutate: async (receiverId) => {
      await queryClient.cancelQueries({ queryKey: ['allConnections'] });
      await queryClient.cancelQueries({ queryKey: ['recommendedConnections'] });
      
      const previousAllUsers = queryClient.getQueryData(['allConnections']);
      const previousRecommended = queryClient.getQueryData(['recommendedConnections']);
      
      // Update allUsersData (Infinite Query)
      queryClient.setQueryData(['allConnections'], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page: any) => ({
            ...page,
            data: page.data.map((user: any) => 
              user.id === receiverId ? { ...user, isPending: true } : user
            )
          }))
        };
      });

      // Update recommended
      queryClient.setQueryData(['recommendedConnections'], (old: any) => {
        if (!old) return old;
        return old.map((user: any) => 
          user.id === receiverId ? { ...user, isPending: true } : user
        );
      });
      
      return { previousAllUsers, previousRecommended };
    },
    onError: (error: any, receiverId, context) => {
      queryClient.setQueryData(['allConnections'], context?.previousAllUsers);
      queryClient.setQueryData(['recommendedConnections'], context?.previousRecommended);
      toast.error(error.message || "Failed to send connection request");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingConnections'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedConnections'] });
      queryClient.invalidateQueries({ queryKey: ['allConnections'] });
      toast.success("Connection request sent!");
    }
  });

  // Derived state
  const recommendedStudents: Student[] = dbRecommended || [];
  const pendingRequests: PendingRequest[] = dbPending || [];
  
  const allUsers = allUsersData?.pages.flatMap((page: any) => page.data) || [];
  const friends = friendsData?.pages.flatMap((page: any) => page.data) || [];

  const filteredRecommended = recommendedStudents.filter(student => {
    const s = searchQuery.toLowerCase();
    const matchSearch = student.name.toLowerCase().includes(s) || student.primarySkill.toLowerCase().includes(s) || student.location.toLowerCase().includes(s);
    const matchSkill = selectedSkills.length === 0 || student.skills.some(sk => selectedSkills.includes(sk.id));
    return matchSearch && matchSkill;
  });

  const filteredPending = pendingRequests.filter(req => {
    const s = searchQuery.toLowerCase();
    return req.name.toLowerCase().includes(s) || req.primarySkill.toLowerCase().includes(s);
  });

  // Local skills map for dummy filter matching
  const allSkills: Skill[] = [
    { id: "React", name: "React" }, { id: "Node.js", name: "Node.js" },
    { id: "Python", name: "Python" }, { id: "Java", name: "Java" },
    { id: "TypeScript", name: "TypeScript" }, { id: "Machine Learning", name: "Machine Learning" }
  ];

  const toggleSkill = (skillId: string) => {
    setSelectedSkills(prev => prev.includes(skillId) ? prev.filter(id => id !== skillId) : [...prev, skillId]);
  };

  // Memoized Student Card for performance
  const StudentCard = useCallback(({ student, actionSlot, showBadge = false }: { student: Student, actionSlot?: React.ReactNode, showBadge?: boolean }) => (
    <Card key={student.id} className="relative group hover:border-primary/50 transition-all shadow-sm overflow-hidden">
      <CardContent className="p-4 sm:p-5 flex items-start gap-3 sm:gap-4">
        <div className="relative">
          {student.githubUsername ? (
            <Link to={`/u/@${student.githubUsername}`} className="inline-block">
              <Avatar className="h-14 w-14 border border-border/50 hover:ring-2 hover:ring-primary/50 transition-all cursor-pointer">
                <AvatarImage src={student.avatar} alt={student.name} loading="lazy" width={56} height={56} />
                <AvatarFallback>{student.name.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Avatar className="h-14 w-14 border border-border/50">
              <AvatarImage src={student.avatar} alt={student.name} loading="lazy" width={56} height={56} />
              <AvatarFallback>{student.name.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
          )}
          {onlineUsers.includes(student.id) && (
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full z-10"></span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          {student.githubUsername ? (
            <Link to={`/u/@${student.githubUsername}`} className="hover:text-primary transition-colors block w-full max-w-full">
              <h3 className="font-semibold text-base sm:text-lg leading-tight truncate">{student.name}</h3>
            </Link>
          ) : (
            <h3 className="font-semibold text-base sm:text-lg leading-tight truncate">{student.name}</h3>
          )}
          <div className="flex flex-col gap-1 mt-1">
            <div className="flex items-center text-sm text-muted-foreground">
              <GraduationCap className="w-3.5 h-3.5 mr-1" />
              <span className="truncate">{student.location}</span>
            </div>
            {student.githubUsername && (
              <Link to={`/u/@${student.githubUsername}`} className="flex items-center text-xs text-primary font-medium hover:underline w-fit">
                <Github className="w-3.5 h-3.5 mr-1" />
                <span>@{student.githubUsername}</span>
              </Link>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="secondary">{student.primarySkill}</Badge>
            {student.skills.slice(0, 2).map((skill, idx) => (
              <Badge key={idx} variant="outline">{skill.name}</Badge>
            ))}
            {student.skills.length > 2 && (
              <Badge variant="outline">+{student.skills.length - 2}</Badge>
            )}
          </div>
        </div>
        <div className="flex-shrink-0 relative">
          {actionSlot}
          {showBadge && student.unreadCount && student.unreadCount > 0 ? (
            <div className="absolute -top-1.5 -right-1.5 bg-green-500 text-white text-[11px] font-bold h-6 min-w-[24px] px-1.5 flex items-center justify-center rounded-full border-2 border-background shadow-lg animate-in zoom-in duration-300 z-50 ring-2 ring-background">
              {student.unreadCount}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  ), [onlineUsers]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-4 sm:p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <Users size={24} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Networking</h1>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm font-medium ml-1">
            Discover peers, find mentors, and build your network
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 bg-background h-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex-1 sm:flex-none flex gap-2 bg-background h-10">
                  <Filter className="h-4 w-4" />
                  <span>Filter</span>
                  {selectedSkills.length > 0 && <Badge variant="secondary" className="ml-1">{selectedSkills.length}</Badge>}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[200px]">
                {selectedSkills.length > 0 && (
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <span className="text-sm font-medium">Clear filters</span>
                    <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setSelectedSkills([])}>Clear</Button>
                  </div>
                )}
                {allSkills.map(s => (
                  <DropdownMenuCheckboxItem key={s.id} checked={selectedSkills.includes(s.id)} onCheckedChange={() => toggleSkill(s.id)}>
                    {s.name}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-muted w-full justify-start p-1 h-auto flex overflow-x-auto no-scrollbar whitespace-nowrap">
          <TabsTrigger value="recommended" className="flex gap-2 py-2 px-4 data-[state=active]:bg-background shrink-0">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Recommended</span>
            <Badge variant="secondary" className="bg-muted-foreground/10 ml-1">{filteredRecommended.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="all" className="flex gap-2 py-2 px-4 data-[state=active]:bg-background shrink-0">
            <Users className="h-4 w-4 text-blue-500" />
            <span>All Users</span>
          </TabsTrigger>
          <TabsTrigger value="friends" className="flex gap-2 py-2 px-4 data-[state=active]:bg-background shrink-0">
            <UserCheck className="h-4 w-4 text-green-500" />
            <span>Connections</span>
          </TabsTrigger>
          <TabsTrigger value="pending" className="flex gap-2 py-2 px-4 data-[state=active]:bg-background relative shrink-0">
            <Clock className="h-4 w-4 text-purple-500" />
            <span>Pending</span>
            {filteredPending.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            )}
          </TabsTrigger>
        </TabsList>
        
        {/* Recommended */}
        <TabsContent value="recommended" className="space-y-4 outline-none">
          {filteredRecommended.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredRecommended.map(student => <StudentCard key={student.id} student={student} actionSlot={(
                <Button size="icon" variant="secondary" className="rounded-full shadow-sm" onClick={() => connectMutation.mutate(student.id)}>
                  <UserPlus className="h-4 w-4" />
                </Button>
              )} />)}
            </div>
          ) : (
            <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                <Search className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No Matches Found</h3>
              <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                No students match your current criteria. Try expanding your search or removing filters.
              </p>
            </div>
          )}
        </TabsContent>

        {/* All Users */}
        <TabsContent value="all" className="space-y-4 outline-none">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {allUsers.map((student: any) => <StudentCard key={student.id} student={student} actionSlot={(
              student.isFriend ? (
                <Button size="icon" variant="ghost" className="rounded-full bg-green-500/10 text-green-600 cursor-default hover:bg-green-500/10">
                  <UserCheck className="h-4 w-4" />
                </Button>
              ) : student.isPending ? (
                <Button size="icon" variant="ghost" className="rounded-full bg-amber-500/10 text-amber-600 cursor-default hover:bg-amber-500/10">
                  <Clock className="h-4 w-4" />
                </Button>
              ) : (
                <Button size="icon" variant="outline" className="rounded-full hover:bg-primary hover:text-primary-foreground transition-colors" onClick={() => connectMutation.mutate(student.id)}>
                  <UserPlus className="h-4 w-4" />
                </Button>
              )
            )} />)}
          </div>
          {hasNextAllUsers && (
            <div className="flex justify-center pt-6 pb-2">
              <Button variant="outline" onClick={() => fetchNextAllUsers()} disabled={isFetchingAllUsers} className="rounded-full px-8 shadow-sm">
                {isFetchingAllUsers ? "Loading..." : "Load More Users"}
              </Button>
            </div>
          )}
          {!hasNextAllUsers && allUsers.length > 0 && (
            <p className="text-center text-sm text-muted-foreground py-6">You've reached the end of the list.</p>
          )}
        </TabsContent>
        
        {/* Connections */}
        <TabsContent value="friends" className="space-y-4 outline-none">
          {friends.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {friends.map((student: any) => <StudentCard key={student.id} student={student} showBadge={true} actionSlot={(
                <Button size="icon" variant="default" className="rounded-full shadow-md" onClick={() => setActiveChat(student)}>
                  <MessageCircle className="h-4 w-4" />
                </Button>
              )} />)}
            </div>
          ) : (
            <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                <UserCheck className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No Connections Yet</h3>
              <p className="text-muted-foreground text-sm mt-1 max-w-sm mb-4">
                You haven't added any connections. Browse the recommended list to find peers.
              </p>
              <Button onClick={() => setActiveTab("recommended")}>Find Connections</Button>
            </div>
          )}
          {hasNextConnections && (
            <div className="flex justify-center pt-6 pb-2">
              <Button variant="outline" onClick={() => fetchNextConnections()} disabled={isFetchingConnections} className="rounded-full px-8 shadow-sm">
                {isFetchingConnections ? "Loading..." : "Load More Connections"}
              </Button>
            </div>
          )}
        </TabsContent>
        
        {/* Pending */}
        <TabsContent value="pending" className="space-y-6 outline-none">
          {filteredPending.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredPending.map(request => <StudentCard key={request.id} student={request} actionSlot={(
                <div className="flex flex-col gap-2">
                  {request.type === "incoming" ? (
                    <>
                      <Button size="icon" variant="default" className="rounded-full bg-green-500 hover:bg-green-600" onClick={() => acceptMutation.mutate(request.id)}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="outline" className="rounded-full border-red-200 text-red-500 hover:bg-red-50" onClick={() => declineMutation.mutate(request.id)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => declineMutation.mutate(request.id)}>
                      Cancel
                    </Button>
                  )}
                </div>
              )} />)}
            </div>
          ) : (
            <div className="col-span-full py-16 text-center bg-card rounded-xl border border-border/40 shadow-sm flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                <Clock className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No Pending Requests</h3>
              <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                You have no pending connection requests at the moment.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Slide-out Chat Sheet */}
      <Sheet open={!!activeChat} onOpenChange={(open) => {
        if (!open) {
          setActiveChat(null);
          if (friendId) {
            navigate("/dashboard/connect");
          }
        }
      }}>
        <SheetContent className="w-full sm:max-w-md p-0 flex flex-col border-l shadow-md border border-border/50 h-[100dvh]">
          <SheetHeader className="p-4 border-b bg-card flex-row justify-between items-center space-y-0 text-left shrink-0">
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 sm:hidden -ml-2" 
                onClick={() => setActiveChat(null)}
              >
                <X className="h-5 w-5" />
              </Button>
              <Avatar className="h-10 w-10 border shadow-sm">
                <AvatarImage src={activeChat?.avatar} />
                <AvatarFallback>{activeChat?.name.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <SheetTitle className="text-base truncate max-w-[150px] sm:max-w-none">{activeChat?.name}</SheetTitle>
                {activeChat && onlineUsers.includes(activeChat.id) ? (
                  <div className="flex items-center text-xs text-green-500 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 -ml-0.5 animate-pulse"></span>
                    Online
                  </div>
                ) : (
                  <div className="flex items-center text-xs text-muted-foreground font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground mr-1.5 -ml-0.5"></span>
                    Offline
                  </div>
                )}
              </div>
            </div>
          </SheetHeader>
          
          <div className="flex-1 overflow-y-auto overflow-x-hidden bg-muted/20 dark:bg-zinc-900/50 p-4 space-y-4 scroll-smooth" ref={chatScrollRef}>
            {chatMessages?.map((msg: any) => {
              const isMe = msg.senderId === user?.id;
              
              // Don't render viewed or deleted view-once messages
              if (msg.isViewOnce && (msg.isViewed || msg.content === '[Deleted]')) {
                return null;
              }

              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2`}>
                  {msg.isViewOnce ? (
                    <ViewOnceMessage
                      message={msg}
                      currentUserId={user?.id || ""}
                      onRead={(id) => markViewOnceReadMutation.mutate(id)}
                      friendPublicKey={activeChat?.publicKey}
                    />
                  ) : (
                    <MessageContent 
                      message={msg} 
                      isMe={isMe} 
                      friendPublicKey={activeChat?.publicKey} 
                    />
                  )}
                  <span className="text-[10px] text-muted-foreground mt-1 px-1 font-medium">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })}
            {(!chatMessages || chatMessages.length === 0) && (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-center">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                  <MessageCircle className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No Messages Yet</h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-[200px]">
                  Say hi to {activeChat?.name} and start a conversation!
                </p>
              </div>
            )}
          </div>
          
          <div className="p-4 border-t bg-background">
            <div className="flex items-end gap-2 relative">
              <Button
                variant={isViewOnce ? "default" : "outline"}
                size="icon"
                className={`shrink-0 rounded-full h-11 w-11 transition-all ${isViewOnce ? 'bg-amber-500 hover:bg-amber-600 border-amber-500' : ''}`}
                onClick={() => setIsViewOnce(!isViewOnce)}
                title="Toggle View Once (Always E2E Encrypted)"
              >
                {isViewOnce ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 text-muted-foreground opacity-50" />}
              </Button>
              <Textarea 
                autoResize
                placeholder={isViewOnce ? "Type a secure message..." : "Type a message..."} 
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                className={`rounded-xl pr-12 py-3 focus-visible:ring-primary shadow-inner min-h-[44px] max-h-[120px] resize-none overflow-y-auto ${isViewOnce ? 'bg-amber-500/10 border-amber-500/50 placeholder:text-amber-500/50' : 'bg-muted/40'}`}
              />
              <Button 
                size="icon" 
                className="absolute right-1.5 bottom-1.5 h-9 w-9 rounded-full shadow-md"
                onClick={handleSendMessage} 
                disabled={!messageText.trim() || (isViewOnce && !activeChat?.publicKey)}
              >
                <Send className="h-4 w-4 ml-0.5" />
              </Button>
            </div>
            {activeChat?.publicKey ? (
              <p className="text-xs text-green-500 mt-2 ml-14 flex items-center gap-1">
                <Lock className="h-3 w-3" />
                This conversation is end-to-end encrypted.
              </p>
            ) : (
              <p className="text-xs text-red-500 mt-2 ml-14 flex items-center gap-1">
                <X className="h-3 w-3" />
                Peer hasn't set up E2E keys. Messages are sent in plaintext.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default ConnectPage;
