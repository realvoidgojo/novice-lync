import React, { useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Github, Linkedin, Twitter, Globe, MapPin, Building2, 
  GraduationCap, Calendar, Users, FolderKanban, Shield, 
  MessageSquare, Edit, ArrowLeft, TerminalSquare, Award, Trophy, ChevronLeft, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import GithubHeatmap from '@/components/shared/GithubHeatmap';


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
              <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="flex gap-2 text-muted-foreground hover:text-foreground -ml-2">
                <ChevronLeft className="w-5 h-5" /> Back
              </Button>
            )}
           <span className="font-mono font-semibold text-sm">
             novice lync/<span className="text-primary">@{profile.githubUsername}</span>
           </span>
         </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 mt-4 space-y-6">
        
        {/* Top Section: Profile Summary & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Profile Info */}
          <Card className="lg:col-span-4 border-border/50 shadow-sm overflow-hidden flex flex-col">
            <div className="h-16 bg-gradient-to-r from-primary/20 to-primary/5 border-b" />
            <CardContent className="p-5 flex flex-col relative -mt-8">
              <div className="flex items-end gap-4 mb-4">
                <Avatar className="h-20 w-20 border-4 border-card shadow-sm bg-muted shrink-0">
                  <AvatarImage src={profile.avatar || `https://github.com/${profile.githubUsername}.png`} />
                  <AvatarFallback>{profile.fullName?.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="pb-1">
                  <h1 className="text-xl font-bold tracking-tight leading-tight">{profile.fullName}</h1>
                  <p className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px]">
                     <Github className="w-3 h-3" /> {profile.githubUsername}
                  </p>
                </div>
              </div>

              {profile.bio && (
                <p className="text-[11px] border-l-2 border-primary/50 pl-3 py-0.5 mb-4 text-foreground/80 italic line-clamp-2">
                  "{profile.bio}"
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t mt-auto">
                 {profile.githubUsername && (
                   <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 bg-muted/50 rounded-md hover:bg-primary/10">
                     <Github className="w-3.5 h-3.5" />
                   </a>
                 )}
                 {profile.linkedinUrl && (
                   <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 bg-muted/50 rounded-md hover:bg-blue-500/10 hover:text-blue-500">
                     <Linkedin className="w-3.5 h-3.5" />
                   </a>
                 )}
                 {profile.portfolioUrl && (
                   <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 bg-muted/50 rounded-md hover:bg-primary/10">
                     <Globe className="w-3.5 h-3.5" />
                   </a>
                 )}
              </div>
            </CardContent>
          </Card>

          {/* Stats & Skills Summary */}
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 space-y-4">
              <Card className="border-border/50 shadow-sm bg-card/50 h-[calc(50%-8px)]">
                <CardContent className="p-4 flex flex-col justify-center h-full">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Connections</span>
                  <div className="text-2xl font-black text-primary flex items-baseline gap-1">
                    {(profile._count?.sentRequests || 0) + (profile._count?.receivedRequests || 0)}
                    <Users className="w-3.5 h-3.5 opacity-50" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border/50 shadow-sm bg-card/50 h-[calc(50%-8px)]">
                <CardContent className="p-4 flex flex-col justify-center h-full">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Teams Joined</span>
                  <div className="text-2xl font-black text-green-500 flex items-baseline gap-1">
                    {profile._count?.teams || 0}
                    <FolderKanban className="w-3.5 h-3.5 opacity-50" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="md:col-span-2 border-border/50 shadow-sm bg-card">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Education & Skills</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-4">
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {profile.department && (
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <GraduationCap className="w-3.5 h-3.5 text-primary" />
                      <span>{profile.department} <span className="opacity-60 text-[10px]">({profile.year})</span></span>
                    </div>
                  )}
                  {profile.primaryRole && (
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Building2 className="w-3.5 h-3.5 text-primary" />
                      <span>{profile.primaryRole}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {profile.primarySkill && (
                    <Badge className="text-[9px] h-5 bg-primary/90">{profile.primarySkill}</Badge>
                  )}
                  {profile.secondarySkills?.map((skill: string, index: number) => (
                    <Badge key={index} variant="secondary" className="text-[9px] h-5 bg-secondary/50 border-none">{skill}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Bottom Section: Achievements & Certifications - Compact Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[450px]">
          {/* Achievements Scroll Area */}
          <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
            <CardHeader className="border-b py-3 px-5 bg-muted/10 flex flex-row items-center justify-between shrink-0">
              <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-tight">
                <Award className="w-4 h-4 text-amber-500" />
                Achievements
              </CardTitle>
              <Badge variant="outline" className="text-[9px] h-4 px-1.5 opacity-70">
                {profile.achievements?.length || 0} Total
              </Badge>
            </CardHeader>
            <CardContent className="p-0 overflow-y-auto scrollbar-thin">
                <div className="divide-y divide-border/50">
                  {profile.achievements && profile.achievements.filter((a: any) => a.status !== 'REJECTED').length > 0 ? (
                    profile.achievements
                      .filter((a: any) => a.status !== 'REJECTED')
                      .map((achievement: any) => (
                    <div key={achievement.id} className="p-3.5 flex items-start gap-3 hover:bg-muted/30 transition-colors">
                      <div className="bg-amber-500/5 p-1.5 rounded-lg text-amber-500 shrink-0 border border-amber-500/10">
                        <Trophy className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-tight truncate">{achievement.eventName}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{achievement.organizationName}</p>
                        {achievement.tags && achievement.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {achievement.tags.map((tag: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-[8px] px-1 py-0 h-3.5 bg-muted/20 border-none">{tag}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                   ))
                 ) : (
                   <div className="p-12 text-center flex flex-col items-center justify-center">
                     <Award className="w-8 h-8 text-muted-foreground/20 mb-2" />
                     <p className="text-xs text-muted-foreground italic">No achievements listed.</p>
                   </div>
                 )}
               </div>
            </CardContent>
          </Card>

          {/* Certifications Scroll Area */}
          <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
            <CardHeader className="border-b py-3 px-5 bg-muted/10 flex flex-row items-center justify-between shrink-0">
              <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-tight">
                <GraduationCap className="w-4 h-4 text-blue-500" />
                Certifications
              </CardTitle>
              <Badge variant="outline" className="text-[9px] h-4 px-1.5 opacity-70">
                {profile.certifications?.length || 0} Total
              </Badge>
            </CardHeader>
            <CardContent className="p-0 overflow-y-auto scrollbar-thin">
                <div className="divide-y divide-border/50">
                  {profile.certifications && profile.certifications.filter((c: any) => c.status !== 'REJECTED').length > 0 ? (
                    profile.certifications
                      .filter((c: any) => c.status !== 'REJECTED')
                      .map((cert: any) => (
                    <div key={cert.id} className="p-3.5 flex items-start gap-3 hover:bg-muted/30 transition-colors">
                      <div className="bg-blue-500/5 p-1.5 rounded-lg text-blue-500 shrink-0 border border-blue-500/10">
                        <Shield className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold leading-tight truncate">{cert.name}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{cert.issuer}</p>
                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="flex items-center gap-1.5 text-[9px] font-mono text-muted-foreground">
                            <Calendar className="w-3 h-3" /> {new Date(cert.date).toLocaleDateString()}
                          </div>
                          {cert.verificationUrl && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-5 text-[8px] gap-1 px-1.5 text-primary hover:text-primary hover:bg-primary/10 font-black uppercase tracking-widest"
                              asChild
                            >
                              <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                                <ExternalLink className="w-2.5 h-2.5" />
                                Credential
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                   ))
                 ) : (
                   <div className="p-12 text-center flex flex-col items-center justify-center">
                     <GraduationCap className="w-8 h-8 text-muted-foreground/20 mb-2" />
                     <p className="text-xs text-muted-foreground italic">No certifications listed.</p>
                   </div>
                 )}
               </div>
            </CardContent>
          </Card>
        </div>

        {/* GitHub Contributions Section */}
        <div className="mt-2">
          <GithubHeatmap username={profile.githubUsername} />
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
