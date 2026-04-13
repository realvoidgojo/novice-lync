import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff } from "lucide-react";

const AuthForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();
  
  const isRegister = searchParams.get("register") === "true";
  const [isLoading, setIsLoading] = useState(false);
  const [loginType, setLoginType] = useState<"student" | "staff">("student");
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Extended fields for registration
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [primarySkill, setPrimarySkill] = useState('');
  const [skills, setSkills] = useState('');
  const [githubUsername, setGithubUsername] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      if (isRegister) {
        const response = await api.post('/auth/register', { 
          email, 
          password, 
          role: loginType === 'staff' ? 'INSTITUTION' : 'STUDENT',
          name,
          location,
          primarySkill,
          skills,
          githubUsername
        });
        login(response.token, response.user);
        toast({ title: 'Registration successful!' });
        navigate(loginType === 'staff' ? '/admin' : '/dashboard');
      } else {
        const response = await api.post('/auth/login', { email, password });
        
        const userRole = response.user.role;
        
        // Enforce tab restrictions
        if (loginType === 'student' && userRole !== 'STUDENT') {
          throw new Error('Please use the Staff tab for admin and mentor accounts.');
        }
        
        if (loginType === 'staff' && userRole === 'STUDENT') {
          throw new Error('Please use the Student tab for student accounts.');
        }

        login(response.token, response.user);
        toast({ title: 'Login successful!' });
        navigate(userRole === 'INSTITUTION' ? '/admin' : '/dashboard');
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Authentication failed',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">
          {isRegister ? "Create an account" : "Login"}
        </CardTitle>
        <CardDescription>
          {isRegister
            ? "Choose your account type and enter your details"
            : "Select your account type and login"}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4">
          <Tabs value={loginType} onValueChange={(value) => setLoginType(value as "student" | "staff")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="student">Student</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
            </TabsList>
            
            <TabsContent value="student" className="space-y-4 mt-4">
              {isRegister && (
                <div className="grid gap-2">
                  <Label htmlFor="student-name">Full Name</Label>
                  <Input 
                    id="student-name" 
                    placeholder="John Doe" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="student-email">Email</Label>
                <Input 
                  id="student-email" 
                  type="email" 
                  placeholder="student@university.edu" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="student-password">Password</Label>
                <div className="relative">
                  <Input 
                    id="student-password" 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>

              {isRegister && (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="student-location">Location (Optional)</Label>
                    <Input 
                      id="student-location" 
                      placeholder="City, Country" 
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="student-primary-skill">Primary Skill (Optional)</Label>
                    <Input 
                      id="student-primary-skill" 
                      placeholder="e.g. React, Python, UI Design" 
                      value={primarySkill}
                      onChange={(e) => setPrimarySkill(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="student-skills">Other Skills (Optional)</Label>
                    <Input 
                      id="student-skills" 
                      placeholder="Comma-separated (e.g. Node.js, SQL, AWS)" 
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="student-github">GitHub Username (Optional)</Label>
                    <Input 
                      id="student-github" 
                      placeholder="johndoe123" 
                      value={githubUsername}
                      onChange={(e) => setGithubUsername(e.target.value)}
                    />
                  </div>
                </>
              )}
            </TabsContent>
            
            <TabsContent value="staff" className="space-y-4 mt-4">
              {isRegister && (
                <div className="grid gap-2">
                  <Label htmlFor="staff-name">Staff / Organization Name</Label>
                  <Input 
                    id="staff-name" 
                    placeholder="Jane Doe or XYZ Corp" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="staff-email">Staff Email</Label>
                <Input 
                  id="staff-email" 
                  type="email" 
                  placeholder="staff@university.edu" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="staff-password">Password</Label>
                <div className="relative">
                  <Input 
                    id="staff-password" 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full" 
            type="submit"
            disabled={isLoading}
          >
            {isLoading ? "Loading ..." : isRegister ? "Create Account" : `Login as ${loginType === "staff" ? "Staff" : "Student"}`}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default AuthForm;
