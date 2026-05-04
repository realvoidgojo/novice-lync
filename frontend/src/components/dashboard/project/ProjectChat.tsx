import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Send, Sparkles, PlusCircle, Image, FileText, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type Message = {
  id: string;
  text: string;
  sender: {
    id: string;
    name: string;
    avatar?: string;
  };
  timestamp: Date;
};

interface ProjectChatProps {
  projectId: string;
  team: Array<{
    id: string;
    name: string;
    role: string;
    avatar?: string;
  }>;
}

const ProjectChat = ({ projectId, team }: ProjectChatProps) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Initialize with some realistic history based on the team
  useEffect(() => {
    if (team && team.length > 0 && messages.length === 0) {
      const initialMessages: Message[] = [
        {
          id: "msg-1",
          text: "Hey team! How's everyone doing with their tasks?",
          sender: {
            id: team[0].id,
            name: team[0].name,
            avatar: team[0].avatar || "/placeholder.svg"
          },
          timestamp: new Date(Date.now() - 3600000 * 2) // 2 hours ago
        },
        {
          id: "msg-2",
          text: "I've finished the initial documentation. Would love some feedback!",
          sender: {
            id: team[1 % team.length].id,
            name: team[1 % team.length].name,
            avatar: team[1 % team.length].avatar || "/placeholder.svg"
          },
          timestamp: new Date(Date.now() - 3600000) // 1 hour ago
        }
      ];
      setMessages(initialMessages);
    }
  }, [team]);
  
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Auto-scroll to the bottom when new messages are added
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  
  const handleSendMessage = () => {
    if (!newMessage.trim() || !user) return;
    
    const message: Message = {
      id: `msg-${Date.now()}`,
      text: newMessage,
      sender: {
        id: user.id,
        name: user.name || user.fullName || "Me",
        avatar: user.avatar || "/placeholder.svg"
      },
      timestamp: new Date()
    };
    
    setMessages([...messages, message]);
    setNewMessage("");
    toast.success("Message sent");
  };
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isMe = (senderId: string) => user?.id === senderId;

  return (
    <div className="flex flex-col h-[600px] rounded-xl overflow-hidden border bg-card/40 backdrop-blur-md shadow-lg">
      {/* Chat Header */}
      <div className="py-4 px-6 border-b bg-gradient-to-r from-primary/20 via-primary/10 to-transparent flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Avatar className="h-10 w-10 border-2 border-primary">
              <AvatarImage src="/placeholder.svg" alt="Team" />
              <AvatarFallback>TC</AvatarFallback>
            </Avatar>
            <span className="absolute -right-1 -bottom-1 bg-green-500 rounded-full p-1 w-3 h-3 border border-white"></span>
          </div>
          <div>
            <h3 className="font-semibold">Project Team Chat</h3>
            <p className="text-xs text-muted-foreground">{team.length} members</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="gap-1">
          <Sparkles size={14} />
          <span>AI Assistant</span>
        </Button>
      </div>
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-card/30 to-card/10 backdrop-blur-md space-y-4">
        {messages.map((message) => (
          <div 
            key={message.id} 
            className={`flex items-start gap-3 ${isMe(message.sender.id) ? "justify-end" : ""}`}
          >
            {!isMe(message.sender.id) && (
              <Avatar className="h-8 w-8 mt-1">
                <AvatarImage src={message.sender.avatar} alt={message.sender.name} />
                <AvatarFallback>{message.sender.name.split(" ").map(n => n[0]).join("")}</AvatarFallback>
              </Avatar>
            )}
            
            <div className={`max-w-[80%] ${isMe(message.sender.id) ? "order-1" : "order-2"}`}>
              <div className="flex items-center gap-2 mb-1">
                {!isMe(message.sender.id) && (
                  <span className="font-medium text-sm">{message.sender.name}</span>
                )}
                <span className="text-xs text-muted-foreground">{formatTime(message.timestamp)}</span>
              </div>
              
              <Card className={`p-0 overflow-hidden ${
                isMe(message.sender.id) 
                  ? "bg-primary/90 text-primary-foreground border-primary/10" 
                  : "bg-muted/50"
              }`}>
                <CardContent className="p-3 text-sm">
                  {message.text}
                </CardContent>
              </Card>
            </div>
            
            {isMe(message.sender.id) && (
              <Avatar className="h-8 w-8 mt-1">
                <AvatarImage src={message.sender.avatar} alt={message.sender.name} />
                <AvatarFallback>{(message.sender.name || "Me").split(" ").map(n => n[0]).join("")}</AvatarFallback>
              </Avatar>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      {/* Message Input */}
      <div className="p-4 border-t bg-card">
        <div className="flex items-end gap-2">
          <Textarea 
            autoResize
            placeholder="Type your message..." 
            className="min-h-[44px] max-h-[200px] bg-card/50 backdrop-blur-sm overflow-y-auto"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <div className="flex flex-col justify-between gap-2">
            <Button size="icon" variant="ghost" className="rounded-full h-8 w-8">
              <Paperclip size={16} />
            </Button>
            <Button 
              size="icon" 
              className="rounded-full bg-primary h-8 w-8 glow-border"
              onClick={handleSendMessage}
            >
              <Send size={14} />
            </Button>
          </div>
        </div>
        <div className="flex gap-1 mt-2 justify-center">
          <Button variant="ghost" size="sm" className="h-8 text-xs">
            <Image size={14} className="mr-1" /> Add Image
          </Button>
          <Button variant="ghost" size="sm" className="h-8 text-xs">
            <FileText size={14} className="mr-1" /> Share File
          </Button>
          <Button variant="ghost" size="sm" className="h-8 text-xs">
            <PlusCircle size={14} className="mr-1" /> More
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProjectChat;
