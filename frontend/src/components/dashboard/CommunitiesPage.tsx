import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, GraduationCap, Search, PlusCircle, LayoutGrid, Info } from "lucide-react";
import CommunityExplore from "./communities/CommunityExplore";
import SubmitCommunityDialog from "./communities/SubmitCommunityDialog";
import { Button } from "@/components/ui/button";

const CommunitiesPage = () => {
  const [activeTab, setActiveTab] = useState("global");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);

  return (
    <div className="space-y-8 pb-10">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-card/50 backdrop-blur-sm p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <LayoutGrid size={24} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Hubs & Communities</h1>
          </div>
          <p className="text-muted-foreground text-sm font-medium ml-1">
            Discover centers of innovation, collaboration, and learning
          </p>
        </div>
        
        <div className="relative w-full md:w-[450px] group">
          <div className="absolute inset-0 bg-primary/5 blur-xl group-hover:bg-primary/10 transition-all rounded-full" />
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground group-hover:text-primary transition-colors h-5 w-5 z-10" />
          <Input 
            placeholder="Search communities, domains, or locations..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 bg-card border-border focus:border-primary/50 transition-all text-sm h-14 rounded-xl relative z-10 shadow-md"
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-muted/40 rounded-[2.5rem] p-1 border border-border/50 shadow-inner">
        <Card className="bg-card/40 backdrop-blur-sm -xl border-0 shadow-md rounded-[2.4rem] overflow-hidden">
          <Tabs 
            defaultValue="global" 
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <div className="px-8 pt-8 pb-4 border-b border-border/50 flex flex-col sm:flex-row justify-between items-center gap-6 bg-card/20">
              <TabsList className="bg-muted p-1 h-auto rounded-xl border border-border/50">
                <TabsTrigger 
                  value="global" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2.5 items-center px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
                >
                  <Globe size={14} />
                  <span>Verified Hubs</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="local" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2.5 items-center px-6 py-2.5 rounded-lg transition-all font-semibold text-xs"
                >
                  <GraduationCap size={14} />
                  <span>Student Hubs</span>
                </TabsTrigger>
              </TabsList>
              
              {activeTab === "local" && (
                <Button 
                  onClick={() => setIsSubmitDialogOpen(true)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-2 px-6 h-11 rounded-xl shadow-sm border border-border/50 shadow-primary/20 font-bold text-xs transition-all hover:scale-105 active:scale-95"
                >
                  <PlusCircle size={18} />
                  <span>Propose New Hub</span>
                </Button>
              )}
            </div>
            
            <TabsContent value="global" className="p-8 focus-visible:outline-none min-h-[500px]">
              <div className="mb-8 bg-blue-500/10 border border-blue-500/20 p-5 rounded-2xl flex items-center gap-4 text-blue-600 dark:text-blue-400">
                <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-500/30">
                  <Info className="h-5 w-5 shrink-0" />
                </div>
                <div>
                  <p className="text-xs font-bold text-blue-500">Official Verified Groups</p>
                  <p className="text-[11px] font-medium opacity-80">These are pre-verified global communities managed by platform administrators.</p>
                </div>
              </div>
              <CommunityExplore type="GLOBAL" search={searchQuery} />
            </TabsContent>
            
            <TabsContent value="local" className="p-8 focus-visible:outline-none min-h-[500px]">
              <div className="mb-8 bg-amber-500/10 border border-amber-500/20 p-5 rounded-2xl flex items-center gap-4 text-amber-700 dark:text-amber-500">
                <div className="p-2.5 bg-amber-500/20 rounded-xl border border-amber-500/30">
                  <GraduationCap className="h-5 w-5 shrink-0" />
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-600">Student-Led Local Hubs</p>
                  <p className="text-[11px] font-medium opacity-80">Join regional or college-specific communities submitted by fellow students.</p>
                </div>
              </div>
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
