
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { Calendar, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { useAuth } from "@/contexts/AuthContext";
import { Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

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
});

type CertificationFormValues = z.infer<typeof formSchema>;

type AddCertificationFormProps = {
  onCancel: () => void;
};
const AddCertificationForm = ({ onCancel }: AddCertificationFormProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const form = useForm<CertificationFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      issuer: "",
      domain: "Technology",
      credentialId: "",
      verificationUrl: "",
    },
  });

  const [isValidating, setIsValidating] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatingFields, setAnimatingFields] = useState<Set<string>>(new Set());
  const [aiValidated, setAiValidated] = useState(false);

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
      toast.success("Certificate submitted successfully!");
      onCancel();
    },
    onError: (error: any) => {
      const message = error.message || "Failed to submit certificate";
      toast.error(message);
      
      // If it's a validation failure or security issue, we close the form as requested
      onCancel();
    }
  });

  const handleAIValidation = async (values: CertificationFormValues) => {
    if (!values.verificationUrl) {
      mutation.mutate(values);
      return;
    }

    setIsValidating(true);
    try {
      const response = await api.post('/dashboard/achievements/certifications/validate', {
        certificateUrl: values.verificationUrl,
        claimedName: user?.fullName || "User"
      });

      const { isValid, certificateData, errorMessage } = response;

      if (!isValid) {
        toast.error(errorMessage || "AI could not validate this certificate. Please check the name or URL.");
        setIsValidating(false);
        return;
      }

      setIsValidating(false);
      setIsAnimating(true);
      setAiValidated(true);

      // Animation sequence
      const fieldsToAnimate = [
        { key: 'name', value: certificateData.courseTitle },
        { key: 'issuer', value: certificateData.issuingOrganization },
        { key: 'issueDate', value: new Date(certificateData.issueDate) },
        { key: 'credentialId', value: certificateData.credentialId },
      ];

      for (let i = 0; i < fieldsToAnimate.length; i++) {
        const field = fieldsToAnimate[i];
        if (field.value) {
          setAnimatingFields(prev => new Set(prev).add(field.key));
          
          // Small delay for staggered effect
          await new Promise(resolve => setTimeout(resolve, 600));
          
          form.setValue(field.key as any, field.value);
          
          // Keep the glow for a bit
          setTimeout(() => {
            setAnimatingFields(prev => {
              const next = new Set(prev);
              next.delete(field.key);
              return next;
            });
          }, 1500);
        }
      }

      // Wait for final glow to fade slightly before auto-submitting
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Final submission with the updated AI data
      const updatedValues = form.getValues();
      mutation.mutate(updatedValues);
      
    } catch (error: any) {
      console.error("AI Validation Error:", error);
      toast.error(error.response?.data?.error || "AI validation service is currently unavailable.");
      setIsValidating(false);
    } finally {
      setIsAnimating(false);
    }
  };

  const onSubmit = (values: CertificationFormValues) => {
    if (aiValidated) {
      mutation.mutate(values);
    } else {
      handleAIValidation(values);
    }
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
                      <Input 
                        placeholder="e.g. Web Development Bootcamp" 
                        {...field} 
                        disabled={mutation.isPending || isValidating || isAnimating}
                        className={cn(
                          "transition-all duration-300",
                          isValidating && "gemini-input-scan border-primary/30",
                          animatingFields.has('name') && "gemini-field-glow scale-[1.02] border-primary"
                        )}
                      />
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
                    <FormControl>
                      <Input 
                        placeholder="e.g. Udemy, Google, NPTEL" 
                        {...field} 
                        disabled={mutation.isPending || isValidating || isAnimating}
                        className={cn(
                          "transition-all duration-300",
                          isValidating && "gemini-input-scan border-primary/30",
                          animatingFields.has('issuer') && "gemini-field-glow scale-[1.02] border-primary"
                        )}
                      />
                    </FormControl>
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
                      disabled={mutation.isPending || isValidating || isAnimating}
                      className={cn(
                        "transition-all duration-300",
                        isValidating && "gemini-input-scan border-primary/50 ring-2 ring-primary/20",
                        isAnimating && "border-primary/20"
                      )}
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
                            disabled={mutation.isPending || isValidating || isAnimating}
                            className={cn(
                              "w-full justify-start text-left font-normal transition-all duration-300",
                              !field.value && "text-muted-foreground",
                              isValidating && "gemini-input-scan border-primary/30",
                              animatingFields.has('issueDate') && "gemini-field-glow scale-[1.02] border-primary"
                            )}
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
                      <Input 
                        placeholder="e.g. CERT-123-456" 
                        {...field} 
                        disabled={mutation.isPending || isValidating || isAnimating}
                        className={cn(
                          "transition-all duration-300",
                          isValidating && "gemini-input-scan border-primary/30",
                          animatingFields.has('credentialId') && "gemini-field-glow scale-[1.02] border-primary"
                        )}
                      />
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
                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={mutation.isPending || isValidating || isAnimating}>
                      <FormControl>
                        <SelectTrigger className={cn(
                          "transition-all duration-300",
                          isValidating && "gemini-input-scan border-primary/30",
                          animatingFields.has('domain') && "gemini-field-glow scale-[1.02] border-primary"
                        )}>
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



            <div className="flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel} 
                disabled={mutation.isPending || isValidating || isAnimating}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={mutation.isPending || isValidating || isAnimating} 
                className={cn(
                  "min-w-[180px] transition-all duration-500",
                  isValidating && "animate-gemini-gradient border-transparent",
                  isAnimating && "bg-primary/20 text-primary border-primary/50"
                )}
              >
                {isValidating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    AI Analyzing...
                  </>
                ) : isAnimating ? (
                  <>
                    <Sparkles className="mr-2 h-4 w-4 animate-pulse text-yellow-400" />
                    Applying AI Magic...
                  </>
                ) : mutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : aiValidated ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4 text-green-400" />
                    Validated & Saving
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Submit for Review
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default AddCertificationForm;
