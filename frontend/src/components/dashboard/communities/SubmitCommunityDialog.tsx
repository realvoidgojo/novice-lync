import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Globe, MapPin, PlusCircle, Link as LinkIcon, Info, Trash2, Plus } from "lucide-react";
import { getSocialIcon } from "@/utils/communityUtils";

interface SubmitCommunityDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const SubmitCommunityDialog = ({ isOpen, onClose }: SubmitCommunityDialogProps) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    domain: "",
    websiteUrl: "",
    location: "", // comma separated
  });
  
  const [socialLinks, setSocialLinks] = useState<string[]>([""]);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [socialError, setSocialError] = useState<{ index: number, message: string } | null>(null);

  const mutation = useMutation({
    mutationFn: (data: any) => api.post('/dashboard/communities/submit', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exploreCommunities'] });
      toast.success("Community submitted for review!");
      onClose();
      setFormData({
        name: "",
        description: "",
        domain: "",
        websiteUrl: "",
        location: "",
      });
      setSocialLinks([""]);
    },
    onError: (error: any) => {
      const message = error.message || "Failed to submit community";
      toast.error(message);
      
      if (message.toLowerCase().includes("website url") || (message.toLowerCase().includes("malicious") && !message.toLowerCase().includes("social"))) {
        setUrlError(message);
      } else if (message.toLowerCase().includes("social link")) {
        // Try to find which link failed
        const match = message.match(/"([^"]+)"/);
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
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.description || !formData.domain) {
      toast.error("Please fill in all required fields");
      return;
    }

    const payload = {
      ...formData,
      location: formData.location.split(',').map(tag => tag.trim()).filter(Boolean),
      socialLinks: socialLinks.filter(link => link.trim() !== "")
    };

    mutation.mutate(payload);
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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto bg-card border-border text-foreground p-0 scrollbar-thin scrollbar-thumb-muted-foreground/20">
        <div className="h-2 bg-primary w-full sticky top-0 z-10" />
        
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/50 bg-muted/50 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <PlusCircle size={24} />
            </div>
            <div>
              <DialogTitle className="text-xl font-black uppercase tracking-tight">
                Submit Community
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-xs font-bold uppercase tracking-wider mt-0.5">
                Propose a new hub for discovery
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-8 bg-card">
          {/* Section 1: Basic Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-4 w-1 bg-primary rounded-full" />
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Essential Details</h4>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">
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
                <Label htmlFor="domain" className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">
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
              <Label htmlFor="description" className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Description <span className="text-primary">*</span></Label>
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
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Digital Presence</h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="websiteUrl" className={`text-[10px] uppercase font-black tracking-widest ${urlError ? "text-destructive" : "text-muted-foreground"}`}>
                  Official Website
                </Label>
                <div className="relative">
                  <Globe size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${urlError ? "text-destructive" : "text-muted-foreground"}`} />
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
                {!urlError && (
                  <p className="text-[9px] text-muted-foreground font-bold uppercase italic mt-1 flex items-center gap-1">
                    <Info size={10} /> We use this to fetch your community logo
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="location" className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">
                  Location Tags
                </Label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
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
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">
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
                        <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${socialError?.index === index ? "text-destructive" : "text-muted-foreground group-focus-within:text-primary"}`}>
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
                        className="h-11 w-11 shrink-0 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 border border-border"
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

          <DialogFooter className="pt-6 pb-6 px-6 border-t border-border/50 flex flex-col sm:flex-row gap-3 sticky bottom-0 bg-card z-10">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={onClose} 
              disabled={mutation.isPending}
              className="text-muted-foreground hover:text-foreground font-bold uppercase text-[10px] tracking-widest"
            >
              Discard
            </Button>
            <Button 
              type="submit" 
              disabled={mutation.isPending} 
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm border border-border/50 shadow-primary/10 font-black uppercase text-[10px] tracking-[0.2em] h-11 px-8"
            >
              {mutation.isPending ? "Processing..." : "Submit Proposal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SubmitCommunityDialog;
