
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import ProjectChat from "./ProjectChat";
import ProjectNoticeboard from "./ProjectNoticeboard";
import { MessageSquare, Megaphone } from "lucide-react";

interface ProjectCommunicationProps {
  projectId: string;
  team: Array<{
    id: string;
    name: string;
    role: string;
    avatar?: string;
  }>;
}

const ProjectCommunication = ({ projectId, team }: ProjectCommunicationProps) => {
  const [activeTab, setActiveTab] = useState("chat");
  
  return (
    <div className="space-y-6">
      <Tabs 
        defaultValue="chat" 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="grid grid-cols-2 w-[400px] mb-6">
          <TabsTrigger 
            value="chat" 
            className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            <MessageSquare size={16} />
            <span>Team Chat</span>
          </TabsTrigger>
          <TabsTrigger 
            value="noticeboard" 
            className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            <Megaphone size={16} />
            <span>Noticeboard</span>
          </TabsTrigger>
        </TabsList>
        
        <div className="flex-1 overflow-hidden">
          <TabsContent value="chat" className="mt-0 h-full">
            <ProjectChat projectId={projectId} team={team} />
          </TabsContent>
          
          <TabsContent value="noticeboard" className="mt-0">
            <Card className="border-0 shadow-none bg-transparent">
              <CardContent className="p-0">
                <ProjectNoticeboard projectId={projectId} />
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default ProjectCommunication;
