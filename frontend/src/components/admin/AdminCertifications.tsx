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
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            {user?.role === 'MENTOR' ? 'Student Credentials' : 'Manage Credentials'}
          </h2>
          <p className="text-muted-foreground mt-1">
            View and manage all student records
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
                          <TableCell>{cert.name}</TableCell>
                          <TableCell>{cert.issuer}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">{cert.domain}</Badge>
                          </TableCell>
                          <TableCell>
                            {cert.date ? new Date(cert.date).toLocaleDateString() : "—"}
                          </TableCell>
                          <TableCell className="text-right flex items-center justify-end gap-2">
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
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-slate-900 text-slate-100 border-slate-800">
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
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="issuer">Issuer</Label>
                  <Input 
                    id="issuer" 
                    value={editingItem.issuer || ''} 
                    onChange={(e) => setEditingItem({...editingItem, issuer: e.target.value})}
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input 
                    id="date" 
                    type="date"
                    value={editingItem.date ? new Date(editingItem.date).toISOString().split('T')[0] : ''} 
                    onChange={(e) => setEditingItem({...editingItem, date: e.target.value})}
                    className="bg-slate-950 border-slate-800"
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
                    className={`bg-slate-950 border-slate-800 ${urlError ? "border-destructive ring-1 ring-destructive" : ""}`}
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
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org">Organization</Label>
                  <Input 
                    id="org" 
                    value={editingItem?.organizationName || ''} 
                    onChange={(e) => setEditingItem({...editingItem, organizationName: e.target.value})}
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tags">Tags (comma separated)</Label>
                  <Input 
                    id="tags" 
                    value={Array.isArray(editingItem?.tags) ? editingItem.tags.join(', ') : editingItem?.tags || ''} 
                    onChange={(e) => setEditingItem({...editingItem, tags: e.target.value})}
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
              </>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)} className="border-slate-800 hover:bg-slate-800">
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
