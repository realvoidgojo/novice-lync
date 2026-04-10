
import { useState, ChangeEvent, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { X, Image, Tag, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface CreatePostProps {
  communityId: string;
  onCancel: () => void;
  onSuccess: () => void;
}

const CreatePost = ({ communityId, onCancel, onSuccess }: CreatePostProps) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast.error("Please enter a title for your post");
      return;
    }
    
    if (!content.trim()) {
      toast.error("Please enter content for your post");
      return;
    }
    
    setIsSubmitting(true);
    
    // Simulate API request
    setTimeout(() => {
      setIsSubmitting(false);
      onSuccess();
    }, 1000);
  };
  
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      
      if (!tagInput.trim()) return;
      
      const newTag = tagInput.trim().replace(/,/g, '');
      
      if (newTag && !tags.includes(newTag) && tags.length < 5) {
        setTags([...tags, newTag]);
        setTagInput("");
      } else if (tags.length >= 5) {
        toast.error("You can add up to 5 tags");
      }
    }
  };
  
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };
  
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    
    if (!files) return;
    
    if (images.length + files.length > 4) {
      toast.error("You can upload up to 4 images");
      return;
    }
    
    // Mock image upload - in a real app this would upload to storage
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setImages(prev => [...prev, e.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };
  
  const handleRemoveImage = (indexToRemove: number) => {
    setImages(images.filter((_, index) => index !== indexToRemove));
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          placeholder="Enter a descriptive title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          required
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="content">Content</Label>
        <Textarea
          id="content"
          placeholder="Share your thoughts, questions, or ideas..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-32"
          required
        />
      </div>
      
      <div className="space-y-2">
        <Label>Tags</Label>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {tags.map((tag) => (
            <div key={tag} className="flex items-center gap-1 bg-secondary/10 text-secondary-foreground px-2 py-1 rounded-full">
              <span>#{tag}</span>
              <button 
                type="button" 
                onClick={() => handleRemoveTag(tag)}
                className="h-4 w-4 rounded-full flex items-center justify-center hover:bg-secondary/20"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center">
          <Tag size={16} className="text-muted-foreground mr-2" />
          <Input
            placeholder={tags.length === 0 ? "Add tags (press Enter after each tag)" : "Add more tags..."}
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleAddTag}
            disabled={tags.length >= 5}
          />
        </div>
        <p className="text-xs text-muted-foreground">Add up to 5 tags to help others find your post</p>
      </div>
      
      <div className="space-y-2">
        <Label>Images</Label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-2">
          {images.map((image, index) => (
            <div key={index} className="relative h-24 bg-muted rounded-md overflow-hidden">
              <img src={image} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => handleRemoveImage(index)}
                className="absolute top-1 right-1 h-5 w-5 bg-black/60 text-white rounded-full flex items-center justify-center"
              >
                <X size={12} />
              </button>
            </div>
          ))}
          
          {images.length < 4 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-24 border-2 border-dashed border-muted rounded-md flex flex-col items-center justify-center gap-1 hover:bg-muted/50 transition-colors"
            >
              <Image size={20} className="text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Add image</span>
            </button>
          )}
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload}
          accept="image/*"
          multiple
          className="hidden"
        />
        <p className="text-xs text-muted-foreground">Upload up to 4 images (optional)</p>
      </div>
      
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="mr-2 animate-spin" />
              Posting...
            </>
          ) : (
            "Create Post"
          )}
        </Button>
      </div>
    </form>
  );
};

export default CreatePost;
