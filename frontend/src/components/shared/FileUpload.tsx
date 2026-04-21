import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, File, X, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface FileUploadProps {
  onUploadComplete: (url: string) => void;
  onRemove: () => void;
  defaultValue?: string;
  allowedTypes?: string[];
  maxSizeMB?: number;
}

export const FileUpload = ({ 
  onUploadComplete, 
  onRemove, 
  defaultValue, 
  allowedTypes = [".pdf", ".doc", ".docx", ".zip", ".txt"], 
  maxSizeMB = 10 
}: FileUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(defaultValue || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    // Check file extension
    const extension = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(extension)) {
      toast.error(`Invalid file type. Allowed: ${allowedTypes.join(", ")}`);
      return;
    }

    // Check file size
    if (selectedFile.size > maxSizeMB * 1024 * 1024) {
      toast.error(`File too large. Max size: ${maxSizeMB}MB`);
      return;
    }

    setFile(selectedFile);
    uploadFile(selectedFile);
  };

  const uploadFile = async (selectedFile: File) => {
    setIsUploading(true);
    setUploadProgress(10); // Start progress

    try {
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `project-docs/${fileName}`;

      if (!supabase) {
        throw new Error("Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.");
      }

      const { data, error } = await supabase.storage
        .from('project-documents') // bucket name
        .upload(filePath, selectedFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        if (error.message.includes("Bucket not found")) {
            // Attempt to create bucket if it fails (might fail due to permissions)
            toast.error("Upload bucket 'project-documents' not found. Please create it in Supabase dashboard.");
        }
        throw error;
      }

      setUploadProgress(100);
      
      const { data: { publicUrl } } = supabase.storage
        .from('project-documents')
        .getPublicUrl(filePath);

      setUploadedUrl(publicUrl);
      onUploadComplete(publicUrl);
      toast.success("File uploaded successfully");
    } catch (error: any) {
      console.error("Upload Error:", error);
      toast.error(error.message || "Failed to upload file.");
      setFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setUploadedUrl(null);
    setUploadProgress(0);
    onRemove();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="w-full">
      {!uploadedUrl && !isUploading ? (
        <div 
          className="border-2 border-dashed border-muted rounded-lg p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">Click to upload documentation</p>
          <p className="text-xs text-muted-foreground">PDF, DOC, DOCX, ZIP up to {maxSizeMB}MB</p>
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileSelect}
            accept={allowedTypes.join(",")}
          />
        </div>
      ) : (
        <div className="border rounded-lg p-4 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-primary/10 p-2 rounded-md">
              <File className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">
                {file ? file.name : "Uploaded Document"}
              </p>
              {isUploading ? (
                <div className="w-48 mt-1">
                  <Progress value={uploadProgress} className="h-1.5" />
                </div>
              ) : (
                <p className="text-xs text-green-600 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="h-3 w-3" /> Ready
                </p>
              )}
            </div>
          </div>
          
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={clearFile}
            disabled={isUploading}
          >
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
          </Button>
        </div>
      )}
    </div>
  );
};
