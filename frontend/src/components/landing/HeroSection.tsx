
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  Users, 
  Sparkles, 
  LightbulbIcon, 
  Rocket, 
  GraduationCap,
  Code,
  Trophy 
} from "lucide-react";

const HeroSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [backendStatus, setBackendStatus] = useState<string | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const checkBackendStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const backendUrl = import.meta.env.VITE_BACKEND || 'http://localhost:5000';
      const response = await fetch(backendUrl);
      const data = await response.json();
      
      if (response.ok) {
        setBackendStatus(data.message || '200 OK - Backend is active');
      } else {
        setBackendStatus(`${response.status} - ${response.statusText}`);
      }
    } catch (error) {
      setBackendStatus('Error: Could not connect to backend');
    } finally {
      setIsLoadingStatus(false);
    }
  };

  const floatingIcons = [
    { icon: <Users size={24} />, top: "10%", left: "10%", delay: "0s" },
    { icon: <Sparkles size={24} />, top: "20%", right: "15%", delay: "0.5s" },
    { icon: <LightbulbIcon size={24} />, bottom: "30%", left: "20%", delay: "1s" },
    { icon: <Rocket size={24} />, bottom: "20%", right: "10%", delay: "1.5s" },
    { icon: <GraduationCap size={24} />, top: "60%", left: "15%", delay: "2s" },
    { icon: <Code size={24} />, top: "40%", right: "20%", delay: "2.5s" },
    { icon: <Trophy size={24} />, bottom: "10%", left: "40%", delay: "3s" },
  ];

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-24 pb-20">
      {/* Particle animation background */}
      <div className="absolute inset-0 overflow-hidden z-0">
        {floatingIcons.map((item, index) => (
          <div
            key={index}
            className="absolute text-primary/20 animate-float"
            style={{
              top: item.top,
              left: item.left,
              right: item.right,
              bottom: item.bottom,
              animationDelay: item.delay,
            }}
          >
            {item.icon}
          </div>
        ))}
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          <div
            className={`${
              isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform -translate-y-8"
            } transition-all duration-1000 ease-out space-y-4`}
          >
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight glow">
              Connect, Collaborate & <span className="text-gradient-primary">Grow</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mt-6">
              The ultimate platform for college students to find teammates, build projects, 
              and participate in events.
            </p>
          </div>

          <div
            className={`${
              isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform translate-y-8"
            } transition-all duration-1000 delay-300 ease-out mt-10 flex flex-col sm:flex-row gap-4`}
          >
            <Link to="/get-started">
              <Button size="lg" className="font-medium text-base px-6">
                Get Started
              </Button>
            </Link>
            <Link to="#how-it-works">
              <Button variant="outline" size="lg" className="font-medium text-base px-6">
                How It Works
              </Button>
            </Link>
          </div>

          <div
            className={`${
              isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform translate-y-8"
            } transition-all duration-1000 delay-400 ease-out mt-8 flex flex-col items-center space-y-4`}
          >
            <Button 
              variant="secondary" 
              onClick={checkBackendStatus}
              disabled={isLoadingStatus}
            >
              {isLoadingStatus ? "Checking Server..." : "Check Backend Status"}
            </Button>
            {backendStatus && (
              <div className={`px-4 py-2 rounded-md text-sm font-medium border border-border ${backendStatus.includes('200') ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                Backend Status: {backendStatus}
              </div>
            )}
          </div>

          <div
            className={`${
              isVisible ? "opacity-100" : "opacity-0"
            } transition-all duration-1000 delay-600 ease-out mt-16 w-full`}
          >
            <div className="glass rounded-xl p-4 md:p-8 max-w-4xl mx-auto glow-border">
              <div className="aspect-video rounded-lg overflow-hidden bg-muted/50 flex items-center justify-center">
                <div className="text-center p-8">
                  <div className="animate-pulse-slow inline-block mb-4">
                    <Rocket size={48} className="text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold">Discover the Power of Collaboration</h3>
                  <p className="text-muted-foreground mt-2">
                    Interactive demo coming soon. Join our waitlist to get early access!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
