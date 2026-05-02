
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
              <div className="space-y-12">
                {/* 1. Certifications Section */}
                <section className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 border border-blue-500/20">
                        <Award className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold">Professional Certifications</h2>
                        <p className="text-sm text-muted-foreground italic">Verified credentials from Udemy, NPTEL, Coursera, etc.</p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => setActiveForm('certification')} 
                      className="gap-1.5 bg-blue-600 hover:bg-blue-700 h-9 font-semibold shadow-sm"
                    >
                      <Plus className="h-4 w-4" />
                      Add Certificate
                    </Button>
                  </div>

                  <div className="mt-4">
                    <CertificationList items={achievementData.certifications} />
                  </div>
                </section>

                {/* 2. Achievements Section */}
                <section className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600 border border-purple-500/20">
                        <Trophy className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold">Competitive Achievements</h2>
                        <p className="text-sm text-muted-foreground italic">Hackathons, coding contests, and extracurricular honors.</p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => setActiveForm('achievement')} 
                      className="gap-1.5 bg-purple-600 hover:bg-purple-700 h-9 font-semibold shadow-sm"
                    >
                      <Plus className="h-4 w-4" />
                      Add Achievement
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <CertificationList items={achievementData.achievements} />
                    {achievementData.achievements.length === 0 && (
                      <div className="py-12 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center bg-muted/20">
                         <Trophy className="h-10 w-10 text-muted-foreground/30 mb-3" />
                         <p className="text-muted-foreground text-sm">No achievements listed yet.</p>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </>
    </div>
  );
};


export default AchievementsPage;
