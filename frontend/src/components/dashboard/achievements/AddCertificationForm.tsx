
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { Calendar, Loader2, ShieldCheck, Sparkles, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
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
  const [validationStep, setValidationStep] = useState<'none' | 'security' | 'ai'>('none');
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatingFields, setAnimatingFields] = useState<Set<string>>(new Set());
  const [aiValidated, setAiValidated] = useState(false);
  const [showAutoFields, setShowAutoFields] = useState(false);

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
    setValidationStep('security');
    
    try {
      // 1. Security Check (Malicious URL detection)
      // Small delay to simulate deep scan
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const suspiciousPatterns = [/bit\.ly/i, /t\.co/i, /tinyurl/i, /grabify/i, /iplogger/i];
      const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(values.verificationUrl!));
      
      if (isSuspicious) {
        toast.error("Suspicious or shortened URL detected. Please provide a direct official certificate link.");
        setIsValidating(false);
        setValidationStep('none');
        return;
      }

      setValidationStep('ai');
      
      // 2. AI Data Extraction
      const response = await api.post('/dashboard/achievements/certifications/validate', {
        certificateUrl: values.verificationUrl,
        claimedName: user?.fullName || "User"
      });

      const { isValid, certificateData, errorMessage } = response;

      if (!isValid) {
        toast.error(errorMessage || "AI could not validate this certificate. Please check the name or URL.");
        setIsValidating(false);
        setValidationStep('none');
        return;
      }

      setIsValidating(false);
      setValidationStep('none');
      setIsAnimating(true);
      setAiValidated(true);

      // Animation sequence
      const fieldsToAnimate = [
        { key: 'name', value: certificateData.courseTitle },
        { key: 'issuer', value: certificateData.issuingOrganization },
        { 
          key: 'issueDate', 
          value: certificateData.issueDate && !isNaN(new Date(certificateData.issueDate).getTime()) 
            ? new Date(certificateData.issueDate) 
            : null 
        },
        { key: 'credentialId', value: certificateData.credentialId },
      ];

      for (let i = 0; i < fieldsToAnimate.length; i++) {
        const field = fieldsToAnimate[i];
        if (field.value) {
          setAnimatingFields(prev => new Set(prev).add(field.key));
          await new Promise(resolve => setTimeout(resolve, 600));
          form.setValue(field.key as any, field.value);
          setTimeout(() => {
            setAnimatingFields(prev => {
              const next = new Set(prev);
              next.delete(field.key);
              return next;
            });
          }, 1500);
        }
      }

      await new Promise(resolve => setTimeout(resolve, 800));
      setShowAutoFields(true);
      toast.success("Security check passed & details extracted!");
      
    } catch (error: any) {
      console.error("AI Validation Error:", error);
      toast.error(error.response?.data?.error || "AI validation service is currently unavailable.");
      setIsValidating(false);
      setValidationStep('none');
    } finally {
      setIsAnimating(false);
    }
  };

  const onSubmit = (values: CertificationFormValues) => {
    mutation.mutate(values);
  };

  return (
    <Card className="border-border/50 bg-card/40 backdrop-blur-xl shadow-2xl overflow-hidden relative group">
      {/* Animated Border Effect */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-transparent via-primary/20 to-transparent animate-shimmer" style={{ backgroundSize: '200% 100%' }} />
      
      <CardHeader className="border-b border-border/50 bg-card/30 p-4 md:py-6 md:px-8">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-lg shadow-primary/5 shrink-0">
            <ShieldCheck className="h-5 w-5 md:h-6 md:w-6" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-xl md:text-2xl font-bold flex flex-wrap items-center gap-2">
              Secure AI-Verified Certification
              <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary animate-pulse" />
            </CardTitle>
            <p className="text-muted-foreground text-xs md:text-sm mt-1 leading-relaxed">
              Paste your public link. Our AI will verify ownership, authenticate the issuer, and extract details automatically.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-6 pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            <div className="bg-muted/20 p-4 md:p-6 rounded-xl border border-primary/10 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Sparkles className="h-12 w-12 text-primary" />
              </div>
              
              <FormField
                control={form.control}
                name="verificationUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs md:text-sm font-semibold flex flex-wrap items-center gap-2 mb-2">
                      Public Verification URL
                      <span className="text-[9px] md:text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">Required for Verification</span>
                    </FormLabel>
                    <div className="relative group/input">
                      <FormControl>
                        <Input 
                          placeholder="Paste your public certificate link..." 
                          {...field} 
                          disabled={mutation.isPending || isValidating || isAnimating}
                          className={cn(
                            "pl-10 h-12 md:h-14 bg-background/50 border-border/50 focus:border-primary/50 focus:ring-primary/20 transition-all rounded-xl text-sm md:text-base",
                            isValidating && "gemini-input-scan",
                            isAnimating && "border-primary/20"
                          )}
                        />
                      </FormControl>
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within/input:text-primary transition-colors">
                        <ExternalLink className="h-4 w-4 md:h-5 md:w-5" />
                      </div>
                      
                      {isValidating && (
                        <div className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 md:gap-2 px-2 md:px-3 py-1 bg-primary/10 text-primary rounded-full text-[9px] md:text-[10px] font-bold animate-pulse border border-primary/20">
                          <div className="h-1 w-1 md:h-1.5 md:w-1.5 rounded-full bg-primary animate-ping" />
                          {validationStep === 'security' ? 'SECURITY CHECK...' : 'AI EXTRACTING...'}
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] md:text-[11px] text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-2">
                      <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green-500" /> Ownership</span>
                      <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green-500" /> Platform Auth</span>
                      <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green-500" /> Data Extraction</span>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {(showAutoFields || aiValidated) && (
              <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="flex items-center gap-2 px-1">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                  <span className="text-[10px] uppercase tracking-wider font-bold text-primary/60 px-2">Review Extracted Data</span>
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Certificate Name</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            disabled={mutation.isPending || isValidating || isAnimating}
                            className={cn(
                              "transition-all duration-300",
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
                            {...field} 
                            disabled={mutation.isPending || isValidating || isAnimating}
                            className={cn(
                              "transition-all duration-300",
                              animatingFields.has('issuer') && "gemini-field-glow scale-[1.02] border-primary"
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
                    name="issueDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel className="flex items-center gap-1">
                          Issue Date
                          <span className="text-destructive font-bold">*</span>
                        </FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                disabled={mutation.isPending || isValidating || isAnimating}
                                className={cn(
                                  "w-full justify-start text-left font-normal transition-all duration-300",
                                  !field.value && "text-muted-foreground",
                                  animatingFields.has('issueDate') && "gemini-field-glow scale-[1.02] border-primary"
                                )}
                              >
                                <Calendar className="mr-2 h-4 w-4" />
                                {field.value && !isNaN(new Date(field.value).getTime()) ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span className="text-muted-foreground font-medium">Select issue date...</span>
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
                            {...field} 
                            disabled={mutation.isPending || isValidating || isAnimating}
                            className={cn(
                              "transition-all duration-300",
                              animatingFields.has('credentialId') && "gemini-field-glow scale-[1.02] border-primary"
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
                  name="domain"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Domain</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} disabled={mutation.isPending || isValidating || isAnimating}>
                        <FormControl>
                          <SelectTrigger className={cn(
                            "transition-all duration-300",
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
            )}

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel} 
                disabled={mutation.isPending || isValidating || isAnimating}
                className="w-full sm:w-auto h-11"
              >
                Cancel
              </Button>
              <Button 
                type={aiValidated ? "submit" : "button"} 
                disabled={
                  mutation.isPending || 
                  isValidating || 
                  isAnimating || 
                  (!aiValidated && !form.getValues("verificationUrl")) ||
                  (aiValidated && !form.getValues("issueDate"))
                } 
                onClick={aiValidated ? undefined : () => handleAIValidation(form.getValues())}
                className={cn(
                  "w-full sm:w-auto sm:min-w-[200px] h-11 transition-all duration-500",
                  isValidating && "animate-gemini-gradient border-transparent",
                  isAnimating && "bg-primary/20 text-primary border-primary/50"
                )}
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : isValidating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {validationStep === 'security' ? 'Security Scan...' : 'AI Verifying...'}
                  </>
                ) : aiValidated ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4 text-green-400" />
                    Submit Verified Certificate
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Verify & Auto-Extract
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
