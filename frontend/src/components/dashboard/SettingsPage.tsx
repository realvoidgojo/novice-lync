import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Palette,
  BellRing,
  UserRoundCog,
  Shield,
  Globe,
  Settings,
  HardDrive,
  GraduationCap,
  MessageSquareQuote,
  BadgeAlert,
  Github
} from "lucide-react";
import ThemeSelector from "./ThemeSelector";
import { useAuth } from "@/contexts/AuthContext";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, ExternalLink, RefreshCw, Search } from "lucide-react";

const DOMAINS = [
  "AI/Machine Learning", "Cybersecurity", "Data Science & Analytics", 
  "Cloud Computing", "DevOps & SRE", "Robotics & Automation", 
  "Web Development", "Mobile Development", "IoT", 
  "Blockchain", "Mechanical Engineering", "Networking"
];

const SettingsPage = () => {
  const { user, login } = useAuth();
  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [major, setMajor] = useState(user?.primarySkill || "Computer Science");
  const [university, setUniversity] = useState(user?.department || "University");
  const [role, setRole] = useState(user?.primaryRole || "");
  const [domain, setDomain] = useState(user?.interestedDomain || "");
  const [secondarySkills, setSecondarySkills] = useState(user?.secondarySkills?.join(', ') || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [dataPreferences, setDataPreferences] = useState({
    shareActivity: true,
    shareProfile: true,
    allowAnalytics: true,
  });

  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [githubConnected, setGithubConnected] = useState(!!user?.githubInstallationId);
  const [githubUsername, setGithubUsername] = useState(user?.githubUsername || "");
  const [manualUsernameInput, setManualUsernameInput] = useState("");
  const [isManualSyncOpen, setIsManualSyncOpen] = useState(false);

  // Keep githubConnected in sync with user context (e.g. if uninstalled from GitHub repo and user switches tabs back causing a React Query refetch)
  React.useEffect(() => {
    setGithubConnected(!!user?.githubInstallationId);
  }, [user?.githubInstallationId]);

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isGithubConnected = params.get("github_connected");
    const installationId = params.get("installation_id");
    const githubError = params.get("github_error");

    if (isGithubConnected === "true" && installationId) {
      // Save installation ID to database
      api.post("/github/installation", { installationId })
        .then(() => {
          toast.success("GitHub repository successfully connected!");
          setGithubConnected(true);
          // clean URL
          navigate("/dashboard/settings", { replace: true });
        })
        .catch(() => {
          toast.error("Failed to save GitHub installation.");
        });
    } else if (githubError) {
      toast.error(`GitHub Connection Failed: ${githubError}`);
      navigate("/dashboard/settings", { replace: true });
    }

    // Handle GitHub User Verification Code
    const code = params.get("code");
    const isVerifying = sessionStorage.getItem("github_verifying") === "true";
    
    if (code && isVerifying) {
      sessionStorage.removeItem("github_verifying");
      toast("Finalizing GitHub verification...");
      
      api.post("/users/verify-github", { code })
        .then((res: any) => {
          toast.success(res.message || "GitHub account verified!");
          setGithubUsername(res.githubUsername);
          // Invalidate user query to refresh context
          queryClient.invalidateQueries({ queryKey: Array.from(['auth', 'me']) });
          navigate("/dashboard/settings", { replace: true });
        })
        .catch((err: any) => {
          toast.error(err.response?.data?.error || "Failed to verify GitHub account");
          navigate("/dashboard/settings", { replace: true });
        });
    }
  }, [location, navigate, queryClient]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => api.patch("/users/profile", data),
    onSuccess: (updatedUser) => {
      toast.success("Profile settings saved successfully");
      // Update local auth state if possible, though updateProfile might need to return a token or we refresh me
    }
  });

  const handleSaveProfile = async () => {
    updateProfileMutation.mutate({
      fullName: name,
      primarySkill: major,
      department: university,
      primaryRole: role,
      interestedDomain: domain,
      secondarySkills: secondarySkills,
      bio
    });
  };

  const handleInitiateGithubVerify = () => {
    const clientId = (import.meta as any).env.VITE_GITHUB_OAUTH_CLIENT_ID;
    if (!clientId) {
      toast.error("GitHub Client ID not configured");
      return;
    }
    
    sessionStorage.setItem("github_verifying", "true");
    const state = `${window.location.origin}|/dashboard/settings`;
    window.location.href = `https://github.com/login/oauth/authorize?client_id=${clientId}&state=${encodeURIComponent(state)}&scope=read:user`;
  };

  const updatePasswordMutation = useMutation({
    mutationFn: (data: any) => api.post("/users/change-password", data),
    onSuccess: () => {
      toast.success("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to update password");
    }
  });

  const handleUpdatePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    updatePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const handleSaveNotifications = () => {
    toast.success("Notification preferences updated");
  };

  const handleSavePrivacy = () => {
    toast.success("Privacy settings updated");
  };

  const [isDisconnectDialogOpen, setIsDisconnectDialogOpen] = useState(false);

  const handleDisconnectGithub = async () => {
    try {
      await api.delete("/github/installation");
      toast.success("GitHub disconnected successfully");
      setGithubConnected(false);
      setIsDisconnectDialogOpen(false);
      // Invalidate the auth query so the context updates
      queryClient.invalidateQueries({ queryKey: Array.from(['auth', 'me']) });
    } catch (error) {
      toast.error("Failed to disconnect GitHub");
    }
  };

  const handleSyncGithub = async (manualUsername?: string) => {
    try {
      const url = manualUsername
        ? `/github/sync?username=${encodeURIComponent(manualUsername)}`
        : "/github/sync";

      const response = await api.get(url);

      if (response.success === false) {
        toast.error(response.message);
        setGithubConnected(false);
        queryClient.invalidateQueries({ queryKey: Array.from(['auth', 'me']) });
        return;
      }

      toast.success(response.message || "GitHub App connection verified and synced!");
      setGithubConnected(true);
      if (manualUsername) {
        setGithubUsername(manualUsername);
        setIsManualSyncOpen(false);
      }
      queryClient.invalidateQueries({ queryKey: Array.from(['auth', 'me']) });
    } catch (error: any) {
      const message = error.response?.data?.message || "Failed to sync GitHub App";
      toast.error(message);
      // If the backend says no installation found or it was uninstalled (404), 
      // the backend has cleared the DB already. We refresh local state.
      if (error.response?.status === 404) {
        setGithubConnected(false);
        queryClient.invalidateQueries({ queryKey: Array.from(['auth', 'me']) });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <GraduationCap size={28} className="text-primary" />
      </div>

      <p className="text-muted-foreground">
        Manage your account settings and preferences.
      </p>

      <Separator className="my-6" />

      <Tabs defaultValue="account" className="w-full">
        <TabsList className="grid grid-cols-5 w-full max-w-3xl mb-8">
          <TabsTrigger value="account" className="flex items-center gap-2">
            <UserRoundCog size={16} />
            <span className="hidden sm:inline">Account</span>
          </TabsTrigger>
          <TabsTrigger value="appearance" className="flex items-center gap-2">
            <Palette size={16} />
            <span className="hidden sm:inline">Appearance</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <BellRing size={16} />
            <span className="hidden sm:inline">Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="privacy" className="flex items-center gap-2">
            <Shield size={16} />
            <span className="hidden sm:inline">Privacy</span>
          </TabsTrigger>
          <TabsTrigger value="integrations" className="flex items-center gap-2">
            <Github size={16} />
            <span className="hidden sm:inline">Integrations</span>
          </TabsTrigger>
          <TabsTrigger value="advanced" className="flex items-center gap-2">
            <Settings size={16} />
            <span className="hidden sm:inline">Advanced</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="space-y-4">
          {!githubUsername && new URLSearchParams(location.search).get("setup") === "true" && (
            <Card className="border-primary/50 shadow-md bg-primary/5 mb-6 animate-in slide-in-from-top-4 fade-in duration-500">
              <CardContent className="flex flex-col items-center justify-center p-10 text-center space-y-4">
                <div className="bg-background shadow-inner shadow-primary/20 p-4 rounded-full border border-primary/20">
                  <Github size={48} className="text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Your public profile is almost ready</h2>
                <p className="text-muted-foreground max-w-md">
                  Connect your GitHub account to claim your unique /@username link and unlock your developer profile.
                </p>
                <Button onClick={handleInitiateGithubVerify} className="mt-4 gap-2 h-12 px-8 shadow-xl shadow-primary/30 font-bold bg-primary hover:bg-primary/90 text-white rounded-xl transition-all hover:scale-105 active:scale-95">
                  <RefreshCw size={18} />
                  Connect GitHub
                </Button>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your account details and personal information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="github-username">GitHub Username</Label>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <Input id="github-username" value={githubUsername} readOnly className="bg-muted flex-1" placeholder="Not linked" />
                      {!githubUsername && (
                        <Button type="button" variant="outline" size="sm" onClick={handleInitiateGithubVerify} className="shrink-0 gap-2">
                          <RefreshCw className="w-3.5 h-3.5" />
                          Link Account
                        </Button>
                      )}
                    </div>
                    {githubUsername && (
                      <p className="text-[10px] text-muted-foreground italic flex items-center gap-1">
                        <Github size={10} /> GitHub identity is locked once linked. Contact support to change.
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="major">Primary Skill</Label>
                  <Input id="major" value={major} onChange={(e) => setMajor(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="university">Department</Label>
                  <Input id="university" value={university} onChange={(e) => setUniversity(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Primary Role</Label>
                  <Input id="role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Student, Mentor" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="domain">Interested Domain</Label>
                  <Select value={domain} onValueChange={(v) => setDomain(v)}>
                    <SelectTrigger id="domain">
                      <SelectValue placeholder="Select a domain" />
                    </SelectTrigger>
                    <SelectContent>
                      {DOMAINS.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondary-skills">Secondary Skills</Label>
                  <Input id="secondary-skills" value={secondarySkills} onChange={(e) => setSecondarySkills(e.target.value)} placeholder="Comma separated, e.g. React, Node.js" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="bio">Bio</Label>
                  <span className="text-[10px] text-muted-foreground">{bio.length}/500</span>
                </div>
                <Textarea 
                  id="bio" 
                  value={bio} 
                  onChange={(e) => setBio(e.target.value.slice(0, 500))} 
                  placeholder="Tell us about yourself, your goals, and what you're passionate about..."
                  className="min-h-[120px] resize-none focus-visible:ring-primary/30"
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={handleSaveProfile}>Save Changes</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Security</CardTitle>
              <CardDescription>
                Manage your password and account security options.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current Password</Label>
                <Input id="current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={handleUpdatePassword}>Update Password</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Theme Settings</CardTitle>
              <CardDescription>
                Customize the appearance of your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <ThemeSelector />

              <Separator className="my-4" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="dense-mode">Compact Mode</Label>
                    <p className="text-sm text-muted-foreground">
                      Reduce spacing and padding for a denser interface
                    </p>
                  </div>
                  <Switch id="dense-mode" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="animations">Interface Animations</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable or disable UI animations and transitions
                    </p>
                  </div>
                  <Switch id="animations" defaultChecked />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="font-size">Font Size</Label>
                  <Select defaultValue="medium">
                    <SelectTrigger id="font-size">
                      <SelectValue placeholder="Select font size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={() => toast.success("Appearance settings saved")}>
                Save Preferences
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Configure how and when you receive notifications.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notifications-enabled">Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable or disable all notifications
                  </p>
                </div>
                <Switch
                  id="notifications-enabled"
                  checked={notificationsEnabled}
                  onCheckedChange={setNotificationsEnabled}
                  defaultChecked
                />
              </div>

              <Separator className="my-4" />

              <div className="space-y-4">
                <h3 className="text-lg font-medium">Notification Channels</h3>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="email-notifications">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications via email
                    </p>
                  </div>
                  <Switch
                    id="email-notifications"
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                    disabled={!notificationsEnabled}
                    defaultChecked
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="browser-notifications">Browser Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive push notifications in your browser
                    </p>
                  </div>
                  <Switch
                    id="browser-notifications"
                    disabled={!notificationsEnabled}
                    defaultChecked
                  />
                </div>
              </div>

              <Separator className="my-4" />

              <div className="space-y-4">
                <h3 className="text-lg font-medium">Notification Types</h3>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquareQuote size={18} />
                      <span>Team Messages</span>
                    </div>
                    <Switch id="team-messages" disabled={!notificationsEnabled} defaultChecked />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BadgeAlert size={18} />
                      <span>Project Updates</span>
                    </div>
                    <Switch id="project-updates" disabled={!notificationsEnabled} defaultChecked />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GraduationCap size={18} />
                      <span>Event Reminders</span>
                    </div>
                    <Switch id="event-reminders" disabled={!notificationsEnabled} defaultChecked />
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveNotifications}>Save Notification Settings</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Privacy and Data</CardTitle>
              <CardDescription>
                Manage your privacy settings and data sharing preferences.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="share-activity">Activity Sharing</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow others to see your activity and project contributions
                    </p>
                  </div>
                  <Switch
                    id="share-activity"
                    checked={dataPreferences.shareActivity}
                    onCheckedChange={(checked) => setDataPreferences({ ...dataPreferences, shareActivity: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="share-profile">Profile Visibility</Label>
                    <p className="text-sm text-muted-foreground">
                      Make your profile discoverable to other students
                    </p>
                  </div>
                  <Switch
                    id="share-profile"
                    checked={dataPreferences.shareProfile}
                    onCheckedChange={(checked) => setDataPreferences({ ...dataPreferences, shareProfile: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="allow-analytics">Analytics and Improvements</Label>
                    <p className="text-sm text-muted-foreground">
                      Help improve the platform by sharing usage data
                    </p>
                  </div>
                  <Switch
                    id="allow-analytics"
                    checked={dataPreferences.allowAnalytics}
                    onCheckedChange={(checked) => setDataPreferences({ ...dataPreferences, allowAnalytics: checked })}
                  />
                </div>
              </div>

              <Separator className="my-4" />

              <div className="space-y-2">
                <h3 className="text-lg font-medium">Data Management</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Control your personal data stored on the platform
                </p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button variant="outline" className="flex items-center gap-2">
                    <HardDrive size={16} />
                    Download My Data
                  </Button>
                  <Button variant="outline" className="flex items-center gap-2 text-destructive hover:text-destructive">
                    <Shield size={16} />
                    Delete Account
                  </Button>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSavePrivacy}>Save Privacy Settings</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-4">
          <Card className="border-none shadow-2xl bg-gradient-to-br from-card/80 to-card/30 backdrop-blur-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <Github size={120} />
            </div>

            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Github className="text-primary" />
                    GitHub Integration
                  </CardTitle>
                  <CardDescription>
                    Connect your GitHub account to sync project metrics and activity.
                  </CardDescription>
                </div>
                {githubConnected ? (
                  <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 px-3 py-1 gap-1.5 animate-pulse-slow">
                    <CheckCircle2 size={12} />
                    Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-muted text-muted-foreground border-muted-foreground/20 px-3 py-1 gap-1.5">
                    <XCircle size={12} />
                    Not Connected
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-6 rounded-2xl border border-muted/30 bg-background/40 backdrop-blur-md">
                <div className="space-y-3 max-w-lg">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2.5 rounded-xl border border-primary/20">
                      <Github size={32} className="text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg leading-none">Novice Lync Project Validator</h3>
                      <p className="text-xs text-muted-foreground mt-1">Official GitHub App Integration</p>
                    </div>
                  </div>

                  <p className="text-sm text-foreground/80 leading-relaxed">
                    {githubConnected
                      ? "Your account is fully synced. We are fetching your commits, branches, and repository activity to track your progress."
                      : "Authorize our GitHub App to automatically verify your project work and calculate your Integrity Score."}
                  </p>

                  {githubConnected && (
                    <div className="flex flex-col gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                      <p className="text-[10px] text-primary/80 font-semibold uppercase tracking-wider">Security Notice</p>
                      <p className="text-[11px] text-muted-foreground leading-snug italic">
                        Disconnecting here only removes local access. To fully revoke all permissions, visit your <a href="https://github.com/settings/installations" target="_blank" rel="noreferrer" className="underline hover:text-primary transition-colors inline-flex items-center gap-0.5">GitHub account settings <ExternalLink size={10} /></a>.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 w-full md:w-auto shrink-0">
                  {githubConnected ? (
                    <>
                      <Button variant="outline" onClick={() => handleSyncGithub()} className="h-11 px-6 gap-2 border-muted hover:bg-muted/50 transition-all font-semibold">
                        <RefreshCw size={16} />
                        Verify & Sync
                      </Button>

                      <AlertDialog open={isDisconnectDialogOpen} onOpenChange={setIsDisconnectDialogOpen}>
                        <Button variant="destructive" className="h-11 px-6 shadow-lg shadow-destructive/20 font-semibold" onClick={() => setIsDisconnectDialogOpen(true)}>
                          Disconnect Account
                        </Button>
                        <AlertDialogContent className="max-w-md">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Disconnect GitHub?</AlertDialogTitle>
                            <AlertDialogDescription className="space-y-3">
                              <p>This will remove the link between Novice Lync and your GitHub account. <strong>Your project metrics and commit history will no longer be synced.</strong></p>
                              <p className="text-xs italic bg-muted p-2 rounded border">Note: This does not uninstall the app on GitHub. You must do that manually in your GitHub settings if you want to fully revoke access.</p>
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="h-10 px-6">Cancel</AlertDialogCancel>
                            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90 h-10 px-6 shadow-lg shadow-destructive/20 font-semibold" onClick={handleDisconnectGithub}>
                              Yes, Disconnect
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  ) : (
                    <>
                      <Button onClick={() => {
                        window.open("https://github.com/apps/novice-lync-project-validator/installations/new", "_blank");
                      }} className="h-12 px-8 shadow-xl shadow-primary/30 font-bold bg-primary hover:bg-primary/90 text-white rounded-xl transition-all hover:scale-105 active:scale-95">
                        Connect GitHub
                      </Button>

                      <Dialog open={isManualSyncOpen} onOpenChange={setIsManualSyncOpen}>
                        <Button variant="ghost" className="h-10 text-xs text-muted-foreground hover:text-primary flex items-center gap-2" onClick={() => {
                          setManualUsernameInput(githubUsername);
                          setIsManualSyncOpen(true);
                        }}>
                          <RefreshCw size={14} />
                          Check for existing installation
                        </Button>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Find Existing Installation</DialogTitle>
                            <DialogDescription>
                              Search for an existing GitHub App installation linked to your verified account.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="py-4 space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="manual-github-username">GitHub Username</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
                                <Input
                                  id="manual-github-username"
                                  value={manualUsernameInput}
                                  readOnly
                                  className="pl-8 bg-muted cursor-not-allowed"
                                />
                              </div>
                            </div>
                            <div className="bg-muted p-3 rounded-lg flex gap-3 items-start">
                              <Search size={16} className="text-primary mt-0.5 shrink-0" />
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                We will scan for the **Novice Lync Project Validator** app installed on this account.
                              </p>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setIsManualSyncOpen(false)}>Cancel</Button>
                            <Button onClick={() => handleSyncGithub(manualUsernameInput)} disabled={!manualUsernameInput}>
                              Link Account
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Advanced Settings</CardTitle>
              <CardDescription>
                Configure technical aspects of your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select defaultValue="en">
                  <SelectTrigger id="language">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                    <SelectItem value="zh">Chinese</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select defaultValue="utc-5">
                  <SelectTrigger id="timezone">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="utc-8">Pacific Time (UTC-8)</SelectItem>
                    <SelectItem value="utc-7">Mountain Time (UTC-7)</SelectItem>
                    <SelectItem value="utc-6">Central Time (UTC-6)</SelectItem>
                    <SelectItem value="utc-5">Eastern Time (UTC-5)</SelectItem>
                    <SelectItem value="utc+0">UTC</SelectItem>
                    <SelectItem value="utc+1">Central European Time (UTC+1)</SelectItem>
                    <SelectItem value="utc+8">China Standard Time (UTC+8)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator className="my-4" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="beta-features">Beta Features</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable experimental features
                    </p>
                  </div>
                  <Switch id="beta-features" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="keyboard-shortcuts">Keyboard Shortcuts</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable keyboard shortcuts for faster navigation
                    </p>
                  </div>
                  <Switch id="keyboard-shortcuts" defaultChecked />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session-timeout">Session Timeout</Label>
                  <Select defaultValue="60">
                    <SelectTrigger id="session-timeout">
                      <SelectValue placeholder="Select timeout duration" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                      <SelectItem value="240">4 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={() => toast.success("Advanced settings saved")}>
                Save Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
