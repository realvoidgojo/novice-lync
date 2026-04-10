import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

const SettingsPage = () => {
  const { user, login } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [major, setMajor] = useState(user?.primarySkill || "Computer Science");
  const [university, setUniversity] = useState(user?.location || "University");
  const [bio, setBio] = useState("");
  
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
  }, [location, navigate]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => api.patch("/users/profile", data),
    onSuccess: (updatedUser) => {
      toast.success("Profile settings saved successfully");
      // Update local auth state if possible, though updateProfile might need to return a token or we refresh me
    }
  });

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({
      name,
      primarySkill: major,
      location: university
    });
  };
  
  const handleSaveNotifications = () => {
    toast.success("Notification preferences updated");
  };
  
  const handleSavePrivacy = () => {
    toast.success("Privacy settings updated");
  };

  const handleDisconnectGithub = async () => {
    try {
      await api.delete("/github/installation");
      toast.success("GitHub disconnected successfully");
      setGithubConnected(false);
      // Invalidate the auth query so the context updates
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    } catch (error) {
      toast.error("Failed to disconnect GitHub");
    }
  };

  const handleSyncGithub = async () => {
    try {
      await api.get("/github/sync");
      toast.success("GitHub App synced successfully!");
      setGithubConnected(true);
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to sync GitHub App");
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
                  <Label htmlFor="major">Major</Label>
                  <Input id="major" value={major} onChange={(e) => setMajor(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="university">University</Label>
                  <Input id="university" value={university} onChange={(e) => setUniversity(e.target.value)} />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Input id="bio" value={bio} onChange={(e) => setBio(e.target.value)} />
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
                <Input id="current-password" type="password" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input id="new-password" type="password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input id="confirm-password" type="password" />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline">Enable 2FA</Button>
              <Button>Update Password</Button>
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
                    onCheckedChange={(checked) => setDataPreferences({...dataPreferences, shareActivity: checked})}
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
                    onCheckedChange={(checked) => setDataPreferences({...dataPreferences, shareProfile: checked})}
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
                    onCheckedChange={(checked) => setDataPreferences({...dataPreferences, allowAnalytics: checked})}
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
          <Card>
            <CardHeader>
              <CardTitle>Connected Applications</CardTitle>
              <CardDescription>
                Connect external applications to enhance your Novice Lync experience.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="bg-muted p-2 rounded-full">
                    <Github size={32} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">GitHub</h3>
                    <p className="text-sm text-muted-foreground">
                      {githubConnected 
                        ? "Your account is connected. We can pull insights from your repositories." 
                        : "Connect your GitHub to verify your projects and get an Integrity Score."}
                    </p>
                  </div>
                </div>
                <div>
                  {githubConnected ? (
                    <div className="flex items-center gap-2">
                       <Button variant="outline" className="text-green-500 border-green-500 cursor-default hover:bg-transparent">
                        Connected
                      </Button>
                      <Button variant="destructive" onClick={handleDisconnectGithub}>
                        Disconnect
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                       <Button variant="outline" onClick={handleSyncGithub}>
                        Verify Connection
                      </Button>
                      <Button onClick={() => {
                        // Redirect to the GitHub App installation page in a new tab
                        window.open("https://github.com/apps/novice-lync-project-validator/installations/new", "_blank"); 
                      }}>
                        Connect GitHub
                      </Button>
                    </div>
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
