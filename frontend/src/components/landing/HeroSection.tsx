import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Rocket } from "lucide-react";

const HeroSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [backendStatus, setBackendStatus] = useState<string | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const checkBackendStatus = async () => {
    setIsLoadingStatus(true);
    const backendUrl = import.meta.env.VITE_BACKEND || 'https://novice-lync.onrender.com';
    try {
      const response = await fetch(backendUrl);
      const data = await response.json();
      
      if (response.ok) {
        setBackendStatus(data.message || '200 OK - Backend is active');
      } else {
        setBackendStatus(`${response.status} - ${response.statusText}`);
      }
    } catch (error) {
      setBackendStatus(`Error: Could not connect to ${backendUrl}`);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  return (
    <section className="relative min-h-[90vh] md:min-h-screen flex items-center overflow-hidden pt-20 md:pt-24 pb-12 md:pb-20 bg-background">
      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto space-y-6 md:space-y-8">
          <div
            className={`${
              isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform -translate-y-8"
            } transition-all duration-1000 ease-out space-y-4 md:space-y-6`}
          >
            <h1 className="text-[27px] sm:text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground leading-[1.2] md:leading-[1.1] max-w-4xl mx-auto flex flex-col items-center">
              <span>From Academic Projects</span>
              <span className="text-xl md:text-2xl lg:text-3xl my-2 md:my-4 opacity-80 font-medium lowercase">to</span>
              <span className="text-gradient-primary">Real-World Products.</span>
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto font-medium px-2 sm:px-0">
              The professional platform for students to manage academic projects, track verified contributions, and receive mentor oversight.
            </p>
          </div>

          <div
            className={`${
              isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform translate-y-8"
            } transition-all duration-1000 delay-300 ease-out mt-6 md:mt-10 w-full sm:w-auto`}
          >
            <Link to="/get-started" className="block sm:inline-block w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto font-semibold text-base px-10 h-14 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
                Create Student Account
              </Button>
            </Link>
          </div>

          <div
            className={`${
              isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform translate-y-8"
            } transition-all duration-1000 delay-400 ease-out mt-6 md:mt-8 flex flex-col items-center space-y-4 pb-12 md:pb-20 w-full sm:w-auto`}
          >
            <Button 
              variant="outline" 
              onClick={checkBackendStatus}
              disabled={isLoadingStatus}
              className="w-full sm:w-auto rounded-xl font-medium"
            >
              {isLoadingStatus ? "Checking Server..." : "Check Backend Status"}
            </Button>
            {backendStatus && (
              <div className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs md:text-sm font-medium border ${!backendStatus.toLowerCase().includes('error') && !backendStatus.includes('500') && !backendStatus.includes('404') ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-destructive/10 text-destructive border-destructive/20'}`}>
                System Status: {backendStatus}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
