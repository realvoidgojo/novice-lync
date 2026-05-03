import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Award, Trophy, Trash2, CheckCircle, XCircle, Clock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'APPROVED':
      return { icon: <CheckCircle className="w-3 h-3" />, label: 'Approved', className: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
    case 'REJECTED':
      return { icon: <XCircle className="w-3 h-3" />, label: 'Rejected', className: 'bg-red-500/10 text-red-500 border-red-500/20' };
    default:
      return { icon: <Clock className="w-3 h-3" />, label: 'Pending', className: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
  }
};

const AdminCertifications = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isMentorOrAdmin = user?.role === 'MENTOR' || user?.role === 'ADMIN' || user?.role === 'INSTITUTION';
  
  const apiEndpoint = user?.role === 'MENTOR' ? '/mentor' : '/admin';

  const { data: certifications = [], isLoading: isLoadingCerts } = useQuery<any[]>({
    queryKey: ['admin', 'certifications'],
    queryFn: () => api.get(`${apiEndpoint}/certifications`),
    staleTime: 0,
    refetchInterval: 30000,
    enabled: isMentorOrAdmin,
  });

  const { data: achievements = [], isLoading: isLoadingAchievements } = useQuery<any[]>({
    queryKey: ['admin', 'achievements'],
    queryFn: () => api.get(`${apiEndpoint}/achievements`),
    staleTime: 0,
    refetchInterval: 30000,
    enabled: isMentorOrAdmin,
  });

  const certMutation = useMutation({
    mutationFn: ({ id, status }: { id: string, status: string }) => 
      api.patch(`/mentor/certifications/${id}/approve`, { status }),
    onSuccess: (_, variables) => {
      toast.success(variables.status === "APPROVED" ? "Certification approved" : variables.status === "REJECTED" ? "Certification rejected" : "Certification updated");
      queryClient.invalidateQueries({ queryKey: ['admin', 'certifications'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to update certification");
    }
  });

  const achMutation = useMutation({
    mutationFn: ({ id, status }: { id: string, status: string }) => 
      api.patch(`/mentor/achievements/${id}/approve`, { status }),
    onSuccess: (_, variables) => {
      toast.success(variables.status === "APPROVED" ? "Achievement approved" : variables.status === "REJECTED" ? "Achievement rejected" : "Achievement updated");
      queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to update achievement");
    }
  });

  const deleteCertMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/certifications/${id}`),
    onSuccess: () => {
      toast.success("Certification deleted");
      queryClient.invalidateQueries({ queryKey: ['admin', 'certifications'] });
    }
  });

  const deleteAchMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/achievements/${id}`),
    onSuccess: () => {
      toast.success("Achievement deleted");
      queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] });
    }
  });

  const handleCertAction = (certId: string, status: "APPROVED" | "REJECTED") => {
    certMutation.mutate({ id: certId, status });
  };

  const handleAchievementAction = (achievementId: string, status: "APPROVED" | "REJECTED") => {
    achMutation.mutate({ id: achievementId, status });
  };

  const handleDeleteCert = (certId: string) => {
    if (!window.confirm("Are you sure?")) return;
    deleteCertMutation.mutate(certId);
  };

  const handleDeleteAchievement = (achId: string) => {
    if (!window.confirm("Are you sure?")) return;
    deleteAchMutation.mutate(achId);
  };

  const pendingCerts = certifications.filter(c => c.status === "PENDING").length;
  const pendingAchievements = achievements.filter(a => a.status === "PENDING").length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            {user?.role === 'MENTOR' ? 'Student Credentials' : 'Manage Credentials'}
          </h2>
          <p className="text-muted-foreground mt-1">
            {user?.role === 'MENTOR' 
              ? 'Review and approve certifications from your assigned students' 
              : 'View and manage all student records'}
          </p>
        </div>
        <div className="flex gap-3">
          {/* Pending indicators removed for zero-validation flow */}
        </div>
      </div>

      <Tabs defaultValue="certifications">
        <TabsList>
          <TabsTrigger value="certifications" className="flex gap-2">
            <Award className="h-4 w-4" />
            Certifications
          </TabsTrigger>
          <TabsTrigger value="achievements" className="flex gap-2">
            <Trophy className="h-4 w-4" />
            Achievements
          </TabsTrigger>
        </TabsList>

        {/* Certifications Tab */}
        <TabsContent value="certifications">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Certifications</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingCerts ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Certification</TableHead>
                      <TableHead>Issuer</TableHead>
                      <TableHead>Domain</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {certifications.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No certifications submitted yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      certifications.map((cert) => (
                        <TableRow key={cert.id}>
                          <TableCell className="font-bold">
                            {cert.user?.fullName || cert.user?.email || "Unknown"}
                          </TableCell>
                          <TableCell>{cert.name}</TableCell>
                          <TableCell>{cert.issuer}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">{cert.domain}</Badge>
                          </TableCell>
                          <TableCell>
                            {cert.date ? new Date(cert.date).toLocaleDateString() : "—"}
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusConfig(cert.status).className}`}>
                              {getStatusConfig(cert.status).icon}
                              {getStatusConfig(cert.status).label}
                            </span>
                          </TableCell>
                          <TableCell className="text-right flex items-center justify-end gap-2">
                            {cert.status === 'PENDING' && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/10"
                                  onClick={() => handleCertAction(cert.id, "APPROVED")}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-red-500 border-red-500/20 hover:bg-red-500/10"
                                  onClick={() => handleCertAction(cert.id, "REJECTED")}
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                              </>
                            )}
                            {cert.verificationUrl && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-primary border-primary/20 hover:bg-primary/5"
                                asChild
                              >
                                <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                                  Show Credential
                                </a>
                              </Button>
                            )}
                            {user?.role === 'ADMIN' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-destructive hover:bg-destructive/10"
                                onClick={() => handleDeleteCert(cert.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="achievements">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAchievements ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Event Name</TableHead>
                      <TableHead>Organization</TableHead>
                      <TableHead>Tags</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {achievements.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No achievements submitted yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      achievements.map((ach) => (
                        <TableRow key={ach.id}>
                          <TableCell className="font-bold">
                            {ach.user?.fullName || ach.user?.email || "Unknown"}
                          </TableCell>
                          <TableCell>{ach.eventName}</TableCell>
                          <TableCell>{ach.organizationName}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {(ach.tags || []).map((tag: string, i: number) => (
                                <Badge key={i} variant="outline" className="text-[10px]">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            {ach.createdAt ? new Date(ach.createdAt).toLocaleDateString() : "—"}
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusConfig(ach.status).className}`}>
                              {getStatusConfig(ach.status).icon}
                              {getStatusConfig(ach.status).label}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            {ach.status === 'PENDING' && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/10 mr-2"
                                  onClick={() => handleAchievementAction(ach.id, "APPROVED")}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-red-500 border-red-500/20 hover:bg-red-500/10"
                                  onClick={() => handleAchievementAction(ach.id, "REJECTED")}
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                              </>
                            )}
                            {user?.role === 'ADMIN' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-destructive hover:bg-destructive/10 ml-2"
                                onClick={() => handleDeleteAchievement(ach.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminCertifications;
