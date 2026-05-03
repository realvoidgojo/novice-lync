import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Award, Trophy, Trash2 } from "lucide-react";

const AdminCertifications = () => {
  const queryClient = useQueryClient();

  const { data: certifications = [], isLoading: isLoadingCerts } = useQuery<any[]>({
    queryKey: ['admin', 'certifications'],
    queryFn: () => api.get("/admin/certifications"),
    staleTime: 0,
    refetchInterval: 30000,
  });

  const { data: achievements = [], isLoading: isLoadingAchievements } = useQuery<any[]>({
    queryKey: ['admin', 'achievements'],
    queryFn: () => api.get("/admin/achievements"),
    staleTime: 0,
    refetchInterval: 30000,
  });

  const certMutation = useMutation({
    mutationFn: ({ id, action }: { id: string, action: string }) => 
      api.patch(`/admin/certifications/${id}/approve`, { status: action }),
    onSuccess: (_, variables) => {
      toast.success(variables.action === "APPROVED" ? "Certification approved" : "Certification rejected");
      queryClient.invalidateQueries({ queryKey: ['admin', 'certifications'] });
    }
  });

  const achMutation = useMutation({
    mutationFn: ({ id, action }: { id: string, action: string }) => 
      api.patch(`/admin/achievements/${id}/approve`, { status: action }),
    onSuccess: (_, variables) => {
      toast.success(variables.action === "APPROVED" ? "Achievement approved" : "Achievement rejected");
      queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] });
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

  const handleCertAction = (certId: string, action: "APPROVED" | "REJECTED") => {
    certMutation.mutate({ id: certId, action });
  };

  const handleAchievementAction = (achievementId: string, action: "APPROVED" | "REJECTED") => {
    achMutation.mutate({ id: achievementId, action });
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
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Manage Credentials</h2>
          <p className="text-muted-foreground mt-1">
            View and manage student records. All submissions are auto-approved to build student profiles instantly.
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
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {certifications.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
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
                          <TableCell className="text-right flex items-center justify-end gap-2">
                            {cert.verificationUrl && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-primary border-primary/20 hover:bg-primary/5"
                                asChild
                              >
                                <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                                  Show Credential
                                </a>
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteCert(cert.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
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
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {achievements.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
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
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteAchievement(ach.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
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
