
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, Trophy, FileCheck, Award, XCircle, Clock, CheckCircle, Filter } from "lucide-react";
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
        : 'bg-slate-950/50 border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200'
    }`}
  >
    {label}
    <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
      active ? 'bg-white/20' : 'bg-slate-800 text-slate-500'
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Certifications & Achievements</h1>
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4">
                {/* 1. Certifications Section */}
                <Card className="flex flex-col border-slate-800 bg-slate-900 shadow-xl overflow-hidden group min-h-[600px] text-slate-50">
                  <CardHeader className="flex flex-col gap-3 border-b border-slate-800/50 py-4 px-5 bg-slate-900/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                          <Award className="h-5 w-5" />
                        </div>
                        <div>
                          <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
                            Certifications
                          </CardTitle>
                        </div>
                      </div>
                      <Button
                        onClick={() => setActiveForm('certification')}
                        variant="outline"
                        size="sm"
                        className="h-8 text-[10px] px-3 bg-slate-950/50 border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-blue-400 gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add New
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Filter className="w-3 h-3 text-slate-600" />
                      <StatusFilterButton status="all" active={certFilter === 'all'} onClick={() => setCertFilter('all')} label="All" count={achievementData?.certifications.length ?? 0} />
                      <StatusFilterButton status="approved" active={certFilter === 'approved'} onClick={() => setCertFilter('approved')} label="Approved" count={getCountByStatus('approved')} />
                      <StatusFilterButton status="pending" active={certFilter === 'pending'} onClick={() => setCertFilter('pending')} label="Pending" count={getCountByStatus('pending')} />
                      <StatusFilterButton status="rejected" active={certFilter === 'rejected'} onClick={() => setCertFilter('rejected')} label="Rejected" count={getCountByStatus('rejected')} />
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 overflow-y-auto p-0 styled-scrollbar">
                    {filteredCertifications.length === 0 ? (
                      <div className="h-full min-h-[300px] flex flex-col items-center justify-center p-8 text-center opacity-40">
                        <Award className="h-12 w-12 text-slate-700 mb-4" />
                        <p className="text-sm text-slate-500 italic">
                          {certFilter === 'all' ? 'No certifications recorded yet.' : `No ${certFilter} certifications.`}
                        </p>
                      </div>
                    ) : (
                      <CertificationList items={filteredCertifications} />
                    )}
                  </CardContent>
                </Card>

                {/* 2. Achievements Section */}
                <Card className="flex flex-col border-slate-800 bg-slate-900 shadow-xl overflow-hidden group min-h-[600px] text-slate-50">
                  <CardHeader className="flex flex-col gap-3 border-b border-slate-800/50 py-4 px-5 bg-slate-900/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20">
                          <Trophy className="h-5 w-5" />
                        </div>
                        <div>
                          <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
                            Achievements
                          </CardTitle>
                        </div>
                      </div>
<Button
                        onClick={() => setActiveForm('achievement')}
                        variant="outline"
                        size="sm"
                        className="h-8 text-[10px] px-3 bg-slate-950/50 border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-amber-400 gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add New
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Filter className="w-3 h-3 text-slate-600" />
                      <StatusFilterButton status="all" active={achieveFilter === 'all'} onClick={() => setAchieveFilter('all')} label="All" count={achievementData?.achievements.length ?? 0} />
                      <StatusFilterButton status="approved" active={achieveFilter === 'approved'} onClick={() => setAchieveFilter('approved')} label="Approved" count={getAchieveCountByStatus('approved')} />
                      <StatusFilterButton status="pending" active={achieveFilter === 'pending'} onClick={() => setAchieveFilter('pending')} label="Pending" count={getAchieveCountByStatus('pending')} />
                      <StatusFilterButton status="rejected" active={achieveFilter === 'rejected'} onClick={() => setAchieveFilter('rejected')} label="Rejected" count={getAchieveCountByStatus('rejected')} />
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 overflow-y-auto p-0 styled-scrollbar">
                    {filteredAchievements.length === 0 ? (
                      <div className="h-full min-h-[300px] flex flex-col items-center justify-center p-8 text-center opacity-40">
                        <Trophy className="h-12 w-12 text-slate-700 mb-4" />
                        <p className="text-sm text-slate-500 italic">
                          {achieveFilter === 'all' ? 'No achievements recorded yet.' : `No ${achieveFilter} achievements.`}
                        </p>
                      </div>
                    ) : (
                      <CertificationList items={filteredAchievements} />
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}
      </>
    </div>
  );
};


export default AchievementsPage;
