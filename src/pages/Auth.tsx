
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthForm from "@/components/auth/AuthForm";
import { GraduationCap } from "lucide-react";

// Custom event handlers for login success
const handleLoginSuccess = () => {
  localStorage.setItem("isLoggedIn", "true");
  localStorage.setItem("userType", "student");
  window.location.href = "/dashboard";
};

const handleAdminLoginSuccess = () => {
  localStorage.setItem("isLoggedIn", "true");
  localStorage.setItem("userType", "admin");
  window.location.href = "/admin";
};

// Add event listeners for the custom login events
document.addEventListener("login-success", handleLoginSuccess);
document.addEventListener("admin-login-success", handleAdminLoginSuccess);

const Auth = () => {
  const navigate = useNavigate();
  
  // Check if already logged in
  useEffect(() => {
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    const userType = localStorage.getItem("userType");
    
    if (isLoggedIn) {
      if (userType === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    }
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="py-4 px-6 flex items-center">
        <Link to="/" className="flex items-center gap-2">
          <GraduationCap size={24} className="text-primary" />
          <span className="text-lg font-bold tracking-tight text-gradient-primary">
            Novice Lync
          </span>
        </Link>
      </header>
      
      <main className="flex flex-1">
        <div className="hidden lg:block w-1/2 relative bg-card">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-secondary/10"></div>
          <div className="absolute inset-0 flex items-center justify-center p-12">
            <div className="max-w-md text-center">
              <h1 className="text-3xl font-bold mb-6 text-gradient-primary">
                Connect with College Students Worldwide
              </h1>
              <p className="text-muted-foreground mb-8">
                Find project partners, form teams for hackathons, and showcase your skills to peers and institutions.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { number: "10,000+", label: "Students" },
                  { number: "500+", label: "Colleges" },
                  { number: "2,000+", label: "Projects" },
                  { number: "350+", label: "Events" },
                ].map((stat, index) => (
                  <div key={index} className="glass p-4 rounded-lg">
                    <div className="text-2xl font-bold text-primary">{stat.number}</div>
                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </div>
              <div className="glass p-6 rounded-lg text-left">
                <h3 className="text-lg font-semibold mb-3">Why Join Novice Lync?</h3>
                <ul className="space-y-2">
                  {[
                    "Find teammates with complementary skills",
                    "Discover hackathons and events",
                    "Get AI-powered recommendations",
                    "Track and showcase your progress",
                  ].map((item, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-primary mr-2">✓</span>
                      <span className="text-sm">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
        
        <div className="w-full lg:w-1/2 flex items-center justify-center">
          <div className="w-full max-w-md p-8">
            <AuthForm />
            
            {/* For demo purposes - temporary login buttons */}
            <div className="mt-4 text-center space-y-2">
              <button 
                onClick={handleLoginSuccess}
                className="block w-full text-sm text-primary hover:underline"
              >
                Demo Student Login
              </button>
              <button 
                onClick={handleAdminLoginSuccess}
                className="block w-full text-sm text-secondary hover:underline"
              >
                Demo Admin Login
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Auth;
