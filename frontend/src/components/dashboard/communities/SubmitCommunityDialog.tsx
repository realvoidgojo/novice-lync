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
import { Globe, Instagram, MessageCircle, Twitter, MapPin, Hash } from "lucide-react";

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
    twitter: "",
    discord: "",
    whatsapp: ""
  });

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
        twitter: "",
        discord: "",
        whatsapp: ""
      });
    },
    onError: () => {
      toast.error("Failed to submit community. Please try again.");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.description || !formData.domain) {
      toast.error("Please fill in all required fields");
      return;
    }

    const payload = {
      name: formData.name,
      description: formData.description,
      domain: formData.domain,
      websiteUrl: formData.websiteUrl,
      location: formData.location.split(',').map(tag => tag.trim()).filter(Boolean),
      socialLinks: {
        twitter: formData.twitter,
        discord: formData.discord,
        whatsapp: formData.whatsapp
      }
    };

    mutation.mutate(payload);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <PlusCircle size={20} className="text-primary" />
            Submit Local Community
          </DialogTitle>
          <DialogDescription>
            Propose a new community for your college or region. It will be visible once approved.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-2">
                  <Hash size={14} />
                  Community Name *
                </Label>
                <Input 
                  id="name" 
                  name="name" 
                  placeholder="e.g. SRM Tech Club" 
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="bg-muted/30 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="domain" className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-2">
                  <Globe size={14} />
                  Main Domain *
                </Label>
                <Input 
                  id="domain" 
                  name="domain" 
                  placeholder="e.g. Web Development" 
                  value={formData.domain}
                  onChange={handleChange}
                  required
                  className="bg-muted/30 border-border/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-xs uppercase font-bold text-muted-foreground">Description *</Label>
              <Textarea 
                id="description" 
                name="description" 
                placeholder="What is this community about?" 
                value={formData.description}
                onChange={handleChange}
                required
                className="min-h-[100px] bg-muted/30 border-border/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="websiteUrl" className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-2">
                <Globe size={14} />
                Website URL (Used for Logo)
              </Label>
              <Input 
                id="websiteUrl" 
                name="websiteUrl" 
                placeholder="https://example.com" 
                value={formData.websiteUrl}
                onChange={handleChange}
                className="bg-muted/30 border-border/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-2">
                <MapPin size={14} />
                Location Tags
              </Label>
              <Input 
                id="location" 
                name="location" 
                placeholder="e.g. Chennai, Tamilnadu (Comma separated)" 
                value={formData.location}
                onChange={handleChange}
                className="bg-muted/30 border-border/50"
              />
            </div>

            <div className="pt-4 border-t border-border/40 space-y-4">
              <Label className="text-xs uppercase font-bold text-primary">Social Connections</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                  <Twitter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    name="twitter" 
                    placeholder="Twitter URL" 
                    value={formData.twitter}
                    onChange={handleChange}
                    className="pl-10 bg-muted/30 border-border/50 text-sm"
                  />
                </div>
                <div className="relative">
                  <MessageCircle size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    name="discord" 
                    placeholder="Discord Invite Link" 
                    value={formData.discord}
                    onChange={handleChange}
                    className="pl-10 bg-muted/30 border-border/50 text-sm"
                  />
                </div>
                <div className="relative">
                  <Instagram size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    name="whatsapp" 
                    placeholder="WhatsApp Link" 
                    value={formData.whatsapp}
                    onChange={handleChange}
                    className="pl-10 bg-muted/30 border-border/50 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/40">
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending} className="bg-primary shadow-lg shadow-primary/20">
              {mutation.isPending ? "Submitting..." : "Submit for Review"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const PlusCircle = ({ size, className }: { size: number; className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export default SubmitCommunityDialog;
