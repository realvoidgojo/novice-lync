import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GraduationCap, CheckCircle, ArrowRight, ArrowLeft, Github, Users, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Browser } from '@capacitor/browser';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

const DOMAINS = [
  "AI/Machine Learning", "Cybersecurity", "Data Science & Analytics", 
  "Cloud Computing", "DevOps & SRE", "Robotics & Automation", 
  "Web Development", "Mobile Development", "IoT", 
  "Blockchain", "Mechanical Engineering", "Networking"
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({length: 10}, (_, i) => currentYear - 5 + i);

const GetStarted = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login } = useAuth();
  const { toast } = useToast();
  
  const [userType, setUserType] = useState<"student" | "staff" | "mentor" | null>(null);
  
  // Student Form State
  const [step, setStep] = useState(1);
  const [studentData, setStudentData] = useState({
    fullName: "",
    department: "",
    year: "",
    academicYearStart: "",
    academicYearEnd: "",
    primaryRole: "",
    interestedDomain: "",
    primarySkill: "",
    secondarySkills: "",
    githubUsername: "",
    githubVerified: false,
    email: "",
    password: "",
    confirmPassword: ""
  });

  // Staff Form State
  const [staffData, setStaffData] = useState({
    fullName: "",
    email: "",
    designation: "",
    password: "",
    confirmPassword: "",
    accessCode: ""
  });

  // Mentor Form State
  const [mentorData, setMentorData] = useState({
    fullName: "",
    email: "",
    department: "",
    designation: "",
    linkedinUrl: "",
    password: "",
    confirmPassword: ""
  });

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const codeProcessed = React.useRef(false);

  useEffect(() => {
    // Handle GitHub OAuth Redirect Back
    const handleUrlParams = (params: URLSearchParams) => {
      const code = params.get("code");
      if (code && !codeProcessed.current) {
        codeProcessed.current = true;
        // Restore state (check both session and local storage for compatibility)
        const savedType = sessionStorage.getItem("signupType") || localStorage.getItem("signupType");
        if (savedType === "student") {
          setUserType("student");
          const savedData = sessionStorage.getItem("signupStudentData") || localStorage.getItem("signupStudentData");
          if (savedData) {
            const data = JSON.parse(savedData);
            setStudentData(data);
            setStep(3); // Go to verification step
            processGithubCode(code, data.githubUsername);
          }
        }
        
        // Clean up
        sessionStorage.removeItem("signupType");
        sessionStorage.removeItem("signupStudentData");
        localStorage.removeItem("signupType");
        localStorage.removeItem("signupStudentData");
      }
    };

    // Web check
    handleUrlParams(searchParams);

    // Mobile deep link check
    if (Capacitor.isNativePlatform()) {
      const handler = App.addListener('appUrlOpen', async (data: any) => {
        const url = new URL(data.url);
        handleUrlParams(url.searchParams);
        await Browser.close();
      });

      return () => {
        handler.then(h => h.remove());
      };
    }
  }, []);

  const processGithubCode = async (code: string, expectedUsername: string) => {
    setIsLoading(true);
    try {
      const res = await api.post('/auth/github/verify', { 
        code, 
        expectedUsername,
        redirectUri: Capacitor.isNativePlatform() ? 'novicelync://oauth-callback' : window.location.origin
      });
      if (res.verified) {
        setStudentData(prev => ({ ...prev, githubVerified: true, avatar: res.avatarUrl }));
        toast({ title: "GitHub Verified!" });
        setStep(4);
      }
    } catch (err: any) {
      toast({
        title: "GitHub Verification Failed",
        description: err.message || "Could not verify username matches the GitHub account.",
        variant: "destructive"
      });
      setStudentData(prev => ({ ...prev, githubVerified: false }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleStudentInitVerify = async () => {
    if (!studentData.githubUsername) {
      toast({ title: "Please enter your GitHub Username first", variant: "destructive" });
      return;
    }
    
    // Save state before redirecting to github
    const storageData = JSON.stringify(studentData);
    sessionStorage.setItem("signupType", "student");
    sessionStorage.setItem("signupStudentData", storageData);
    localStorage.setItem("signupType", "student");
    localStorage.setItem("signupStudentData", storageData);

    const clientId = (import.meta as any).env.VITE_GITHUB_OAUTH_CLIENT_ID;
    const isMobile = Capacitor.isNativePlatform();
    const redirectUri = isMobile ? 'novicelync://oauth-callback' : window.location.origin;
    
    const url = `https://github.com/login/oauth/authorize?client_id=${clientId}&scope=read:user&redirect_uri=${encodeURIComponent(redirectUri)}`;
    
    if (isMobile) {
      await Browser.open({ url });
    } else {
      window.open(url, '_blank');
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (studentData.password !== studentData.confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/auth/register/student', studentData);
      login(response.token, response.user);
      toast({ title: "Registration complete! Welcome." });
      sessionStorage.removeItem("signupType");
      sessionStorage.removeItem("signupStudentData");
      navigate("/dashboard");
    } catch (err: any) {
      toast({ title: "Registration failed", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (staffData.password !== staffData.confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/auth/register/staff', staffData);
      login(response.token, response.user);
      toast({ title: "Staff account created successfully!" });
      navigate("/admin");
    } catch (err: any) {
      toast({ title: "Registration failed", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMentorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mentorData.password !== mentorData.confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/auth/register/mentor', mentorData);
      login(response.token, response.user);
      toast({ title: "Mentor registration submitted! Awaiting verification." });
      navigate("/mentor/dashboard");
    } catch (err: any) {
      toast({ title: "Registration failed", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  if (!userType) {
    return (
      <div className="min-h-screen flex flex-col items-center md:justify-center p-6 pt-12 md:pt-6 pb-12 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 -z-10" />
        <Link to="/" className="md:absolute top-8 md:left-8 flex items-center gap-2 mb-8 md:mb-0">
          <img src="/logo_title_dark.png" alt="Novice Lync" className="h-10 w-auto" />
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-lg mb-8 md:mb-12">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Welcome aboard!</h1>
          <p className="text-base md:text-lg text-muted-foreground px-4">To provide you with the best tailored experience, please select how you will be using Novice Lync.</p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl w-full">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <div 
              onClick={() => setUserType("student")}
              className="glass p-6 md:p-8 rounded-xl cursor-pointer hover:border-primary/50 transition-all text-center h-full flex flex-col items-center justify-center"
            >
              <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mb-6">
                <GraduationCap size={40} className="text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Student</h2>
              <p className="text-muted-foreground text-sm">Join to find teammates, display your projects, participate in hackathons, and expand your skills.</p>
            </div>
          </motion.div>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <div 
              onClick={() => setUserType("mentor")}
              className="glass p-6 md:p-8 rounded-xl cursor-pointer hover:border-primary/50 transition-all text-center h-full flex flex-col items-center justify-center"
            >
              <div className="w-20 h-20 bg-indigo-500/20 rounded-full flex items-center justify-center mb-6">
                <Users size={40} className="text-indigo-500" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Mentor</h2>
              <p className="text-muted-foreground text-sm">Join to guide students, review projects, share industry expertise, and help shape future talent.</p>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  const renderStudentWizard = () => {
    return (
      <div className="w-full max-w-lg mx-auto glass p-6 md:p-8 rounded-xl relative overflow-hidden">
        {/* Step Indicator */}
        <div className="flex justify-between items-center mb-8 relative">
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-border -translate-y-1/2 -z-10" />
          <div 
            className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 -z-10 transition-all duration-300"
            style={{ width: `${((step - 1) / 3) * 100}%` }}
          />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= i ? 'bg-primary text-primary-foreground' : 'bg-background border-2 border-border text-muted-foreground'}`}>
              {step > i ? <CheckCircle size={16} /> : i}
            </div>
          ))}
        </div>

        <form onSubmit={step === 4 ? handleStudentSubmit : (e) => { e.preventDefault(); nextStep(); }}>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="text-xl font-bold mb-2">Academic Info</h3>
                <div className="grid gap-2">
                  <Label>Full Name</Label>
                  <Input required value={studentData.fullName} onChange={e => setStudentData({...studentData, fullName: e.target.value})} placeholder="Jane Doe" className="bg-background/50" />
                </div>
                <div className="grid gap-2">
                  <Label>Department</Label>
                  <Input required value={studentData.department} onChange={e => setStudentData({...studentData, department: e.target.value})} placeholder="Computer Science" className="bg-background/50" />
                </div>
                <div className="grid gap-2">
                  <Label>Year level</Label>
                  <Select required value={studentData.year} onValueChange={v => setStudentData({...studentData, year: v})}>
                    <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select Year" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="I">Year I</SelectItem>
                      <SelectItem value="II">Year II</SelectItem>
                      <SelectItem value="III">Year III</SelectItem>
                      <SelectItem value="IV">Year IV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Batch Start</Label>
                    <Select required value={studentData.academicYearStart} onValueChange={v => setStudentData({...studentData, academicYearStart: v})}>
                      <SelectTrigger className="bg-background/50"><SelectValue placeholder="Start" /></SelectTrigger>
                      <SelectContent>
                        {YEARS.map(y => <SelectItem key={`start-${y}`} value={y.toString()}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Batch End</Label>
                    <Select required value={studentData.academicYearEnd} onValueChange={v => setStudentData({...studentData, academicYearEnd: v})}>
                      <SelectTrigger className="bg-background/50"><SelectValue placeholder="End" /></SelectTrigger>
                      <SelectContent>
                        {YEARS.map(y => <SelectItem key={`end-${y}`} value={y.toString()}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xl font-bold">Professional Profile</h3>
                  <span className="text-xs text-muted-foreground">(Optional)</span>
                </div>
                <div className="grid gap-2">
                  <Label>Primary Role</Label>
                  <Input value={studentData.primaryRole} onChange={e => setStudentData({...studentData, primaryRole: e.target.value})} placeholder="e.g. Frontend Dev, ML Researcher" className="bg-background/50" />
                </div>
                <div className="grid gap-2">
                  <Label>Interested Domain</Label>
                  <Select value={studentData.interestedDomain} onValueChange={v => setStudentData({...studentData, interestedDomain: v})}>
                    <SelectTrigger className="bg-background/50"><SelectValue placeholder="Choose a domain" /></SelectTrigger>
                    <SelectContent>
                      {DOMAINS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Primary Skill</Label>
                  <Input value={studentData.primarySkill} onChange={e => setStudentData({...studentData, primarySkill: e.target.value})} placeholder="e.g. React" className="bg-background/50" />
                </div>
                <div className="grid gap-2">
                  <Label>Secondary Skills (Comma Separated)</Label>
                  <Input value={studentData.secondarySkills} onChange={e => setStudentData({...studentData, secondarySkills: e.target.value})} placeholder="Tailwind, Python, Figma" className="bg-background/50" />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="text-xl font-bold mb-2">GitHub Verification</h3>
                <p className="text-sm text-muted-foreground mb-4">Link your GitHub to showcase your commits, verify your identity, and unlock project capabilities.</p>
                <div className="grid gap-2">
                  <Label>GitHub Username</Label>
                  <Input required value={studentData.githubUsername} onChange={e => setStudentData({...studentData, githubUsername: e.target.value})} placeholder="johndoe123" className="bg-background/50" disabled={studentData.githubVerified} />
                </div>
                
                {!studentData.githubVerified ? (
                  <Button type="button" variant="outline" className="w-full gap-2 mt-4 bg-background/50" onClick={handleStudentInitVerify} disabled={isLoading}>
                    <Github className="w-5 h-5" />
                    Verify with GitHub
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 mt-4 p-4 text-green-500 bg-green-500/10 rounded-lg border border-green-500/20">
                    <CheckCircle className="w-5 h-5" />
                    <span>Verified successfully</span>
                  </div>
                )}
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <h3 className="text-xl font-bold mb-2">Account Credentials</h3>
                <div className="grid gap-2">
                  <Label>Mail ID</Label>
                  <Input type="email" required value={studentData.email} onChange={e => setStudentData({...studentData, email: e.target.value})} placeholder="student@college.edu" className="bg-background/50" />
                </div>
                <div className="grid gap-2">
                  <Label>Password</Label>
                  <div className="relative">
                    <Input type={showPassword ? "text" : "password"} required value={studentData.password} onChange={e => setStudentData({...studentData, password: e.target.value})} className="bg-background/50" />
                    <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Confirm Password</Label>
                  <Input type={showPassword ? "text" : "password"} required value={studentData.confirmPassword} onChange={e => setStudentData({...studentData, confirmPassword: e.target.value})} className="bg-background/50" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between mt-8">
            <Button type="button" variant="outline" onClick={step === 1 ? () => setUserType(null) : prevStep}>
              <ArrowLeft className="mr-2 h-4 w-4" /> {step === 1 ? 'Back' : 'Previous'}
            </Button>
            
            {step < 4 ? (
              <Button type="submit" disabled={step === 3 && !studentData.githubVerified}>
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" disabled={isLoading} className="bg-gradient-to-r from-primary to-primary/80 hover:brightness-110">
                {isLoading ? "Submitting..." : "Complete Signup"}
              </Button>
            )}
          </div>
        </form>
      </div>
    );
  };

  const renderStaffForm = () => {
    return (
      <div className="w-full max-w-md mx-auto glass p-6 md:p-8 rounded-xl relative overflow-hidden">
        <h3 className="text-2xl font-bold mb-6 text-gradient-secondary">Staff Registration</h3>
        <form onSubmit={handleStaffSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label>Staff Name</Label>
            <Input required value={staffData.fullName} onChange={e => setStaffData({...staffData, fullName: e.target.value})} placeholder="Prof. Jane Doe" className="bg-background/50" />
          </div>
          <div className="grid gap-2">
            <Label>Staff Mail ID</Label>
            <Input type="email" required value={staffData.email} onChange={e => setStaffData({...staffData, email: e.target.value})} placeholder="jane@college.edu" className="bg-background/50" />
          </div>
          <div className="grid gap-2">
            <Label>Designation</Label>
            <Input required value={staffData.designation} onChange={e => setStaffData({...staffData, designation: e.target.value})} placeholder="Assistant Professor, HOD..." className="bg-background/50" />
          </div>
          <div className="grid gap-2">
            <Label>Access Code</Label>
            <Input required type="password" value={staffData.accessCode} onChange={e => setStaffData({...staffData, accessCode: e.target.value})} placeholder="Admin assigned code" className="bg-background/50" />
          </div>
          <div className="grid gap-2">
            <Label>Password</Label>
            <div className="relative">
              <Input type={showPassword ? "text" : "password"} required value={staffData.password} onChange={e => setStaffData({...staffData, password: e.target.value})} className="bg-background/50" />
              <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Confirm Password</Label>
            <Input type={showPassword ? "text" : "password"} required value={staffData.confirmPassword} onChange={e => setStaffData({...staffData, confirmPassword: e.target.value})} className="bg-background/50" />
          </div>

          <div className="flex justify-between mt-8 pt-4">
            <Button type="button" variant="outline" onClick={() => setUserType(null)}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Button type="submit" disabled={isLoading} className="bg-gradient-to-r from-secondary to-secondary/80 hover:brightness-110">
              {isLoading ? "Creating..." : "Create Account"}
            </Button>
          </div>
        </form>
      </div>
    );
  };

  const renderMentorForm = () => {
    return (
      <div className="w-full max-w-lg mx-auto glass p-6 md:p-8 rounded-xl relative overflow-hidden">
        <h3 className="text-2xl font-bold mb-6 text-indigo-500">Mentor Registration</h3>
        <form onSubmit={handleMentorSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Full Name</Label>
              <Input required value={mentorData.fullName} onChange={e => setMentorData({...mentorData, fullName: e.target.value})} placeholder="Dr. John Smith" className="bg-background/50" />
            </div>
            <div className="grid gap-2">
              <Label>Work Email</Label>
              <Input type="email" required value={mentorData.email} onChange={e => setMentorData({...mentorData, email: e.target.value})} placeholder="john.smith@company.com" className="bg-background/50" />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Department</Label>
            <Input required value={mentorData.department} onChange={e => setMentorData({...mentorData, department: e.target.value})} placeholder="Computer Science" className="bg-background/50" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Designation</Label>
              <Input required value={mentorData.designation} onChange={e => setMentorData({...mentorData, designation: e.target.value})} placeholder="Senior Engineer" className="bg-background/50" />
            </div>
            <div className="grid gap-2">
              <Label>LinkedIn URL</Label>
              <Input value={mentorData.linkedinUrl} onChange={e => setMentorData({...mentorData, linkedinUrl: e.target.value})} placeholder="linkedin.com/in/..." className="bg-background/50" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Password</Label>
              <div className="relative">
                <Input type={showPassword ? "text" : "password"} required value={mentorData.password} onChange={e => setMentorData({...mentorData, password: e.target.value})} className="bg-background/50" />
                <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Confirm Password</Label>
              <Input type={showPassword ? "text" : "password"} required value={mentorData.confirmPassword} onChange={e => setMentorData({...mentorData, confirmPassword: e.target.value})} className="bg-background/50" />
            </div>
          </div>

          <div className="flex justify-between mt-8 pt-4">
            <Button type="button" variant="outline" onClick={() => setUserType(null)}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Button type="submit" disabled={isLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              {isLoading ? "Submitting..." : "Register as Mentor"}
            </Button>
          </div>
        </form>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col relative w-full pt-20 pb-12">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 -z-10" />
      <Link to="/" className="absolute top-8 left-8 hidden md:flex items-center gap-2">
        <img src="/logo_title_dark.png" alt="Novice Lync" className="h-10 w-auto" />
      </Link>
      <div className="w-full flex items-center justify-center px-4">
        {userType === "student" ? renderStudentWizard() : 
         userType === "staff" ? renderStaffForm() : renderMentorForm()}
      </div>
    </div>
  );
};

export default GetStarted;
