
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import CommunityList from "./communities/CommunityList";
import CommunityExplore from "./communities/CommunityExplore";
import CommunityFeatured from "./communities/CommunityFeatured";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PanelRightOpen, Sparkles, Globe, Compass } from "lucide-react";

const CommunitiesPage = () => {
  const [activeTab, setActiveTab] = useState("my-communities");
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Communities</h1>
          <p className="text-muted-foreground mt-1">
            Connect with others, share ideas, and learn together
          </p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 rounded-xl p-0.5 mt-6">
        <Card className="glass bg-card/70 backdrop-blur border-0 shadow-md">
          <Tabs 
            defaultValue="my-communities" 
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <div className="px-6 pt-6 pb-2 border-b border-border/40">
              <TabsList className="w-full max-w-md grid grid-cols-3 bg-muted/50">
                <TabsTrigger 
                  value="my-communities" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2 items-center"
                >
                  <PanelRightOpen size={16} />
                  <span>My Communities</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="featured" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2 items-center"
                >
                  <Sparkles size={16} />
                  <span>Featured</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="explore" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground flex gap-2 items-center"
                >
                  <Compass size={16} />
                  <span>Explore</span>
                </TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="my-communities" className="p-6">
              <CommunityList />
            </TabsContent>
            
            <TabsContent value="featured" className="p-6">
              <CommunityFeatured />
            </TabsContent>
            
            <TabsContent value="explore" className="p-6">
              <CommunityExplore />
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default CommunitiesPage;
