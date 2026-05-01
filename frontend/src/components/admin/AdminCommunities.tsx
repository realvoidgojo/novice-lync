import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Users, Eye } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { api } from "@/lib/api";
const AdminCommunities = () => {
  const [communities, setCommunities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create Community State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createType, setCreateType] = useState<'LOCAL' | 'GLOBAL'>('LOCAL');
  const [formData, setFormData] = useState({ name: '', description: '', domain: '' });
  const [isCreating, setIsCreating] = useState(false);

  // View Members State
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  const [communityMembers, setCommunityMembers] = useState<any[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [selectedCommunityName, setSelectedCommunityName] = useState('');

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    try {
      const response = await api.get("/admin/communities");
      setCommunities(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Error fetching communities", error);
      toast.error("Failed to load communities");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (communityId: string, newStatus: string) => {
    try {
      await api.patch(`/admin/communities/${communityId}/approve`, { status: newStatus });
      toast.success(`Community ${newStatus.toLowerCase()} successfully`);
      fetchCommunities();
    } catch (error) {
      toast.error("Failed to update community status");
    }
  };

  const openCreateModal = (type: 'LOCAL' | 'GLOBAL') => {
    setCreateType(type);
    setFormData({ name: '', description: '', domain: '' });
    setIsCreateModalOpen(true);
  };

  const handleCreateCommunity = async () => {
    if (!formData.name || !formData.description || !formData.domain) {
      toast.error("Please fill all required fields");
      return;
    }
    
    setIsCreating(true);
    try {
      await api.post("/admin/communities", { ...formData, type: createType });
      toast.success(`${createType} Community created successfully!`);
      setIsCreateModalOpen(false);
      fetchCommunities();
    } catch (error) {
      console.error("Failed to create community", error);
      toast.error("Failed to create community");
    } finally {
      setIsCreating(false);
    }
  };

  const handleViewMembers = async (communityId: string, communityName: string) => {
    setSelectedCommunityName(communityName);
    setIsMembersModalOpen(true);
    setIsLoadingMembers(true);
    try {
      const response = await api.get(`/admin/communities/${communityId}/members`);
      setCommunityMembers(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Error fetching community members", error);
      toast.error("Failed to load community members");
      setCommunityMembers([]);
    } finally {
      setIsLoadingMembers(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Community Moderation</h2>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => openCreateModal('LOCAL')}>
            Create Local Community
          </Button>
          <Button onClick={() => openCreateModal('GLOBAL')}>
            Create Global Community
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Submitted Communities</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Community Name</TableHead>
                  <TableHead>Domain</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {communities.map((community) => (
                  <TableRow key={community.id}>
                    <TableCell className="font-medium">{community.name}</TableCell>
                    <TableCell>{community.domain}</TableCell>
                    <TableCell>{community.type}</TableCell>
                    <TableCell>
                      <Badge variant={community.status === "APPROVED" ? "default" : community.status === "REJECTED" ? "destructive" : "secondary"}>
                        {community.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewMembers(community.id, community.name)}
                        title="View Members"
                      >
                        <Users className="h-4 w-4" />
                      </Button>
                      {community.status === "PENDING" && (
                        <>
                          <Button 
                            variant="default" 
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => handleStatusChange(community.id, "APPROVED")}
                          >
                            Approve
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => handleStatusChange(community.id, "REJECTED")}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {community.status === "APPROVED" && (
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => handleStatusChange(community.id, "REJECTED")}
                          >
                            Revoke
                          </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {communities.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                      No communities found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Community Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create {createType === 'LOCAL' ? 'Local' : 'Global'} Community</DialogTitle>
            <DialogDescription>
              Create a new community that will be immediately visible to students.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Community Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Frontend Developers"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="domain">Domain / Topic *</Label>
              <Input
                id="domain"
                value={formData.domain}
                onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                placeholder="e.g. Web Development"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="What is this community about?"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateCommunity} disabled={isCreating}>
              {isCreating ? "Creating..." : "Create Community"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Members Modal */}
      <Dialog open={isMembersModalOpen} onOpenChange={setIsMembersModalOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Members of {selectedCommunityName}</DialogTitle>
            <DialogDescription>
              Students who have joined this community.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto py-4">
            {isLoadingMembers ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : communityMembers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No members have joined this community yet.
              </div>
            ) : (
              <div className="space-y-4">
                {communityMembers.map((member) => (
                  <div key={member.id} className="flex items-center gap-3 p-2 rounded-lg border bg-card">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={member.user?.avatar || undefined} />
                      <AvatarFallback>
                        {member.user?.fullName ? member.user.fullName.substring(0, 2).toUpperCase() : 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{member.user?.fullName || 'Unknown User'}</p>
                      <p className="text-sm text-muted-foreground truncate">{member.user?.email}</p>
                    </div>
                    {member.user?.department && (
                      <Badge variant="secondary" className="whitespace-nowrap">
                        {member.user.department}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button onClick={() => setIsMembersModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCommunities;
