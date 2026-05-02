
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { Upload, Calendar, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Certificate name must be at least 2 characters.",
  }),
  issuer: z.string().min(2, {
    message: "Issuer name must be at least 2 characters.",
  }),
  issueDate: z.date({
    required_error: "Issue date is required.",
  }),
  expiryDate: z.date().optional(),
  credentialId: z.string().optional(),
  verificationUrl: z.string().url({
    message: "Please enter a valid verification URL.",
  }).optional().or(z.literal("")),
  domain: z.enum(["Technology", "Business", "Science", "Arts", "Healthcare", "Engineering", "Other"] as const),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
});

type CertificationFormValues = z.infer<typeof formSchema>;

type AddCertificationFormProps = {
  onCancel: () => void;
};

const AddCertificationForm = ({ onCancel }: AddCertificationFormProps) => {
  const queryClient = useQueryClient();

  const form = useForm<CertificationFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      issuer: "",
      domain: "Technology",
      description: "",
      credentialId: "",
      verificationUrl: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: CertificationFormValues) => 
      api.post('/dashboard/achievements/certifications', {
        name: values.name,
        issuer: values.issuer,
        date: values.issueDate,
        credentialId: values.credentialId,
        verificationUrl: values.verificationUrl,
        domain: values.domain,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['achievements', 'v2'] });
      toast.success("Certificate submitted for review!");
      onCancel();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to submit certificate");
    }
  });

  const onSubmit = (values: CertificationFormValues) => {
    mutation.mutate(values);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add New Certification</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Certificate Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Web Development Bootcamp" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="issuer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Issuing Organization</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select issuer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Udemy">Udemy</SelectItem>
                        <SelectItem value="NPTEL">NPTEL</SelectItem>
                        <SelectItem value="Coursera">Coursera</SelectItem>
                        <SelectItem value="Credly">Credly / Acclaim</SelectItem>
                        <SelectItem value="Google">Google</SelectItem>
                        <SelectItem value="Microsoft">Microsoft</SelectItem>
                        <SelectItem value="Other">Other (Requires Manual Review)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="verificationUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Verification URL</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Paste your public certificate link here" 
                      {...field} 
                    />
                  </FormControl>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {form.watch("issuer") === "Udemy" && (
                      <p className="text-primary font-medium italic">Example: https://www.udemy.com/certificate/UC-xxx/</p>
                    )}
                    {form.watch("issuer") === "NPTEL" && (
                      <p className="text-primary font-medium italic">Example: https://nptel.ac.in/content/noc/NOC24/SEM1/Ecertificates/...</p>
                    )}
                    {form.watch("issuer") === "Credly" && (
                      <p className="text-primary font-medium italic">Example: https://www.credly.com/badges/xxx-xxx-xxx</p>
                    )}
                    {!["Udemy", "NPTEL", "Credly"].includes(form.watch("issuer")) && form.watch("issuer") && (
                      <p>Ensure the link is public and accessible without logging in.</p>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="issueDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Issue Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={`w-full justify-start text-left font-normal ${
                              !field.value && "text-muted-foreground"
                            }`}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="credentialId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Credential ID (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. CERT-123-456" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="domain"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Domain</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select domain" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Technology">Technology</SelectItem>
                        <SelectItem value="Business">Business</SelectItem>
                        <SelectItem value="Science">Science</SelectItem>
                        <SelectItem value="Arts">Arts</SelectItem>
                        <SelectItem value="Healthcare">Healthcare</SelectItem>
                        <SelectItem value="Engineering">Engineering</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Provide a brief description of your certification and the skills you learned" 
                      className="min-h-[120px]" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />


            <div className="flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel} 
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit for Review
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default AddCertificationForm;
