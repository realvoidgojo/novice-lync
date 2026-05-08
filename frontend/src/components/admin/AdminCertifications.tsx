import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Award, Trophy, Trash2, CheckCircle, XCircle, Clock, Pencil } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import StudentDetailModal from "./StudentDetailModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

  const updateCertMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => 
      api.patch(`/admin/certifications/${id}`, data),
    onSuccess: () => {
      toast.success("Certification updated");
      queryClient.invalidateQueries({ queryKey: ['admin', 'certifications'] });
      setIsEditDialogOpen(false);
    },
    onError: (error: any) => {
      const message = error.message || "Failed to update certification";
      toast.error(message);
      if (message.toLowerCase().includes("url") || message.toLowerCase().includes("google safe browsing") || message.toLowerCase().includes("malicious")) {
        setUrlError(message);
      }
    }
  });

  const updateAchMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => 
      api.patch(`/admin/achievements/${id}`, data),
    onSuccess: () => {
      toast.success("Achievement updated");
      queryClient.invalidateQueries({ queryKey: ['admin', 'achievements'] });
      setIsEditDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update achievement");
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

  const [editingItem, setEditingItem] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);

  const handleEdit = (item: any, type: 'certification' | 'achievement') => {
    setEditingItem({ ...item, type });
    setUrlError(null);
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (editingItem.type === 'certification') {
      updateCertMutation.mutate({ 
        id: editingItem.id, 
        data: {
          name: editingItem.name,
          issuer: editingItem.issuer,
          date: editingItem.date,
          credentialId: editingItem.credentialId,
          domain: editingItem.domain,
          verificationUrl: editingItem.verificationUrl
        } 
      });
    } else {
      updateAchMutation.mutate({ 
        id: editingItem.id, 
        data: {
          eventName: editingItem.eventName,
          organizationName: editingItem.organizationName,
          tags: Array.isArray(editingItem.tags) ? editingItem.tags : editingItem.tags.split(',').map((t: string) => t.trim())
        } 
      });
    }
  };

  const handleDeleteCert = (certId: string) => {
    if (!window.confirm("Are you sure?")) return;
    deleteCertMutation.mutate(certId);
  };

  const handleDeleteAchievement = (achId: string) => {
    if (!window.confirm("Are you sure?")) return;
    deleteAchMutation.mutate(achId);
  };

  const handleViewStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setIsStudentModalOpen(true);
  };

  const pendingCerts = certifications.filter(c => c.status === "PENDING").length;
  const pendingAchievements = achievements.filter(a => a.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <Award size={24} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {user?.role === 'MENTOR' ? 'Student Credentials' : 'Manage Credentials'}
            </h1>
          </div>
          <p className="text-muted-foreground text-sm font-medium ml-1">
            Verify institutional certifications, track student achievements, and maintain academic records
          </p>
        </div>
      </div>

      <Tabs defaultValue="certifications" className="w-full">
        <TabsList className="bg-muted/50 p-1 h-12 rounded-xl mb-6">
          <TabsTrigger value="certifications" className="flex gap-2 font-bold px-6 rounded-lg transition-all data-[state=active]:bg-card data-[state=active]:shadow-sm">
            <Award className="h-4 w-4" />
            Certifications
          </TabsTrigger>
          <TabsTrigger value="achievements" className="flex gap-2 font-bold px-6 rounded-lg transition-all data-[state=active]:bg-card data-[state=active]:shadow-sm">
            <Trophy className="h-4 w-4" />
            Achievements
          </TabsTrigger>
        </TabsList>

        {/* Certifications Tab */}
        <TabsContent value="certifications">
          <Card className="bg-card/30 border-border shadow-sm overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border py-4 px-6">
              <CardTitle className="text-sm font-bold text-muted-foreground">
                Submitted Certifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingCerts ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <div className="w-full overflow-x-auto no-scrollbar">
                  <Table className="min-w-[800px]">
                    <TableHeader className="bg-muted/50">
                      <TableRow className="hover:bg-transparent border-border">
                        <TableHead className="text-xs font-bold py-4 text-foreground pl-6">Student</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Certification</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Issuer</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Domain</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Date</TableHead>
                        <TableHead className="text-right text-xs font-bold text-foreground pr-6">Actions</TableHead>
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
                            <TableCell 
                              className="font-bold cursor-pointer hover:text-primary transition-colors"
                              onClick={() => handleViewStudent(cert.userId)}
                            >
                              {cert.user?.fullName || cert.user?.email || "Unknown"}
                            </TableCell>
                            <TableCell className="max-w-[300px] break-words">{cert.name}</TableCell>
                            <TableCell>{cert.issuer}</TableCell>
                            <TableCell>
                              <Badge variant="secondary">{cert.domain}</Badge>
                            </TableCell>
                            <TableCell>
                              {cert.date ? new Date(cert.date).toLocaleDateString() : "—"}
                            </TableCell>
                            <TableCell className="text-right flex items-center justify-end gap-2 pr-6">
                              {(user?.role === 'ADMIN' || user?.role === 'INSTITUTION' || user?.role === 'STAFF') && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-primary hover:bg-primary/10"
                                  onClick={() => handleEdit(cert, 'certification')}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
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
                              {(user?.role === 'ADMIN' || user?.role === 'INSTITUTION' || user?.role === 'STAFF') && (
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
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="achievements">
          <Card className="bg-card/30 border-border shadow-sm overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border py-4 px-6">
              <CardTitle className="text-sm font-bold text-muted-foreground">Submitted Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAchievements ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <div className="w-full overflow-x-auto no-scrollbar">
                  <Table className="min-w-[800px]">
                    <TableHeader className="bg-muted/50">
                      <TableRow className="hover:bg-transparent border-border">
                        <TableHead className="text-xs font-bold py-4 text-foreground pl-6">Student</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Event Name</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Organization</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Tags</TableHead>
                        <TableHead className="text-xs font-bold text-foreground">Date</TableHead>
                        <TableHead className="text-right text-xs font-bold text-foreground pr-6">Actions</TableHead>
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
                            <TableCell 
                              className="font-bold cursor-pointer hover:text-primary transition-colors"
                              onClick={() => handleViewStudent(ach.userId)}
                            >
                              {ach.user?.fullName || ach.user?.email || "Unknown"}
                            </TableCell>
                            <TableCell className="max-w-[300px] break-words">{ach.eventName}</TableCell>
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
                            <TableCell className="text-right pr-6">
                              {(user?.role === 'ADMIN' || user?.role === 'INSTITUTION' || user?.role === 'STAFF') && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-primary hover:bg-primary/10"
                                  onClick={() => handleEdit(ach, 'achievement')}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              )}
                              {/* Auto-approval system: Approval/Rejection buttons removed */}
                              {(user?.role === 'ADMIN' || user?.role === 'INSTITUTION' || user?.role === 'STAFF') && (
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
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card text-foreground border-border">
          <DialogHeader>
            <DialogTitle>Edit {editingItem?.type === 'certification' ? 'Certification' : 'Achievement'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 py-4">
            {editingItem?.type === 'certification' ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="certName">Name</Label>
                  <Input 
                    id="certName" 
                    value={editingItem.name || ''} 
                    onChange={(e) => setEditingItem({...editingItem, name: e.target.value})}
                    className="bg-muted border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="issuer">Issuer</Label>
                  <Input 
                    id="issuer" 
                    value={editingItem.issuer || ''} 
                    onChange={(e) => setEditingItem({...editingItem, issuer: e.target.value})}
                    className="bg-muted border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input 
                    id="date" 
                    type="date"
                    value={editingItem.date ? new Date(editingItem.date).toISOString().split('T')[0] : ''} 
                    onChange={(e) => setEditingItem({...editingItem, date: e.target.value})}
                    className="bg-muted border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="url" className={urlError ? "text-destructive" : ""}>Verification URL</Label>
                    <Input 
                      id="url" 
                      value={editingItem.verificationUrl || ''} 
                      onChange={(e) => {
                        setEditingItem({...editingItem, verificationUrl: e.target.value});
                        setUrlError(null);
                      }}
                      className={`bg-muted border-border ${urlError ? "border-destructive ring-1 ring-destructive" : ""}`}
                      placeholder="https://..."
                    />
                  {urlError && <p className="text-[11px] text-destructive mt-1">{urlError}</p>}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="eventName">Event Name</Label>
                  <Input 
                    id="eventName" 
                    value={editingItem?.eventName || ''} 
                    onChange={(e) => setEditingItem({...editingItem, eventName: e.target.value})}
                    className="bg-muted border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org">Organization</Label>
                  <Input 
                    id="org" 
                    value={editingItem?.organizationName || ''} 
                    onChange={(e) => setEditingItem({...editingItem, organizationName: e.target.value})}
                    className="bg-muted border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tags">Tags (comma separated)</Label>
                  <Input 
                    id="tags" 
                    value={Array.isArray(editingItem?.tags) ? editingItem.tags.join(', ') : editingItem?.tags || ''} 
                    onChange={(e) => setEditingItem({...editingItem, tags: e.target.value})}
                    className="bg-muted border-border"
                  />
                </div>
              </>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)} className="border-border hover:bg-muted">
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-primary hover:bg-primary/90 min-w-[100px]"
                disabled={updateCertMutation.isPending || updateAchMutation.isPending}
              >
                {updateCertMutation.isPending || updateAchMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <StudentDetailModal 
        studentId={selectedStudentId} 
        isOpen={isStudentModalOpen} 
        onClose={() => setIsStudentModalOpen(false)} 
      />
    </div>
  );
};

export default AdminCertifications;
