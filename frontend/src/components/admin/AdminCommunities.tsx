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
  const [urlError, setUrlError] = useState<string | null>(null);
  const [socialError, setSocialError] = useState<{ index: number, message: string } | null>(null);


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
    setUrlError(null);
    setSocialError(null);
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
    setUrlError(null);
    setSocialError(null);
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
      const message = error.message || `Failed to ${modalMode.toLowerCase()} community`;
      toast.error(message);
      
      if (message.toLowerCase().includes("website url") || (message.toLowerCase().includes("malicious") && !message.toLowerCase().includes("social"))) {
        setUrlError(message);
      } else if (message.toLowerCase().includes("social link")) {
        // Try to find which link failed
        const match = message.match(/: ([^"]+)$/) || message.match(/"([^"]+)"/);
        if (match) {
          const failedLink = match[1];
          const index = socialLinks.findIndex(l => l === failedLink);
          if (index !== -1) {
            setSocialError({ index, message });
          }
        } else {
          setSocialError({ index: 0, message }); // Default to first if can't find
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'websiteUrl') setUrlError(null);
  };

  const handleSocialLinkChange = (index: number, value: string) => {
    const newLinks = [...socialLinks];
    newLinks[index] = value;
    setSocialLinks(newLinks);
    if (socialError?.index === index) setSocialError(null);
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


  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
              <ShieldCheck size={24} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Community Moderation</h1>
          </div>
          <p className="text-muted-foreground text-sm font-medium ml-1">
            Manage discovery hubs, verify student proposals, and oversee global communities
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => openCreateModal('LOCAL')}
            className="font-bold text-xs px-6 h-11"
          >
            Create Local
          </Button>
          <Button 
            onClick={() => openCreateModal('GLOBAL')}
            className="font-bold text-xs px-6 h-11"
          >
            Create Global Community
          </Button>
        </div>
      </div>

      <Card className="bg-card/30 border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 border-b border-border py-4 px-6">
          <CardTitle className="text-sm font-bold text-muted-foreground">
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
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-xs font-bold py-4 text-foreground pl-6">Community Info</TableHead>
                  <TableHead className="text-xs font-bold text-foreground">Domain</TableHead>
                  <TableHead className="text-xs font-bold text-foreground">Type</TableHead>
                  <TableHead className="text-xs font-bold text-foreground">Status</TableHead>
                  <TableHead className="text-right text-xs font-bold text-foreground pr-6">Management</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {communities.map((community) => (
                  <TableRow key={community.id} className="border-border hover:bg-muted/30 transition-colors group">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-muted border border-border p-1.5 shrink-0 group-hover:scale-110 transition-transform">
                          <img 
                            src={getFaviconUrl(community.websiteUrl)} 
                            alt="" 
                            className="w-full h-full object-contain opacity-80 group-hover:opacity-100"
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground leading-tight">{community.name}</span>
                          <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1 mt-1">
                            <ExternalLink size={10} />
                            {community.websiteUrl ? new URL(community.websiteUrl.startsWith('http') ? community.websiteUrl : `https://${community.websiteUrl}`).hostname : 'No Website'}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-muted/50 border-border text-muted-foreground font-bold text-[9px] uppercase tracking-widest">
                        {community.domain}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`text-[10px] font-black tracking-widest uppercase ${community.type === 'GLOBAL' ? 'text-primary' : 'text-amber-500'}`}>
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
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 border border-transparent hover:border-primary/20"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCommunity(community.id)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/20"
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
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-background border-border text-foreground p-0 overflow-hidden">
          <div className="h-2 bg-primary w-full" />
          
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border bg-muted/30">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
                {modalMode === 'CREATE' ? <PlusCircle size={24} /> : <Pencil size={24} />}
              </div>
              <div>
                <DialogTitle className="text-xl font-bold tracking-tight">
                  {modalMode === 'CREATE' ? 'Create' : 'Edit'} {createType} Community
                </DialogTitle>
                <DialogDescription className="text-muted-foreground text-xs font-medium mt-0.5">
                  {modalMode === 'CREATE' ? 'Establish a new hub for discovery' : 'Update existing hub details'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="px-6 py-6 space-y-8 bg-card/30">
            {/* Section 1: Basic Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-4 w-1 bg-primary rounded-full" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Essential Details</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-xs font-bold text-muted-foreground">
                    Community Name <span className="text-primary">*</span>
                  </Label>
                  <Input 
                    id="name" 
                    name="name" 
                    placeholder="e.g. SRM Tech Club" 
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="bg-muted/50 border-border focus:border-primary/50 transition-all text-sm h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="domain" className="text-xs font-bold text-muted-foreground">
                    Domain/Category <span className="text-primary">*</span>
                  </Label>
                  <Input 
                    id="domain" 
                    name="domain" 
                    placeholder="e.g. Web Development" 
                    value={formData.domain}
                    onChange={handleChange}
                    required
                    className="bg-muted/50 border-border focus:border-primary/50 transition-all text-sm h-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-xs font-bold text-muted-foreground">Description <span className="text-primary">*</span></Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  placeholder="Briefly describe the purpose and activities of this community..." 
                  value={formData.description}
                  onChange={handleChange}
                  required
                  className="min-h-[100px] bg-muted/50 border-border focus:border-primary/50 transition-all text-sm"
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
                  <Label htmlFor="websiteUrl" className={`text-xs font-bold ${urlError ? "text-destructive" : "text-muted-foreground"}`}>
                    Official Website
                  </Label>
                  <div className="relative">
                    <Globe size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${urlError ? "text-destructive" : "text-muted-foreground/50"}`} />
                    <Input 
                      id="websiteUrl" 
                      name="websiteUrl" 
                      placeholder="https://community.org" 
                      value={formData.websiteUrl}
                      onChange={handleChange}
                      className={`pl-10 bg-muted/50 border-border focus:border-primary/50 transition-all text-sm h-11 ${urlError ? "border-destructive ring-1 ring-destructive" : ""}`}
                    />
                  </div>
                  {urlError && <p className="text-[10px] text-destructive mt-1 font-bold italic">{urlError}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="text-xs font-bold text-muted-foreground">
                    Location Tags
                  </Label>
                  <div className="relative">
                    <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
                    <Input 
                      id="location" 
                      name="location" 
                      placeholder="e.g. Chennai, Bangalore" 
                      value={formData.location}
                      onChange={handleChange}
                      className="pl-10 bg-muted/50 border-border focus:border-primary/50 transition-all text-sm h-11"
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
                    <div key={index} className="space-y-1">
                      <div className="flex gap-2">
                        <div className="relative flex-1 group">
                          <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${socialError?.index === index ? "text-destructive" : "text-muted-foreground/50 group-focus-within:text-primary"}`}>
                            {getSocialIcon(link)}
                          </div>
                          <Input 
                            placeholder="Paste link here (LinkedIn, Twitter, Discord, etc.)" 
                            value={link}
                            onChange={(e) => handleSocialLinkChange(index, e.target.value)}
                            className={`pl-10 bg-muted/50 border-border focus:border-primary/50 transition-all text-sm h-11 ${socialError?.index === index ? "border-destructive ring-1 ring-destructive" : ""}`}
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
                      {socialError?.index === index && <p className="text-[10px] text-destructive font-bold italic">{socialError.message}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setIsModalOpen(false)} 
                disabled={isProcessing}
                className="text-muted-foreground hover:text-foreground font-bold text-xs"
              >
                Discard
              </Button>
              <Button 
                type="submit" 
                disabled={isProcessing} 
                className="font-bold text-xs h-11 px-8"
              >
                {isProcessing ? "Processing..." : modalMode === 'CREATE' ? "Create Hub" : "Update Hub"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default AdminCommunities;
