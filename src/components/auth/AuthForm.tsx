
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
import { useSearchParams } from "react-router-dom";

const AuthForm = () => {
  const [searchParams] = useSearchParams();
  const isRegister = searchParams.get("register") === "true";
  const [isLoading, setIsLoading] = useState(false);
  const [loginType, setLoginType] = useState<"student" | "admin">("student");

  const handleSubmit = async (event: React.FormEvent, userType: "student" | "admin") => {
    event.preventDefault();
    setIsLoading(true);

    // Simulate authentication process
    setTimeout(() => {
      if (userType === "admin") {
        // Store admin login state
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("userType", "admin");
        document.dispatchEvent(new Event("admin-login-success"));
      } else {
        // Store student login state
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("userType", "student");
        document.dispatchEvent(new Event("login-success"));
      }
      setIsLoading(false);
    }, 1500);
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
      <CardContent className="grid gap-4">
        <Tabs value={loginType} onValueChange={(value) => setLoginType(value as "student" | "admin")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="student">Student</TabsTrigger>
            <TabsTrigger value="admin">Admin</TabsTrigger>
          </TabsList>
          
          <TabsContent value="student" className="space-y-4 mt-4">
            <div className="grid gap-2">
              <Label htmlFor="student-email">Email</Label>
              <Input id="student-email" type="email" placeholder="student@university.edu" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="student-password">Password</Label>
              <Input id="student-password" type="password" />
            </div>
          </TabsContent>
          
          <TabsContent value="admin" className="space-y-4 mt-4">
            <div className="grid gap-2">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input id="admin-email" type="email" placeholder="admin@university.edu" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input id="admin-password" type="password" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="institution">Institution</Label>
              <Input id="institution" type="text" placeholder="University Name" />
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter>
        <Button 
          className="w-full" 
          onClick={(e) => handleSubmit(e, loginType)} 
          disabled={isLoading}
        >
          {isLoading ? "Loading ..." : isRegister ? "Create Account" : `Login as ${loginType === "admin" ? "Admin" : "Student"}`}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default AuthForm;
