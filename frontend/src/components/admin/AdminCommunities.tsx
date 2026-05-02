import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Users, Eye, CheckCircle2, XCircle, ShieldCheck, Globe, MapPin, ExternalLink, PlusCircle, Trash2, Plus, Pencil } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { getFaviconUrl, getSocialIcon } from "@/utils/communityUtils";

const AdminCommunities = () => {
  const [communities, setCommunities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create/Edit Community State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [editingCommunityId, setEditingCommunityId] = useState<string | null>(null);
  const [createType, setCreateType] = useState<'LOCAL' | 'GLOBAL'>('LOCAL');
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    domain: "",
    websiteUrl: "",
    location: "", // comma separated
    status: 'APPROVED'
  });
  const [socialLinks, setSocialLinks] = useState<string[]>([""]);
  const [isProcessing, setIsProcessing] = useState(false);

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

  const handleStatusUpdate = async (communityId: string, newStatus: string) => {
    try {
      await api.patch(`/admin/communities/${communityId}/approve`, { status: newStatus });
      toast.success(`Community ${newStatus === 'APPROVED' ? 'activated' : 'deactivated'}`);
      fetchCommunities();
    } catch (error) {
      toast.error("Failed to update community status");
    }
  };

  const handleDeleteCommunity = async (communityId: string) => {
    if (!confirm("Are you sure you want to delete this community? This action cannot be undone.")) return;
    
    try {
      await api.delete(`/admin/communities/${communityId}`);
      toast.success("Community deleted successfully");
      fetchCommunities();
    } catch (error) {
      toast.error("Failed to delete community");
    }
  };

  const openCreateModal = (type: 'LOCAL' | 'GLOBAL') => {
    setModalMode('CREATE');
    setCreateType(type);
    setFormData({
      name: "",
      description: "",
      domain: "",
      websiteUrl: "",
      location: "",
      status: 'APPROVED'
    });
    setSocialLinks([""]);
    setIsModalOpen(true);
  };

  const openEditModal = (community: any) => {
    setModalMode('EDIT');
    setEditingCommunityId(community.id);
    setCreateType(community.type);
    
    // Parse social links (handle both array and potential object formats)
    let links: string[] = [];
    if (Array.isArray(community.socialLinks)) {
      links = community.socialLinks;
    } else if (community.socialLinks && typeof community.socialLinks === 'object') {
      links = Object.values(community.socialLinks);
    }
    
    setFormData({
      name: community.name || "",
      description: community.description || "",
      domain: community.domain || "",
      websiteUrl: community.websiteUrl || "",
      location: Array.isArray(community.location) ? community.location.join(', ') : "",
      status: community.status || 'APPROVED'
    });
    setSocialLinks(links.length > 0 ? links : [""]);
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.description || !formData.domain) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    setIsProcessing(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        domain: formData.domain,
        websiteUrl: formData.websiteUrl,
        location: formData.location.split(',').map(tag => tag.trim()).filter(Boolean),
        socialLinks: socialLinks.filter(link => link.trim() !== ""),
        type: createType,
        status: formData.status
      };

      if (modalMode === 'CREATE') {
        await api.post("/admin/communities", payload);
        toast.success(`${createType} Community created successfully!`);
      } else {
        await api.patch(`/admin/communities/${editingCommunityId}`, payload);
        toast.success(`Community updated successfully!`);
      }
      
      setIsModalOpen(false);
      fetchCommunities();
    } catch (error: any) {
      console.error("Failed to process community", error);
      toast.error(error.response?.data?.message || `Failed to ${modalMode.toLowerCase()} community`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSocialLinkChange = (index: number, value: string) => {
    const newLinks = [...socialLinks];
    newLinks[index] = value;
    setSocialLinks(newLinks);
  };

  const addSocialLink = () => {
    setSocialLinks([...socialLinks, ""]);
  };

  const removeSocialLink = (index: number) => {
    if (socialLinks.length === 1) {
      setSocialLinks([""]);
      return;
    }
    const newLinks = socialLinks.filter((_, i) => i !== index);
    setSocialLinks(newLinks);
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
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tight flex items-center gap-3">
            <ShieldCheck className="text-primary h-8 w-8" />
            Community Moderation
          </h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
            Manage discovery hubs and student proposals
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => openCreateModal('LOCAL')}
            className="border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-300 font-bold uppercase text-[10px] tracking-widest h-10 px-6"
          >
            Create Local
          </Button>
          <Button 
            onClick={() => openCreateModal('GLOBAL')}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase text-[10px] tracking-widest h-10 px-6 shadow-lg shadow-primary/20"
          >
            Create Global
          </Button>
        </div>
      </div>

      <Card className="bg-slate-900/50 border-slate-800 overflow-hidden shadow-2xl">
        <CardHeader className="bg-slate-900/80 border-b border-slate-800 py-4 px-6">
          <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
            Pending & Active Communities
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-slate-950/50">
                <TableRow className="hover:bg-transparent border-slate-800">
                  <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 text-slate-500 pl-6">Community Info</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500">Domain</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500">Type</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500">Status</TableHead>
                  <TableHead className="text-right text-[10px] font-black uppercase tracking-widest text-slate-500 pr-6">Management</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {communities.map((community) => (
                  <TableRow key={community.id} className="border-slate-800 hover:bg-slate-800/30 transition-colors group">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-slate-950 border border-slate-800 p-1.5 shrink-0 group-hover:scale-110 transition-transform">
                          <img 
                            src={getFaviconUrl(community.websiteUrl)} 
                            alt="" 
                            className="w-full h-full object-contain opacity-80 group-hover:opacity-100"
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-100 leading-tight">{community.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-1">
                            <ExternalLink size={10} />
                            {community.websiteUrl ? new URL(community.websiteUrl.startsWith('http') ? community.websiteUrl : `https://${community.websiteUrl}`).hostname : 'No Website'}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-slate-950/50 border-slate-800 text-slate-400 font-bold text-[9px] uppercase tracking-widest">
                        {community.domain}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`text-[10px] font-black tracking-widest uppercase ${community.type === 'GLOBAL' ? 'text-blue-400' : 'text-amber-500'}`}>
                        {community.type}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Switch 
                          checked={community.status === 'APPROVED'} 
                          onCheckedChange={(checked) => handleStatusUpdate(community.id, checked ? 'APPROVED' : 'REJECTED')}
                        />
                        <Badge className={`font-black text-[8px] uppercase tracking-widest px-2 py-0.5 ${
                          community.status === "APPROVED" ? "bg-green-500/10 text-green-500 border-green-500/20" : 
                          "bg-red-500/10 text-red-500 border-red-500/20"
                        }`}>
                          {community.status === 'APPROVED' ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6 space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(community)}
                        className="h-8 w-8 p-0 text-slate-500 hover:text-blue-500 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewMembers(community.id, community.name)}
                        className="h-8 w-8 p-0 text-slate-500 hover:text-primary hover:bg-primary/10 border border-transparent hover:border-primary/20"
                      >
                        <Users className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCommunity(community.id)}
                        className="h-8 w-8 p-0 text-slate-600 hover:text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      
                      {community.status === "PENDING" && (
                        <>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="h-8 border-green-500/20 bg-green-500/5 text-green-500 hover:bg-green-500 hover:text-white font-bold text-[10px] uppercase tracking-widest"
                            onClick={() => handleStatusUpdate(community.id, 'APPROVED')}
                          >
                            Approve
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="h-8 border-red-500/20 bg-red-500/5 text-red-500 hover:bg-red-50 hover:text-white font-bold text-[10px] uppercase tracking-widest"
                            onClick={() => handleStatusUpdate(community.id, 'REJECTED')}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      
                      {community.status === "APPROVED" && (
                        <div className="w-8" /> 
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Community Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-slate-950 border-slate-800 text-slate-100 p-0 overflow-hidden">
          <div className="h-2 bg-primary w-full" />
          
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-800/50 bg-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
                {modalMode === 'CREATE' ? <PlusCircle size={24} /> : <Pencil size={24} />}
              </div>
              <div>
                <DialogTitle className="text-xl font-black uppercase tracking-tight">
                  {modalMode === 'CREATE' ? 'Create' : 'Edit'} {createType} Community
                </DialogTitle>
                <DialogDescription className="text-slate-500 text-xs font-bold uppercase tracking-wider mt-0.5">
                  {modalMode === 'CREATE' ? 'Establish a new hub for discovery' : 'Update existing hub details'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="px-6 py-6 space-y-8 bg-slate-950">
            {/* Section 1: Basic Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-4 w-1 bg-primary rounded-full" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Essential Details</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-[10px] uppercase font-black text-slate-400 tracking-widest">
                    Community Name <span className="text-primary">*</span>
                  </Label>
                  <Input 
                    id="name" 
                    name="name" 
                    placeholder="e.g. SRM Tech Club" 
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="bg-slate-900 border-slate-800 focus:border-primary/50 transition-all text-sm h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="domain" className="text-[10px] uppercase font-black text-slate-400 tracking-widest">
                    Domain/Category <span className="text-primary">*</span>
                  </Label>
                  <Input 
                    id="domain" 
                    name="domain" 
                    placeholder="e.g. Web Development" 
                    value={formData.domain}
                    onChange={handleChange}
                    required
                    className="bg-slate-900 border-slate-800 focus:border-primary/50 transition-all text-sm h-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Description <span className="text-primary">*</span></Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  placeholder="Briefly describe the purpose and activities of this community..." 
                  value={formData.description}
                  onChange={handleChange}
                  required
                  className="min-h-[100px] bg-slate-900 border-slate-800 focus:border-primary/50 transition-all text-sm"
                />
              </div>
            </div>

            {/* Section 2: Presence */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-4 w-1 bg-blue-500 rounded-full" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Digital Presence</h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="websiteUrl" className="text-[10px] uppercase font-black text-slate-400 tracking-widest">
                    Official Website
                  </Label>
                  <div className="relative">
                    <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                    <Input 
                      id="websiteUrl" 
                      name="websiteUrl" 
                      placeholder="https://community.org" 
                      value={formData.websiteUrl}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900 border-slate-800 focus:border-primary/50 transition-all text-sm h-11"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="text-[10px] uppercase font-black text-slate-400 tracking-widest">
                    Location Tags
                  </Label>
                  <div className="relative">
                    <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                    <Input 
                      id="location" 
                      name="location" 
                      placeholder="e.g. Chennai, Bangalore" 
                      value={formData.location}
                      onChange={handleChange}
                      className="pl-10 bg-slate-900 border-slate-800 focus:border-primary/50 transition-all text-sm h-11"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex justify-between items-center">
                  <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">
                    Social Links
                  </Label>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm" 
                    onClick={addSocialLink}
                    className="h-7 text-primary hover:text-primary hover:bg-primary/10 text-[9px] font-black uppercase tracking-widest gap-1"
                  >
                    <Plus size={12} /> Add Link
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {socialLinks.map((link, index) => (
                    <div key={index} className="flex gap-2">
                      <div className="relative flex-1 group">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors">
                          {getSocialIcon(link)}
                        </div>
                        <Input 
                          placeholder="Paste link here (LinkedIn, Twitter, Discord, etc.)" 
                          value={link}
                          onChange={(e) => handleSocialLinkChange(index, e.target.value)}
                          className="pl-10 bg-slate-900 border-slate-800 focus:border-primary/50 transition-all text-sm h-11"
                        />
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => removeSocialLink(index)}
                        className="h-11 w-11 shrink-0 text-slate-600 hover:text-red-500 hover:bg-red-500/10 border border-slate-800"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="pt-6 border-t border-slate-800/50 flex flex-col sm:flex-row gap-3">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setIsModalOpen(false)} 
                disabled={isProcessing}
                className="text-slate-500 hover:text-slate-100 font-bold uppercase text-[10px] tracking-widest"
              >
                Discard
              </Button>
              <Button 
                type="submit" 
                disabled={isProcessing} 
                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xl shadow-primary/10 font-black uppercase text-[10px] tracking-[0.2em] h-11 px-8"
              >
                {isProcessing ? "Processing..." : modalMode === 'CREATE' ? "Create Hub" : "Update Hub"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Members Modal */}
      <Dialog open={isMembersModalOpen} onOpenChange={setIsMembersModalOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] bg-slate-950 border-slate-800 text-slate-100 p-0 overflow-hidden flex flex-col">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-800/50 bg-slate-900/50">
            <DialogTitle className="text-lg font-black uppercase tracking-tight">{selectedCommunityName} Members</DialogTitle>
            <DialogDescription className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">
              Active participants in this community
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar">
            {isLoadingMembers ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : communityMembers.length === 0 ? (
              <div className="text-center py-12 text-slate-600 font-bold uppercase text-[10px] tracking-widest">
                No active members found.
              </div>
            ) : (
              <div className="space-y-3">
                {communityMembers.map((member) => (
                  <div key={member.id} className="flex items-center gap-4 p-3 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900 transition-colors">
                    <Avatar className="h-10 w-10 border border-slate-700">
                      <AvatarImage src={member.user?.avatar || undefined} />
                      <AvatarFallback className="bg-slate-800 text-primary font-black">
                        {member.user?.fullName ? member.user.fullName.substring(0, 2).toUpperCase() : 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-100 truncate text-sm">{member.user?.fullName || 'Unknown User'}</p>
                      <p className="text-[10px] text-slate-500 truncate font-mono uppercase">{member.user?.email}</p>
                    </div>
                    {member.user?.department && (
                      <Badge variant="outline" className="border-slate-800 bg-slate-950/50 text-[9px] font-black uppercase tracking-widest text-slate-400">
                        {member.user.department}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <DialogFooter className="px-6 py-4 border-t border-slate-800">
            <Button onClick={() => setIsMembersModalOpen(false)} className="w-full bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold uppercase text-[10px] tracking-widest">Close Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCommunities;
