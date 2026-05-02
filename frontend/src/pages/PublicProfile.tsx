import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import {
  Github, Linkedin, Globe, Building2,
  GraduationCap, Calendar, Users, FolderKanban, Shield,
  TerminalSquare, Award, Trophy, ChevronLeft, ExternalLink, ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import GithubHeatmap from '@/components/shared/GithubHeatmap';

const ProfileSkeleton = () => (
  <div className="container mx-auto p-6 max-w-7xl">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT SIDEBAR SKELETON */}
      <div className="lg:col-span-4 space-y-6">
        <Card className="overflow-hidden border-slate-800 bg-slate-900">
          <Skeleton className="h-32 w-full bg-slate-800/50" />
          <CardContent className="p-6 relative -mt-12">
            <Skeleton className="h-24 w-24 rounded-full border-4 border-slate-900 bg-slate-800 mb-4" />
            <Skeleton className="h-8 w-48 bg-slate-800 mb-2" />
            <Skeleton className="h-4 w-32 bg-slate-800 mb-6" />
            <div className="flex gap-4 mb-6">
              <Skeleton className="h-6 w-20 bg-slate-800" />
              <Skeleton className="h-6 w-20 bg-slate-800" />
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 bg-slate-800" />
                <Skeleton className="h-12 w-full bg-slate-800" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 bg-slate-800" />
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-6 w-16 rounded-full bg-slate-800" />)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* RIGHT CONTENT SKELETON */}
      <div className="lg:col-span-8 space-y-6">
        <Skeleton className="h-[200px] w-full rounded-xl bg-slate-800/50" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-[400px] w-full rounded-xl bg-slate-800/50" />
          <Skeleton className="h-[400px] w-full rounded-xl bg-slate-800/50" />
        </div>
      </div>
    </div>
  </div>
);

const PublicProfileImpl = ({ githubUsername }: { githubUsername: string }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['publicProfile', githubUsername],
    queryFn: async () => await api.get(`/users/profile/${githubUsername}`),
    retry: false
  });

  if (isLoading) return <ProfileSkeleton />;

  if (isError || !profile) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-slate-50">
        <div className="bg-slate-900 p-6 rounded-full mb-6 border border-slate-800">
          <TerminalSquare className="w-16 h-16 text-slate-400 opacity-50" />
        </div>
        <h1 className="text-3xl font-bold mb-2 tracking-tight">404 - Profile Not Found</h1>
        <p className="text-slate-400 max-w-md mx-auto mb-8">
          We couldn't find a user registered with the GitHub username <span className="font-mono bg-slate-900 px-1 py-0.5 rounded text-slate-50">@{githubUsername}</span>.
        </p>
        <Button onClick={() => navigate('/dashboard/connect')} variant="default" className="gap-2 bg-primary hover:bg-primary/90">
          <ArrowLeft className="w-4 h-4" /> Go back to Connect
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 pb-12 text-slate-50">
      {/* Top Navigation Bar */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md py-4 px-4 md:px-8 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="flex gap-2 text-slate-400 hover:text-slate-50 hover:bg-slate-800 -ml-2">
            <ChevronLeft className="w-5 h-5" /> Back
          </Button>
          <span className="font-mono font-semibold text-sm text-slate-400">
            novice lync / <span className="text-primary">@{profile.githubUsername}</span>
          </span>
        </div>
      </div>

      <div className="container mx-auto p-6 max-w-7xl mt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT SIDEBAR */}
          <div className="lg:col-span-4 space-y-6">
            <div className="sticky top-24">
              <Card className="overflow-hidden border-slate-800 bg-slate-900 shadow-xl">
                {/* Cover Image Block */}
                <div className="h-32 bg-gradient-to-br from-primary/30 via-secondary/20 to-slate-900 border-b border-slate-800" />

                <CardContent className="p-6 relative -mt-12">
                  {/* Avatar */}
                  <Avatar className="h-24 w-24 border-4 border-slate-900 shadow-2xl bg-slate-800 mb-4 transition-transform hover:scale-105 duration-300">
                    <AvatarImage src={profile.avatar || `https://github.com/${profile.githubUsername}.png`} />
                    <AvatarFallback className="bg-slate-800 text-slate-400 font-bold">{profile.fullName?.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>

                  {/* Identity */}
                  <div className="space-y-1 mb-4">
                    <h1 className="text-2xl font-bold text-slate-50 tracking-tight leading-none">{profile.fullName}</h1>
                    <p className="text-slate-400 font-mono text-sm flex items-center gap-1.5 mt-2">
                      <Github className="w-4 h-4" /> @{profile.githubUsername}
                    </p>
                  </div>

                  {/* Bio */}
                  {profile.bio && (
                    <p className="text-sm text-slate-300 leading-relaxed mb-6 italic border-l-2 border-primary/40 pl-3 py-1 bg-primary/5 rounded-r-lg">
                      "{profile.bio}"
                    </p>
                  )}

                  {/* Unified Stats Row */}
                  <div className="flex flex-wrap items-center gap-3 py-4 border-y border-slate-800/50 mb-6">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-950/50 rounded-lg border border-slate-800/50">
                      <Users className="w-4 h-4 text-primary" />
                      <span className="text-xs font-bold text-slate-200">
                        {(profile._count?.sentRequests || 0) + (profile._count?.receivedRequests || 0)}
                        <span className="text-slate-500 font-medium ml-1">Connections</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-950/50 rounded-lg border border-slate-800/50">
                      <FolderKanban className="w-4 h-4 text-secondary" />
                      <span className="text-xs font-bold text-slate-200">
                        {profile._count?.teams || 0}
                        <span className="text-slate-500 font-medium ml-1">Teams</span>
                      </span>
                    </div>
                  </div>

                  {/* Education & Skills */}
                  <div className="space-y-6 mb-8">
                    {profile.department && (
                      <div className="space-y-3">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                          <GraduationCap className="w-3.5 h-3.5 text-primary" /> Education
                        </h3>
                        <div className="pl-0.5">
                          <p className="text-sm font-bold text-slate-200">{profile.department}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{profile.year} Year</p>
                          {profile.primaryRole && (
                            <div className="flex items-center gap-2 text-xs text-slate-400 mt-2 bg-slate-950/30 w-fit px-2 py-1 rounded border border-slate-800/50">
                              <Building2 className="w-3 h-3 text-secondary" />
                              <span>{profile.primaryRole}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Top Skills</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.primarySkill && (
                          <Badge className="bg-primary/20 text-primary border-primary/30 hover:bg-primary/30 text-[10px] px-2 py-0.5 transition-colors">
                            {profile.primarySkill}
                          </Badge>
                        )}
                        {profile.secondarySkills?.map((skill: string, index: number) => (
                          <Badge key={index} variant="secondary" className="bg-slate-800/50 text-slate-400 border-slate-800 hover:bg-slate-800 text-[10px] px-2 py-0.5 transition-colors">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Social/Links */}
                  <div className="flex gap-3 pt-6 border-t border-slate-800/50">
                    <Button variant="outline" size="icon" className="w-9 h-9 border-slate-800 bg-slate-950/50 hover:bg-slate-800 text-slate-400 hover:text-slate-50" asChild title="GitHub Profile">
                      <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noreferrer">
                        <Github className="w-4 h-4" />
                      </a>
                    </Button>
                    {profile.linkedinUrl && (
                      <Button variant="outline" size="icon" className="w-9 h-9 border-slate-800 bg-slate-950/50 hover:bg-slate-800 text-slate-400 hover:text-blue-400" asChild title="LinkedIn Profile">
                        <a href={profile.linkedinUrl} target="_blank" rel="noreferrer">
                          <Linkedin className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                    {profile.portfolioUrl && (
                      <Button variant="outline" size="icon" className="w-9 h-9 border-slate-800 bg-slate-950/50 hover:bg-slate-800 text-slate-400 hover:text-primary" asChild title="Portfolio Website">
                        <a href={profile.portfolioUrl} target="_blank" rel="noreferrer">
                          <Globe className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* RIGHT CONTENT */}
          <div className="lg:col-span-8 space-y-6">
            {/* GitHub Contributions Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl transition-all hover:border-slate-700">
              <GithubHeatmap username={profile.githubUsername} className="border-none bg-transparent shadow-none" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Achievements Card */}
              <Card className="flex flex-col border-slate-800 bg-slate-900 shadow-xl overflow-hidden group">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-800/50 py-4 px-5 bg-slate-900/50">
                  <CardTitle className="text-[11px] font-black flex items-center gap-2 uppercase tracking-[0.2em] text-slate-500">
                    <Award className="w-4 h-4 text-amber-500" /> Achievements
                  </CardTitle>
                  <Badge variant="outline" className="bg-slate-950 border-slate-800 text-slate-500 text-[10px] px-2 font-mono">
                    {profile.achievements?.filter((a: any) => a.status !== 'REJECTED').length || 0}
                  </Badge>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-0 max-h-[400px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                  <div className="divide-y divide-slate-800/30">
                    {profile.achievements && profile.achievements.filter((a: any) => a.status !== 'REJECTED').length > 0 ? (
                      profile.achievements
                        .filter((a: any) => a.status !== 'REJECTED')
                        .map((achievement: any) => (
                          <div key={achievement.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/40 transition-colors group/item">
                            <div className="bg-amber-500/10 p-2.5 rounded-xl text-amber-500 shrink-0 border border-amber-500/20 group-hover/item:scale-110 transition-transform">
                              <Trophy className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="text-sm font-bold text-slate-100 truncate group-hover/item:text-primary transition-colors">{achievement.eventName}</h4>
                              <p className="text-[11px] text-slate-500 mt-0.5 truncate">{achievement.organizationName}</p>
                              <div className="flex flex-wrap gap-1 mt-2.5">
                                {achievement.tags?.slice(0, 3).map((tag: string, i: number) => (
                                  <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 border border-slate-700/50">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="h-[200px] flex flex-col items-center justify-center p-8 text-center opacity-40">
                        <Award className="w-10 h-10 text-slate-700 mb-3" />
                        <p className="text-xs text-slate-500 italic">No achievements recorded.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Certifications Card */}
              <Card className="flex flex-col border-slate-800 bg-slate-900 shadow-xl overflow-hidden group">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-800/50 py-4 px-5 bg-slate-900/50">
                  <CardTitle className="text-[11px] font-black flex items-center gap-2 uppercase tracking-[0.2em] text-slate-500">
                    <Shield className="w-4 h-4 text-blue-500" /> Certifications
                  </CardTitle>
                  <Badge variant="outline" className="bg-slate-950 border-slate-800 text-slate-500 text-[10px] px-2 font-mono">
                    {profile.certifications?.filter((c: any) => c.status !== 'REJECTED').length || 0}
                  </Badge>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-0 max-h-[400px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                  <div className="divide-y divide-slate-800/30">
                    {profile.certifications && profile.certifications.filter((c: any) => c.status !== 'REJECTED').length > 0 ? (
                      profile.certifications
                        .filter((c: any) => c.status !== 'REJECTED')
                        .map((cert: any) => (
                          <div key={cert.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/40 transition-colors group/item">
                            <div className="bg-blue-500/10 p-2.5 rounded-xl text-blue-500 shrink-0 border border-blue-500/20 group-hover/item:scale-110 transition-transform">
                              <Shield className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-col gap-2">
                                <h4 className="text-sm font-bold text-slate-100 group-hover/item:text-primary transition-colors leading-tight">{cert.name}</h4>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{cert.issuer}</p>
                                    {cert.credentialId && (
                                      <p className="text-[9px] text-slate-600 font-mono mt-1 bg-slate-950/30 w-fit px-1.5 py-0.5 rounded border border-slate-800/30">
                                        ID: {cert.credentialId}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-1.5 text-[9px] text-slate-600 mt-2 font-mono">
                                      <Calendar className="w-3 h-3" />
                                      {new Date(cert.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}
                                    </div>
                                  </div>
                                  {cert.verificationUrl && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-[10px] px-3 bg-slate-950/50 border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-blue-400 gap-1.5"
                                      asChild
                                    >
                                      <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                                        <ExternalLink className="w-3 h-3" />
                                        Credential
                                      </a>
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="h-[200px] flex flex-col items-center justify-center p-8 text-center opacity-40">
                        <Shield className="w-10 h-10 text-slate-700 mb-3" />
                        <p className="text-xs text-slate-500 italic">No certifications listed.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

const PublicProfile = () => {
  const { username } = useParams<{ username: string }>();

  if (!username) {
    return <div className="p-8 text-center text-slate-400">Invalid Profile URL</div>;
  }

  if (!username.startsWith('@')) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-8 text-center text-slate-400">
        <h2 className="text-2xl font-bold text-slate-50 mb-2">Invalid Profile Route</h2>
        <p>User profiles must start with an @ symbol.</p>
        <Button onClick={() => window.history.back()} variant="outline" className="mt-6 border-slate-800 text-slate-400 hover:text-slate-50 hover:bg-slate-800">
          Go Back
        </Button>
      </div>
    );
  }

  const githubUsername = username.slice(1);
  return <PublicProfileImpl githubUsername={githubUsername} />;
};

export default PublicProfile;
