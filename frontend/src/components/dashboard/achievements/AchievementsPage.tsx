
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, Trophy, FileCheck, Award, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CertificationList from "./CertificationList";
import AddCertificationForm from "./AddCertificationForm";
import AddAchievementForm from "./AddAchievementForm";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

import { useAuth } from "@/contexts/AuthContext";

const AchievementsPage = () => {
  const [activeForm, setActiveForm] = useState<'none' | 'certification' | 'achievement'>('none');
  const { user } = useAuth();

  const { data: achievementData, isLoading } = useQuery({
    queryKey: ['achievements', 'v2'],
    queryFn: async () => {
      console.log('[Frontend] Fetching achievements...');
      const data = await api.get('/dashboard/achievements');
      console.log('[Frontend] Received data:', data);
      // Normalize: ensure certifications and achievements are always arrays
      const certifications = Array.isArray(data?.certifications) ? data.certifications : [];
      const achievements = Array.isArray(data?.achievements) ? data.achievements : [];
      return { name: data?.name ?? '', certifications, achievements };
    },
    enabled: !!user,
    staleTime: 0,
  });

  const allItems = [
    ...(achievementData?.certifications ?? []),
    ...(achievementData?.achievements ?? []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Achievements & Certifications</h1>
          <p className="text-muted-foreground mt-1">
            Track your accomplishments and professional records
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeForm === 'none' && (
            <div className="flex gap-2">
              <Button 
                onClick={() => setActiveForm('certification')} 
                className="gap-1 bg-blue-600 hover:bg-blue-700"
              >
                <Award className="h-4 w-4" />
                Add Certificate
              </Button>
              <Button 
                onClick={() => setActiveForm('achievement')} 
                className="gap-1 bg-purple-600 hover:bg-purple-700"
              >
                <Plus className="h-4 w-4" />
                Add Achievement
              </Button>
            </div>
          )}
        </div>
      </div>

      <>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <div className="h-40 bg-muted rounded-xl" />
              </Card>
            ))}
          </div>
        ) : !achievementData ? (
          <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed rounded-xl bg-destructive/5 text-destructive border-destructive/20">
            <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="text-lg font-semibold">Failed to load achievements</h3>
            <p className="text-sm opacity-80 mt-1 mb-6">There was an error connecting to the achievements service.</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : (
          <>
            {activeForm === 'certification' && (
              <AddCertificationForm onCancel={() => setActiveForm('none')} />
            )}
            {activeForm === 'achievement' && (
              <AddAchievementForm onCancel={() => setActiveForm('none')} />
            )}

            {activeForm === 'none' && (
              <Tabs defaultValue="all">
                <TabsList>
                  <TabsTrigger value="all" className="gap-2">
                    <Trophy className="h-4 w-4" />
                    All Records
                  </TabsTrigger>
                  <TabsTrigger value="approved" className="gap-2">
                    <FileCheck className="h-4 w-4" />
                    Approved
                  </TabsTrigger>
                  <TabsTrigger value="pending" className="gap-2">
                    <Clock className="h-4 w-4" />
                    Pending
                  </TabsTrigger>
                  <TabsTrigger value="rejected" className="gap-2">
                    <XCircle className="h-4 w-4" />
                    Rejected
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="mt-6">
                  <CertificationList items={allItems} />
                </TabsContent>
                
                <TabsContent value="approved" className="mt-6">
                  <CertificationList 
                    items={allItems.filter(
                      (item: any) => item.status?.toLowerCase() === "approved"
                    )} 
                  />
                </TabsContent>
                
                <TabsContent value="pending" className="mt-6">
                  <CertificationList 
                    items={allItems.filter(
                      (item: any) => item.status?.toLowerCase() === "pending"
                    )} 
                  />
                </TabsContent>
                
                <TabsContent value="rejected" className="mt-6">
                  <CertificationList 
                    items={allItems.filter(
                      (item: any) => item.status?.toLowerCase() === "rejected"
                    )} 
                  />
                </TabsContent>
              </Tabs>
            )}
          </>
        )}
      </>
    </div>
  );
};


export default AchievementsPage;
