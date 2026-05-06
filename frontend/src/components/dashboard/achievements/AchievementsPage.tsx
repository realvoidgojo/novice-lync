
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, Trophy, FileCheck, Award, XCircle, Clock, CheckCircle, Filter, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CertificationList from "./CertificationList";
import AddCertificationForm from "./AddCertificationForm";
import AddAchievementForm from "./AddAchievementForm";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

import { useAuth } from "@/contexts/AuthContext";

type StatusFilter = 'all' | 'approved' | 'pending' | 'rejected';

const StatusFilterButton = ({ 
  status, 
  active, 
  onClick,
  label,
  count 
}: { 
  status: StatusFilter; 
  active: boolean; 
  onClick: () => void;
  label: string;
  count: number;
}) => (
  <Button
    variant={active ? "default" : "outline"}
    size="sm"
    onClick={onClick}
    className={`h-7 text-[10px] px-3 gap-1.5 ${
      active 
        ? 'bg-primary text-primary-foreground' 
        : 'bg-muted/50 border-border hover:bg-muted text-muted-foreground hover:text-foreground'
    }`}
  >
    {label}
    <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
      active ? 'bg-white/20' : 'bg-muted text-muted-foreground'
    }`}>
      {count}
    </span>
  </Button>
);

const AchievementsPage = () => {
  const [activeForm, setActiveForm] = useState<'none' | 'certification' | 'achievement'>('none');
  const [certFilter, setCertFilter] = useState<StatusFilter>('all');
  const [achieveFilter, setAchieveFilter] = useState<StatusFilter>('all');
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

  const filteredCertifications = achievementData?.certifications.filter(
    (c) => certFilter === 'all' || c.status?.toUpperCase() === certFilter.toUpperCase()
  ) ?? [];
  
  const filteredAchievements = achievementData?.achievements.filter(
    (a) => achieveFilter === 'all' || a.status?.toUpperCase() === achieveFilter.toUpperCase()
  ) ?? [];

  const getCountByStatus = (status: string) => 
    achievementData?.certifications.filter(c => c.status?.toUpperCase() === status.toUpperCase()).length ?? 0;
  const getAchieveCountByStatus = (status: string) => 
    achievementData?.achievements.filter(a => a.status?.toUpperCase() === status.toUpperCase()).length ?? 0;

  return (
    <div className="space-y-10 pb-10 relative">
      {/* Background Mesh Effect */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground bg-clip-text text-transparent">
              Certifications & Achievements
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              A verified showcase of your professional growth and milestones.
            </p>
          </div>
        </div>

        {/* Stats Overview */}
        {!isLoading && achievementData && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl">
            {[
              { label: 'Certifications', value: achievementData.certifications.length, icon: Award, color: 'text-blue-500', bg: 'bg-blue-500/10' },
              { label: 'Achievements', value: achievementData.achievements.length, icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-500/10' },
            ].map((stat, i) => (
              <Card key={i} className="border-border/50 bg-card/50 backdrop-blur-sm group hover:border-primary/30 transition-all">
                <CardContent className="p-6 flex items-center gap-6">
                  <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color} border border-current/10 shadow-lg shadow-current/5`}>
                    <stat.icon className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                    <p className="text-4xl font-black">{stat.value}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* 1. Certifications Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20 shadow-inner">
                        <Award className="h-6 w-6" />
                      </div>
                      <h2 className="text-xl font-bold">Certifications</h2>
                    </div>
                    <Button
                      onClick={() => setActiveForm('certification')}
                      variant="outline"
                      className="rounded-xl border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 text-blue-500 gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add New
                    </Button>
                  </div>

                  <div className="min-h-[400px]">
                    {filteredCertifications.length === 0 ? (
                      <Card className="border-dashed border-2 bg-muted/20 h-[400px] flex flex-col items-center justify-center text-center p-8">
                        <Award className="h-12 w-12 text-muted-foreground/30 mb-4" />
                        <h3 className="font-semibold text-muted-foreground">No certifications yet</h3>
                        <p className="text-sm text-muted-foreground/60 mt-1 max-w-[200px]">
                          Add your professional credentials to boost your profile.
                        </p>
                      </Card>
                    ) : (
                      <CertificationList items={filteredCertifications} />
                    )}
                  </div>
                </div>

                {/* 2. Achievements Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20 shadow-inner">
                        <Trophy className="h-6 w-6" />
                      </div>
                      <h2 className="text-xl font-bold">Achievements</h2>
                    </div>
                    <Button
                      onClick={() => setActiveForm('achievement')}
                      variant="outline"
                      className="rounded-xl border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-500 gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add New
                    </Button>
                  </div>

                  <div className="min-h-[400px]">
                    {filteredAchievements.length === 0 ? (
                      <Card className="border-dashed border-2 bg-muted/20 h-[400px] flex flex-col items-center justify-center text-center p-8">
                        <Trophy className="h-12 w-12 text-muted-foreground/30 mb-4" />
                        <h3 className="font-semibold text-muted-foreground">No achievements yet</h3>
                        <p className="text-sm text-muted-foreground/60 mt-1 max-w-[200px]">
                          Record your competition wins and milestones.
                        </p>
                      </Card>
                    ) : (
                      <CertificationList items={filteredAchievements} />
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </>
    </div>
  );
};


export default AchievementsPage;
