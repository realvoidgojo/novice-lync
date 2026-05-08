


import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Mail, Github, Linkedin, Globe, Award, Shield, FolderKanban, GraduationCap, MapPin, ExternalLink, Calendar } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

interface StudentDetailModalProps {
  studentId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const StudentDetailModal = ({ studentId, isOpen, onClose }: StudentDetailModalProps) => {
  const { data: student, isLoading } = useQuery({
    queryKey: ['admin', 'student-details', studentId],
    queryFn: () => api.get(`/admin/students/${studentId}`),
    enabled: !!studentId && isOpen,
  });

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-hidden flex flex-col p-0 bg-card border-border">
        <DialogHeader className="p-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-bold">Student Profile</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Detailed information about the student
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 w-full min-h-0">
          <div className="p-6 pt-0">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                <p className="text-muted-foreground">Loading student data...</p>
              </div>
            ) : student ? (
              <div className="space-y-8">
                {/* Profile Header */}
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  <Avatar className="h-20 w-20 lg:h-24 lg:w-24 border-2 border-border mx-auto md:mx-0">
                    <AvatarImage src={student.avatar || undefined} alt={student.fullName} />
                    <AvatarFallback className="text-2xl">
                      {student.fullName ? student.fullName.split(' ').map((n: any) => n[0]).join('').substring(0, 2).toUpperCase() : 'ST'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-2 flex-1 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <h2 className="text-xl lg:text-2xl font-bold">{student.fullName}</h2>
                      {student.isVerified && (
                        <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">Verified</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center md:justify-start gap-3 lg:gap-4 text-xs lg:text-sm text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-4 w-4" />
                        {student.email}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <GraduationCap className="h-4 w-4" />
                        {student.department} {student.year && `• ${student.year} Year`}
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        ID: {student.id}
                      </div>
                    </div>
                    <div className="flex justify-center md:justify-start gap-3 pt-2">
                      {student.githubUsername && (
                        <a href={`https://github.com/${student.githubUsername}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                          <Github className="h-5 w-5" />
                        </a>
                      )}
                      {student.linkedinUrl && (
                        <a href={student.linkedinUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                          <Linkedin className="h-5 w-5" />
                        </a>
                      )}
                      {student.portfolioUrl && (
                        <a href={student.portfolioUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                          <Globe className="h-5 w-5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats Horizontal Scroll on Mobile */}
                <div className="flex overflow-x-auto gap-4 pb-4 -mx-2 px-2 no-scrollbar sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0">
                  <div className="min-w-[120px] flex-1 p-3 rounded-xl bg-muted/50 border border-border text-center shrink-0">
                    <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider mb-1">Achievements</div>
                    <div className="text-lg sm:text-xl font-bold text-amber-500">{student._count.achievements}</div>
                  </div>
                  <div className="min-w-[120px] flex-1 p-3 rounded-xl bg-muted/50 border border-border text-center shrink-0">
                    <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider mb-1">Certifications</div>
                    <div className="text-lg sm:text-xl font-bold text-blue-500">{student._count.certifications}</div>
                  </div>
                  <div className="min-w-[120px] flex-1 p-3 rounded-xl bg-muted/50 border border-border text-center shrink-0">
                    <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider mb-1">Teams</div>
                    <div className="text-lg sm:text-xl font-bold text-emerald-500">{student._count.teams}</div>
                  </div>
                </div>

                {/* Bio & Skills */}
                <div className="space-y-4">
                  {student.bio && (
                    <div>
                      <h3 className="text-sm font-semibold mb-2">Bio</h3>
                      <p className="text-sm text-muted-foreground italic">"{student.bio}"</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-semibold mb-2">Primary Skill</h3>
                      <Badge variant="outline" className="bg-primary/5">{student.primarySkill || "Not set"}</Badge>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold mb-2">Secondary Skills</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {student.secondarySkills?.length > 0 ? (
                          student.secondarySkills.map((skill: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-[10px]">{skill}</Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground italic">None listed</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Achievements Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    <h3 className="font-bold">Achievements</h3>
                  </div>
                  <div className="grid gap-3">
                    {student.achievements?.length > 0 ? (
                      student.achievements.map((achievement: any) => (
                        <div key={achievement.id} className="p-3 rounded-lg border border-border bg-muted/30 flex justify-between items-center group">
                          <div>
                            <div className="font-medium text-sm">{achievement.eventName}</div>
                            <div className="text-xs text-muted-foreground">{achievement.organizationName}</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground italic pl-7">No achievements recorded.</p>
                    )}
                  </div>
                </div>

                {/* Certifications Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-blue-500" />
                    <h3 className="font-bold">Certifications</h3>
                  </div>
                  <div className="grid gap-3">
                    {student.certifications?.length > 0 ? (
                      student.certifications.map((cert: any) => (
                        <div key={cert.id} className="p-3 rounded-lg border border-border bg-muted/30 flex justify-between items-center group">
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-sm truncate">{cert.name}</div>
                            <div className="text-xs text-muted-foreground flex items-center gap-2">
                              <span>{cert.issuer}</span>
                              <span>•</span>
                              <span>{new Date(cert.date).toLocaleDateString()}</span>
                            </div>
                          </div>
                          {cert.verificationUrl && (
                            <a href={cert.verificationUrl} target="_blank" rel="noreferrer" className="text-primary hover:text-primary/80 ml-4">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground italic pl-7">No certifications listed.</p>
                    )}
                  </div>
                </div>

                {/* Projects Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <FolderKanban className="h-5 w-5 text-emerald-500" />
                    <h3 className="font-bold">Projects</h3>
                  </div>
                  <div className="grid gap-3">
                    {student.teams?.length > 0 ? (
                      student.teams.map((t: any) => (
                        t.team.projects && (
                          <div key={t.team.projects.id} className="p-3 rounded-lg border border-border bg-muted/30">
                            <div className="flex justify-between items-start mb-2">
                              <div className="font-medium text-sm">{t.team.projects.title}</div>
                              <Badge variant="outline" className="text-[10px]">
                                {t.team.projects.status}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                              {t.team.projects.description}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                              <span className="px-1.5 py-0.5 rounded bg-muted">{t.team.projects.category}</span>
                              <span>•</span>
                              <span>{t.team.projects.progress}% complete</span>
                            </div>
                          </div>
                        )
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground italic pl-7">No projects found.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                Failed to load student data.
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default StudentDetailModal;
