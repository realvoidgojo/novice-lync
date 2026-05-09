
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
    <div className="space-y-6 md:space-y-10 pb-20 md:pb-10 relative">
      {/* Background Mesh Effect */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1 md:space-y-2">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground bg-clip-text text-transparent">
              Certifications & Achievements
            </h1>
            <p className="text-muted-foreground text-sm md:text-lg">
              A verified showcase of your professional growth and milestones.
            </p>
          </div>
        </div>

        {/* Stats Overview */}
        {!isLoading && achievementData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {[
              { label: 'Certifications', sub: 'Academic & Professional', value: achievementData.certifications.length, icon: Award, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
              { label: 'Achievements', sub: 'Wins & Milestones', value: achievementData.achievements.length, icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
            ].map((stat, i) => (
              <Card key={i} className={`border-2 ${stat.border} bg-card/40 backdrop-blur-md group hover:scale-[1.01] transition-all duration-300 relative overflow-hidden rounded-3xl`}>
                {/* Decorative background glow */}
                <div className={`absolute top-0 right-0 w-32 h-32 ${stat.bg} blur-[60px] opacity-30 -mr-10 -mt-10 group-hover:opacity-50 transition-opacity`} />
                
                <CardContent className="p-5 md:p-8 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 md:gap-8">
                    <div className={`p-3.5 md:p-5 rounded-2xl ${stat.bg} ${stat.color} border border-current/10 shadow-xl shadow-current/5 transition-transform group-hover:rotate-6 shrink-0`}>
                      <stat.icon className="w-6 h-6 md:w-10 md:h-10" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] md:text-sm font-bold text-muted-foreground uppercase tracking-[0.2em] mb-1 truncate">{stat.label}</p>
                      <p className="text-[9px] md:text-xs text-muted-foreground/60 font-medium truncate">{stat.sub}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-4xl md:text-6xl font-black ${stat.color} tracking-tighter`}>{stat.value}</p>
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* 1. Certifications Section */}
        <div className="space-y-4 md:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-blue-500/10 pb-4 gap-4">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20 shadow-lg shadow-blue-500/5 shrink-0">
                <Award className="h-6 w-6 md:h-7 md:w-7" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight">Certifications</h2>
                <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-widest">Academic & Professional</p>
              </div>
            </div>
            <Button
              onClick={() => setActiveForm('certification')}
              variant="outline"
              className="w-full sm:w-auto rounded-xl border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 text-blue-500 gap-2 font-bold text-xs"
            >
              <Plus className="h-4 w-4" />
              Add New
            </Button>
          </div>

          <div className="min-h-[400px] animate-in fade-in duration-500">
            {filteredCertifications.length === 0 ? (
              <Card className="border-dashed border-2 bg-blue-500/[0.02] border-blue-500/10 h-[400px] flex flex-col items-center justify-center text-center p-8 rounded-3xl">
                <Award className="h-16 w-16 text-blue-500/20 mb-6" />
                <h3 className="text-lg font-bold text-muted-foreground">No certifications yet</h3>
                <p className="text-sm text-muted-foreground/60 mt-2 max-w-[240px]">
                  Showcase your professional credentials and stand out from the crowd.
                </p>
              </Card>
            ) : (
              <CertificationList items={filteredCertifications} />
            )}
          </div>
        </div>

        {/* 2. Achievements Section */}
        <div className="space-y-4 md:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-amber-500/10 pb-4 gap-4">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20 shadow-lg shadow-amber-500/5 shrink-0">
                <Trophy className="h-6 w-6 md:h-7 md:w-7" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight">Achievements</h2>
                <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-widest">Wins & Milestones</p>
              </div>
            </div>
            <Button
              onClick={() => setActiveForm('achievement')}
              variant="outline"
              className="w-full sm:w-auto rounded-xl border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-500 gap-2 font-bold text-xs"
            >
              <Plus className="h-4 w-4" />
              Add New
            </Button>
          </div>

          <div className="min-h-[400px] animate-in fade-in duration-500">
            {filteredAchievements.length === 0 ? (
              <Card className="border-dashed border-2 bg-amber-500/[0.02] border-amber-500/10 h-[400px] flex flex-col items-center justify-center text-center p-8 rounded-3xl">
                <Trophy className="h-16 w-16 text-amber-500/20 mb-6" />
                <h3 className="text-lg font-bold text-muted-foreground">No achievements yet</h3>
                <p className="text-sm text-muted-foreground/60 mt-2 max-w-[240px]">
                  Share your competition wins and significant professional milestones.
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
