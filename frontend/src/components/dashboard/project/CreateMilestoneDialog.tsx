import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

const milestoneSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  targetDate: z.date({
    required_error: "A target date is required.",
  }),
  subTasks: z.array(z.object({
    title: z.string().min(1, "Sub-task title is required")
  }))
});

type MilestoneFormValues = z.infer<typeof milestoneSchema>;

interface CreateMilestoneDialogProps {
  projectId: string;
  children?: React.ReactNode;
}

export function CreateMilestoneDialog({ projectId, children }: CreateMilestoneDialogProps) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<MilestoneFormValues>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      title: "",
      subTasks: []
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "subTasks"
  });

  const createMilestoneMutation = useMutation({
    mutationFn: (data: MilestoneFormValues) => api.post(`/projects/${projectId}/milestones`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-milestones', projectId] });
      toast.success("Milestone created successfully!");
      setOpen(false);
      form.reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to create milestone.");
    }
  });

  const onSubmit = (data: MilestoneFormValues) => {
    createMilestoneMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-sm border border-border/40 transition-all hover:scale-105">
            <Plus className="h-4 w-4 mr-2" /> Create Milestone
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] bg-background/95 -md border-primary/20 shadow-md border border-border/50">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <CheckCircle2 className="text-primary h-6 w-6" />
            Create New Milestone
          </DialogTitle>
          <DialogDescription>Define a major project goal and its sub-tasks.</DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Milestone Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Frontend MVP Completion" {...field} className="h-12 bg-muted/30 border-primary/10 focus:border-primary/30" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="targetDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Target End Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "h-12 w-full pl-3 text-left font-normal bg-muted/30 border-primary/10 hover:bg-muted/50 transition-colors",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 border-primary/20 shadow-md border border-border/50" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                        initialFocus
                        className="bg-background"
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="pt-4 border-t border-primary/10">
              <div className="flex items-center justify-between mb-4">
                <div className="space-y-0.5">
                  <Label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Sub-Milestones</Label>
                  <p className="text-xs text-muted-foreground/60">Break down your milestone into actionable steps.</p>
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => append({ title: "" })}
                  className="h-8 border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-all"
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Step
                </Button>
              </div>

              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                {fields.map((field, index) => (
                  <FormField
                    key={field.id}
                    control={form.control}
                    name={`subTasks.${index}.title`}
                    render={({ field }) => (
                      <FormItem className="flex gap-2 items-center space-y-0">
                        <FormControl className="flex-1">
                          <Input {...field} placeholder={`Step ${index + 1}: e.g. Design Landing Page`} className="h-10 bg-muted/20 border-transparent focus:border-primary/20" />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(index)}
                          className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </FormItem>
                    )}
                  />
                ))}
                {fields.length === 0 && (
                  <div className="text-center py-6 border-2 border-dashed border-primary/5 rounded-xl bg-muted/5">
                    <p className="text-sm text-muted-foreground italic">No sub-tasks added yet.</p>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="pt-6 border-t border-primary/10">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="h-11">Cancel</Button>
              <Button type="submit" disabled={createMilestoneMutation.isPending} className="h-11 px-8 font-bold shadow-sm border border-border/40 shadow-primary/20">
                {createMilestoneMutation.isPending ? "Creating..." : "Launch Milestone"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
