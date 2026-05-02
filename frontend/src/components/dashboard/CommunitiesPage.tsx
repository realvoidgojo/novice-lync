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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-900/50 p-8 rounded-3xl border border-slate-800 shadow-2xl">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <LayoutGrid size={24} />
            </div>
            <h1 className="text-4xl font-black uppercase tracking-tight text-slate-100">Communities</h1>
          </div>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-[0.2em] ml-1">
            Discover hubs of innovation & collaboration
          </p>
        </div>
        
        <div className="relative w-full md:w-[450px] group">
          <div className="absolute inset-0 bg-primary/5 blur-xl group-hover:bg-primary/10 transition-all rounded-full" />
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-600 group-hover:text-primary transition-colors h-5 w-5 z-10" />
          <Input 
            placeholder="Search communities, domains, or locations..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 bg-slate-950 border-slate-800 focus:border-primary/50 transition-all text-sm h-14 rounded-2xl relative z-10 shadow-2xl"
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-slate-950/40 rounded-[2.5rem] p-1 border border-slate-800/50 shadow-inner">
        <Card className="bg-slate-900/40 backdrop-blur-xl border-0 shadow-2xl rounded-[2.4rem] overflow-hidden">
          <Tabs 
            defaultValue="global" 
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <div className="px-8 pt-8 pb-4 border-b border-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-6 bg-slate-900/20">
              <TabsList className="bg-slate-950 p-1.5 h-auto rounded-2xl border border-slate-800">
                <TabsTrigger 
                  value="global" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-3 items-center px-8 py-3 rounded-xl transition-all font-black uppercase text-[10px] tracking-widest"
                >
                  <Globe size={16} />
                  <span>Verified Hubs</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="local" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-3 items-center px-8 py-3 rounded-xl transition-all font-black uppercase text-[10px] tracking-widest"
                >
                  <GraduationCap size={16} />
                  <span>Student Hubs</span>
                </TabsTrigger>
              </TabsList>
              
              {activeTab === "local" && (
                <Button 
                  onClick={() => setIsSubmitDialogOpen(true)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-3 px-8 h-12 rounded-2xl shadow-xl shadow-primary/20 font-black uppercase text-[10px] tracking-widest transition-all hover:scale-105 active:scale-95"
                >
                  <PlusCircle size={20} />
                  <span>Propose New Hub</span>
                </Button>
              )}
            </div>
            
            <TabsContent value="global" className="p-8 focus-visible:outline-none min-h-[500px]">
              <div className="mb-8 bg-blue-500/5 border border-blue-500/10 p-4 rounded-2xl flex items-center gap-4 text-blue-400">
                <div className="p-2 bg-blue-500/10 rounded-xl">
                  <Info className="h-5 w-5 shrink-0" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest">Official Verified Groups</p>
                  <p className="text-[11px] font-bold opacity-70">These are pre-verified global communities managed by platform administrators.</p>
                </div>
              </div>
              <CommunityExplore type="GLOBAL" search={searchQuery} />
            </TabsContent>
            
            <TabsContent value="local" className="p-8 focus-visible:outline-none min-h-[500px]">
              <div className="mb-8 bg-amber-500/5 border border-amber-500/10 p-4 rounded-2xl flex items-center gap-4 text-amber-500">
                <div className="p-2 bg-amber-500/10 rounded-xl">
                  <GraduationCap className="h-5 w-5 shrink-0" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest">Student-Led Local Hubs</p>
                  <p className="text-[11px] font-bold opacity-70">Join regional or college-specific communities submitted by fellow students.</p>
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
