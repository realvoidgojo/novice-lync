import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, GraduationCap, Search, PlusCircle } from "lucide-react";
import CommunityExplore from "./communities/CommunityExplore";
import SubmitCommunityDialog from "./communities/SubmitCommunityDialog";
import { Button } from "@/components/ui/button";

const CommunitiesPage = () => {
  const [activeTab, setActiveTab] = useState("global");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Communities</h1>
          <p className="text-muted-foreground mt-1">
            Discover and join communities that matter to you
          </p>
        </div>
        
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input 
            placeholder="Search all communities..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background/50 border-border/50 focus-visible:ring-primary/20"
          />
        </div>
      </div>

      <div className="bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 rounded-xl p-0.5">
        <Card className="glass bg-card/70 backdrop-blur border-0 shadow-md">
          <Tabs 
            defaultValue="global" 
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <div className="px-6 pt-6 pb-2 border-b border-border/40 flex flex-col sm:flex-row justify-between items-center gap-4">
              <TabsList className="bg-muted/50 p-1">
                <TabsTrigger 
                  value="global" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2 items-center px-6 py-2 rounded-md transition-all"
                >
                  <Globe size={16} />
                  <span>Global Communities</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="local" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2 items-center px-6 py-2 rounded-md transition-all"
                >
                  <GraduationCap size={16} />
                  <span>Local Communities</span>
                </TabsTrigger>
              </TabsList>
              
              {activeTab === "local" && (
                <Button 
                  onClick={() => setIsSubmitDialogOpen(true)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-2 px-4 shadow-lg shadow-primary/20"
                >
                  <PlusCircle size={18} />
                  <span>Submit Community</span>
                </Button>
              )}
            </div>
            
            <TabsContent value="global" className="p-6 focus-visible:outline-none">
              <div className="mb-4 bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg flex items-center gap-3 text-blue-700 dark:text-blue-400">
                <Globe className="h-5 w-5 shrink-0" />
                <p className="text-sm font-medium">Global communities are official verified groups and are currently view-only.</p>
              </div>
              <CommunityExplore type="GLOBAL" search={searchQuery} />
            </TabsContent>
            
            <TabsContent value="local" className="p-6 focus-visible:outline-none">
              <CommunityExplore type="LOCAL" search={searchQuery} />
            </TabsContent>
          </Tabs>
        </Card>
      </div>
      
      <SubmitCommunityDialog 
        isOpen={isSubmitDialogOpen} 
        onClose={() => setIsSubmitDialogOpen(false)} 
      />
    </div>
  );
};

export default CommunitiesPage;
