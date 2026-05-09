
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { toast } from "sonner";
import { Loader2, X, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

const PREDEFINED_TAGS = ["Winner", "Runner", "Participant", "Top 10"];

const formSchema = z.object({
  eventName: z.string().min(2, {
    message: "Event name must be at least 2 characters.",
  }),
  organizationName: z.string().min(2, {
    message: "Organization name must be at least 2 characters.",
  }),
  tags: z.array(z.string()).min(1, {
    message: "At least one tag is required.",
  }),
});

type AchievementFormValues = z.infer<typeof formSchema>;

type AddAchievementFormProps = {
  onCancel: () => void;
};

const AddAchievementForm = ({ onCancel }: AddAchievementFormProps) => {
  const [customTag, setCustomTag] = useState("");
  const queryClient = useQueryClient();

  const form = useForm<AchievementFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      eventName: "",
      organizationName: "",
      tags: [],
    },
  });

  const mutation = useMutation({
    mutationFn: (values: AchievementFormValues) => 
      api.post('/dashboard/achievements/competitive', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['achievements', 'v2'] });
      toast.success("Achievement submitted successfully!");
      onCancel();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to submit achievement");
    }
  });

  const onSubmit = (values: AchievementFormValues) => {
    mutation.mutate(values);
  };

  const addTag = (tag: string) => {
    const currentTags = form.getValues("tags");
    if (!currentTags.includes(tag)) {
      form.setValue("tags", [...currentTags, tag]);
    }
  };

  const removeTag = (tagToRemove: string) => {
    const currentTags = form.getValues("tags");
    form.setValue("tags", currentTags.filter(t => t !== tagToRemove));
  };

  const handleAddCustomTag = () => {
    if (customTag.trim()) {
      addTag(customTag.trim());
      setCustomTag("");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Past Achievement</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="eventName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Event Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Smart India Hackathon 2024" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="organizationName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. AICTE, Google, College Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Achievement Tags</FormLabel>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {field.value.map((tag) => (
                      <Badge key={tag} variant="secondary" className="gap-1">
                        {tag}
                        <X 
                          className="h-3 w-3 cursor-pointer hover:text-destructive" 
                          onClick={() => removeTag(tag)}
                        />
                      </Badge>
                    ))}
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {PREDEFINED_TAGS.map((tag) => (
                        <Button
                          key={tag}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => addTag(tag)}
                          disabled={field.value.includes(tag)}
                        >
                          {tag}
                        </Button>
                      ))}
                    </div>
                    
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Add custom tag..." 
                        value={customTag}
                        onChange={(e) => setCustomTag(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomTag();
                          }
                        }}
                      />
                      <Button type="button" size="sm" onClick={handleAddCustomTag}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel} 
                disabled={mutation.isPending}
                className="w-full sm:w-auto h-11"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending} className="w-full sm:w-auto h-11">
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Achievement
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default AddAchievementForm;
