import React, { useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Github, Linkedin, Twitter, Globe, MapPin, Building2, 
  GraduationCap, Calendar, Users, FolderKanban, Shield, 
  MessageSquare, Edit, ArrowLeft, TerminalSquare, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

// Generates a random color index from 0 to 4 to represent the GitHub heatmap intensity
const generateMockHeatmap = () => {
  const days = 365; // ~52 weeks * 7 days
  return Array.from({ length: days }).map(() => {
    // 60% chance of 0 activity, 40% chance of some activity
    if (Math.random() < 0.6) return 0;
    return Math.floor(Math.random() * 4) + 1;
  });
};

const getColorClass = (level: number) => {
  switch (level) {
    case 1: return 'bg-primary/30';
    case 2: return 'bg-primary/50';
    case 3: return 'bg-primary/80';
    case 4: return 'bg-primary';
    default: return 'bg-muted/30'; // empty
  }
};

const HeatmapMock = () => {
  const data = useMemo(() => generateMockHeatmap(), []);
  
  return (
    <div className="flex flex-col gap-2 p-4 rounded-xl border bg-card w-full overflow-x-auto">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-sm font-semibold">Activity Heatmap</h3>
        <span className="text-xs text-muted-foreground">{data.filter(d => d > 0).length} contributions in the last year</span>
      </div>
      <div className="min-w-fit">
        <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gridAutoFlow: 'column', gap: '3px' }}>
          {data.map((level, i) => (
            <div 
              key={i} 
              className={`w-3 h-3 rounded-[2px] ${getColorClass(level)} hover:ring-1 hover:ring-primary/50 transition-all cursor-pointer`}
              title={`Activity level: ${level}`}
            />
          ))}
        </div>
        <div className="flex justify-between items-center text-[10px] text-muted-foreground mt-2">
          <span>Less</span>
          <div className="flex gap-[3px]">
            {[0, 1, 2, 3, 4].map(l => (
               <div key={l} className={`w-3 h-3 rounded-[2px] ${getColorClass(l)}`} />
            ))}
          </div>
          <span>More</span>
        </div>
      </div>
    </div>
  );
};

const ProfileSkeleton = () => (
  <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
    <Skeleton className="h-8 w-24 mb-6" />
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4 space-y-6">
        <Card>
          <CardContent className="p-6 flex flex-col items-center">
            <Skeleton className="h-32 w-32 rounded-full mb-4" />
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-32 mb-6" />
            <Skeleton className="h-10 w-full rounded-md" />
          </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  </div>
);

const PublicProfileImpl = ({ githubUsername }: { githubUsername: string }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  
  const isOwnProfile = currentUser?.githubUsername === githubUsername;

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['publicProfile', githubUsername],
    queryFn: async () => await api.get(`/users/profile/${githubUsername}`),
    retry: false
  });

  if (isLoading) return <ProfileSkeleton />;

  if (isError || !profile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-muted p-6 rounded-full mb-6">
          <TerminalSquare className="w-16 h-16 text-muted-foreground opacity-50" />
        </div>
        <h1 className="text-3xl font-bold mb-2 tracking-tight">404 - Profile Not Found</h1>
        <p className="text-muted-foreground max-w-md mx-auto mb-8">
          We couldn't find a user registered with the GitHub username <span className="font-mono bg-muted px-1 py-0.5 rounded text-foreground">@{githubUsername}</span>.
        </p>
        <Button onClick={() => navigate('/dashboard/connect')} variant="default" className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Go back to Connect
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Top Banner Area (Optional context for navigation) */}
      <div className="border-b bg-card py-4 px-4 md:px-8 flex items-center justify-between sticky top-0 z-10 shadow-sm">
         <div className="flex items-center gap-4">
           {currentUser && (
             <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="hidden md:flex gap-2">
               <ArrowLeft className="w-4 h-4" /> Back
             </Button>
           )}
           <span className="font-mono font-semibold text-sm">
             novice lync/<span className="text-primary">@{profile.githubUsername}</span>
           </span>
         </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 md:p-8 mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Personal Info */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="overflow-hidden border-border/50 shadow-sm relative">
            <div className="h-24 bg-gradient-to-br from-primary/20 via-primary/5 to-background border-b" />
            <CardContent className="p-6 flex flex-col relative -mt-12">
              <Avatar className="h-24 w-24 border-4 border-card shadow-sm mb-4 bg-muted">
                <AvatarImage src={profile.avatar || `https://github.com/${profile.githubUsername}.png`} />
                <AvatarFallback>{profile.fullName?.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              
              <div className="space-y-1 mb-4">
                <h1 className="text-2xl font-bold tracking-tight">{profile.fullName}</h1>
                <p className="text-muted-foreground flex items-center gap-1.5 font-mono text-sm">
                   <Github className="w-4 h-4" /> {profile.githubUsername}
                </p>
              </div>

              {profile.bio && (
                <p className="text-sm border-l-2 border-primary/50 pl-3 py-1 mb-6 text-foreground/90 italic">
                  "{profile.bio}"
                </p>
              )}

              <div className="w-full">
                {!isOwnProfile && (
                  <Button className="w-full gap-2 font-semibold shadow-md">
                    <MessageSquare className="w-4 h-4" /> Connect
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
             <CardContent className="p-6 space-y-4">
                <div className="space-y-3">
                  {profile.department && (
                    <div className="flex items-center gap-3 text-sm">
                      <GraduationCap className="w-4 h-4 text-muted-foreground" />
                      <span>{profile.department} {profile.year && <span className="opacity-70">({profile.year})</span>}</span>
                    </div>
                  )}
                  {profile.primaryRole && (
                    <div className="flex items-center gap-3 text-sm">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      <span>{profile.primaryRole}</span>
                    </div>
                  )}
                </div>

                <div className="border-t pt-4 flex gap-4 mt-2">
                   {profile.githubUsername && (
                     <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-2 bg-muted rounded-full hover:bg-primary/20 hover:text-primary">
                       <Github className="w-4 h-4" />
                     </a>
                   )}
                   {profile.linkedinUrl && (
                     <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-2 bg-muted rounded-full hover:bg-blue-500/20 hover:text-blue-500">
                       <Linkedin className="w-4 h-4" />
                     </a>
                   )}
                   {profile.twitterUrl && (
                     <a href={profile.twitterUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-2 bg-muted rounded-full hover:bg-sky-500/20 hover:text-sky-500">
                       <Twitter className="w-4 h-4" />
                     </a>
                   )}
                   {profile.portfolioUrl && (
                     <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-2 bg-muted rounded-full hover:bg-primary/20 hover:text-primary">
                       <Globe className="w-4 h-4" />
                     </a>
                   )}
                </div>
             </CardContent>
          </Card>

          <div className="space-y-3 px-1">
             <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Skills</h3>
             <div className="flex flex-wrap gap-2">
                {profile.primarySkill && (
                  <Badge variant="default" className="text-xs shadow-sm bg-primary/90">{profile.primarySkill}</Badge>
                )}
                {profile.secondarySkills?.map((skill: string, index: number) => (
                  <Badge key={index} variant="secondary" className="text-xs border border-border/50 bg-secondary/50">{skill}</Badge>
                ))}
                {!profile.primarySkill && (!profile.secondarySkills || profile.secondarySkills.length === 0) && (
                  <p className="text-sm text-muted-foreground italic">No skills listed</p>
                )}
             </div>
          </div>
        </div>

        {/* Right Column: Stats & Activity */}
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-border/50 shadow-sm bg-card hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-blue-500/10 text-blue-500 rounded-md"><Users className="w-4 h-4" /></div>
                  <span className="text-sm font-medium text-muted-foreground">Connections</span>
                </div>
                <div className="text-3xl font-bold">
                  {(profile._count?.sentRequests || 0) + (profile._count?.receivedRequests || 0)}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-card hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-green-500/10 text-green-500 rounded-md"><FolderKanban className="w-4 h-4" /></div>
                  <span className="text-sm font-medium text-muted-foreground">Teams Joined</span>
                </div>
                <div className="text-3xl font-bold">
                  {profile._count?.teams || 0}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-card hover:border-primary/30 transition-colors relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <Shield className="w-24 h-24" />
              </div>
              <CardContent className="p-6 flex flex-col justify-center relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-amber-500/10 text-amber-500 rounded-md"><Shield className="w-4 h-4" /></div>
                  <span className="text-sm font-medium text-muted-foreground">Platform Rank</span>
                </div>
                <div className="text-3xl font-bold flex items-baseline gap-2">
                  {profile.points || 0}
                  <span className="text-xs text-muted-foreground font-normal">pts</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <HeatmapMock />

          <Card className="border-border/50 shadow-sm overflow-hidden">
            <CardHeader className="border-b pb-4 px-6 pt-6 bg-muted/20">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Award className="w-5 h-5 text-primary" />
                  Achievements
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
               {/* Achievement List */}
               <div className="divide-y">
                 <div className="p-4 sm:p-6 flex items-start gap-4 hover:bg-primary/5 transition-colors">
                   <div className="bg-amber-500/10 p-2.5 rounded-xl text-amber-500 shrink-0 border border-amber-500/20">
                     <Award className="w-5 h-5" />
                   </div>
                   <div>
                     <p className="text-sm font-bold">Hackathon Winner</p>
                     <p className="text-xs text-muted-foreground mt-1">First place in the "Code for Change" National Hackathon 2025.</p>
                     <p className="text-[10px] text-primary/80 font-mono mt-2 flex items-center gap-1">
                       <Shield className="w-3 h-3" /> VERIFIED ACHIEVEMENT
                     </p>
                   </div>
                 </div>
                 
                 <div className="p-4 sm:p-6 flex items-start gap-4 hover:bg-primary/5 transition-colors">
                   <div className="bg-blue-500/10 p-2.5 rounded-xl text-blue-500 shrink-0 border border-blue-500/20">
                     <FolderKanban className="w-5 h-5" />
                   </div>
                   <div>
                     <p className="text-sm font-bold">Top Contributor</p>
                     <p className="text-xs text-muted-foreground mt-1">Successfully merged 5+ major pull requests into core platform projects.</p>
                     <p className="text-[10px] text-primary/80 font-mono mt-2 flex items-center gap-1">
                       <Shield className="w-3 h-3" /> VERIFIED ACHIEVEMENT
                     </p>
                   </div>
                 </div>

                 <div className="p-4 sm:p-6 flex items-start gap-4 hover:bg-primary/5 transition-colors">
                   <div className="bg-green-500/10 p-2.5 rounded-xl text-green-500 shrink-0 border border-green-500/20">
                     <Users className="w-5 h-5" />
                   </div>
                   <div>
                     <p className="text-sm font-bold">Community Mentor</p>
                     <p className="text-xs text-muted-foreground mt-1">Helped 20+ junior developers debug and ship their first projects.</p>
                     <p className="text-[10px] text-primary/80 font-mono mt-2 flex items-center gap-1">
                       <Shield className="w-3 h-3" /> VERIFIED ACHIEVEMENT
                     </p>
                   </div>
                 </div>
               </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
};

const PublicProfile = () => {
  const { username } = useParams<{ username: string }>();
  
  if (!username) {
    return <div className="p-8 text-center">Invalid Profile URL</div>;
  }

  // The route is exactly /@username. We parse the githubUsername assuming username literally is `@something`
  if (!username.startsWith('@')) {
    // If it doesn't start with @, it might be a different top-level route mistakenly matched
    // Or just an invalid profile page. We can render a 404 block or redirect.
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
        <h2>Invalid Profile Route</h2>
        <p>User profiles must start with an @ symbol.</p>
      </div>
    );
  }

  const githubUsername = username.slice(1);
  return <PublicProfileImpl githubUsername={githubUsername} />;
};

export default PublicProfile;
