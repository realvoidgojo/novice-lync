import { Controller } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUpload } from "@/components/shared/FileUpload";
import { Github, Globe, BookOpen, Users, Code2, Calendar as CalendarIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ProjectDataFormProps {
  control: any;
  teams: any[];
  isEdit?: boolean;
  hideDocumentation?: boolean;
}

export const ProjectDataForm = ({ control, teams, isEdit, hideDocumentation }: ProjectDataFormProps) => {
  return (
    <div className="space-y-8 py-4">
      {/* Basic Info Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <BookOpen size={18} />
          </div>
          <h3 className="font-semibold text-sm tracking-tight uppercase text-muted-foreground">Basic Information</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Project Title</Label>
            <Controller
              name="title"
              control={control}
              render={({ field, fieldState }) => (
                <div className="space-y-1.5">
                  <Input {...field} placeholder="e.g. Smart IoT Dashboard" className={`h-11 bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all ${fieldState.error ? "border-destructive/50 ring-destructive/20" : ""}`} />
                  {fieldState.error && <p className="text-[11px] text-destructive font-semibold px-1">{fieldState.error.message}</p>}
                </div>
              )}
            />
          </div>
          <div className="space-y-2.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Project Name (Short)</Label>
            <Controller
              name="name"
              control={control}
              render={({ field, fieldState }) => (
                <div className="space-y-1.5">
                  <Input {...field} placeholder="e.g. smart-iot" className={`h-11 bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all ${fieldState.error ? "border-destructive/50 ring-destructive/20" : ""}`} />
                  {fieldState.error && <p className="text-[11px] text-destructive font-semibold px-1">{fieldState.error.message}</p>}
                </div>
              )}
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Description</Label>
          <Controller
            name="description"
            control={control}
            render={({ field, fieldState }) => (
              <div className="space-y-1.5">
                <Textarea {...field} placeholder="Detailed description..." className={`min-h-[120px] bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all resize-none ${fieldState.error ? "border-destructive/50 ring-destructive/20" : ""}`} />
                {fieldState.error && <p className="text-[11px] text-destructive font-semibold px-1">{fieldState.error.message}</p>}
              </div>
            )}
          />
        </div>
      </div>

      {/* Links Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Globe size={18} />
          </div>
          <h3 className="font-semibold text-sm tracking-tight uppercase text-muted-foreground">Resources & Links</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Github size={14} className="text-muted-foreground" />
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">GitHub Repository</Label>
            </div>
            <Controller
              name="githubRepo"
              control={control}
              render={({ field, fieldState }) => (
                <div className="space-y-1.5">
                  <Input {...field} placeholder="https://github.com/..." className={`h-11 bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all ${fieldState.error ? "border-destructive/50 ring-destructive/20" : ""}`} />
                  {fieldState.error && <p className="text-[11px] text-destructive font-semibold px-1">{fieldState.error.message}</p>}
                </div>
              )}
            />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Globe size={14} className="text-muted-foreground" />
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Website Link (Optional)</Label>
            </div>
            <Controller
              name="website"
              control={control}
              render={({ field, fieldState }) => (
                <div className="space-y-1.5">
                  <Input {...field} placeholder="https://..." className={`h-11 bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all ${fieldState.error ? "border-destructive/50 ring-destructive/20" : ""}`} />
                  {fieldState.error && <p className="text-[11px] text-destructive font-semibold px-1">{fieldState.error.message}</p>}
                </div>
              )}
            />
          </div>
        </div>

        {!hideDocumentation && (
          <div className="space-y-2.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Documentation (Upload)</Label>
            <Controller
              name="documentation"
              control={control}
              render={({ field }) => (
                <FileUpload
                  onUploadComplete={(url) => field.onChange(url)}
                  onRemove={() => field.onChange("")}
                  defaultValue={field.value}
                />
              )}
            />
          </div>
        )}
      </div>

      {/* Team & Tech Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Users size={18} />
          </div>
          <h3 className="font-semibold text-sm tracking-tight uppercase text-muted-foreground">Team & Technology</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {!isEdit && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Users size={14} className="text-muted-foreground" />
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Assign Team</Label>
              </div>
              <Controller
                name="teamId"
                control={control}
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className={`h-11 bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all ${fieldState.error ? "border-destructive/50 ring-destructive/20" : ""}`}>
                        <SelectValue placeholder="Select team you lead" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((t: any) => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.error && <p className="text-[11px] text-destructive font-semibold px-1">{fieldState.error.message}</p>}
                  </div>
                )}
              />
            </div>
          )}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Code2 size={14} className="text-muted-foreground" />
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Tech Stack (Optional)</Label>
            </div>
            <Controller
              name="techStack"
              control={control}
              render={({ field }) => (
                <Input {...field} placeholder="React, Node.js, etc." className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary/50 transition-all" />
              )}
            />
          </div>
        </div>
      </div>

      {/* Timeline Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <CalendarIcon size={18} />
          </div>
          <h3 className="font-semibold text-sm tracking-tight uppercase text-muted-foreground">Timeline</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Start Date (Optional)</Label>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full h-11 justify-start text-left font-normal bg-background/50 border-muted-foreground/20 hover:bg-background/80 hover:border-primary/50 transition-all",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 border-primary/20 bg-background/95 backdrop-blur-md" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value ? new Date(field.value) : undefined}
                      onSelect={(date) => field.onChange(date?.toISOString())}
                      initialFocus
                      className="rounded-md border-none"
                    />
                  </PopoverContent>
                </Popover>
              )}
            />
          </div>
          <div className="space-y-2.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Target Deadline (Optional)</Label>
            <Controller
              name="targetDeadline"
              control={control}
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full h-11 justify-start text-left font-normal bg-background/50 border-muted-foreground/20 hover:bg-background/80 hover:border-primary/50 transition-all",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 border-primary/20 bg-background/95 backdrop-blur-md" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value ? new Date(field.value) : undefined}
                      onSelect={(date) => field.onChange(date?.toISOString())}
                      initialFocus
                      className="rounded-md border-none"
                    />
                  </PopoverContent>
                </Popover>
              )}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
