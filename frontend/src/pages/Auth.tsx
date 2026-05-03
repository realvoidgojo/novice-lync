import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import AuthForm from "@/components/auth/AuthForm";
import { GraduationCap, Sparkles, Users, Globe } from "lucide-react";

const Auth = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Check if already logged in
  useEffect(() => {
    if (user) {
      if (user.role === 'MENTOR') {
        navigate("/mentor/dashboard");
      } else if (['ADMIN', 'INSTITUTION', 'STAFF'].includes(user.role)) {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left side - Visual/Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between overflow-hidden bg-zinc-950">
        {/* Abstract Background Elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/30 via-zinc-950 to-zinc-950"></div>
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-secondary/20 via-zinc-950/50 to-transparent"></div>
          {/* Decorative blur blobs */}
          <div className="absolute top-1/4 -left-24 w-96 h-96 bg-primary/20 rounded-full mix-blend-screen filter blur-[100px] opacity-70"></div>
          <div className="absolute top-1/3 right-12 w-80 h-80 bg-secondary/20 rounded-full mix-blend-screen filter blur-[100px] opacity-70"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full p-12">
          <Link to="/" className="flex items-center gap-3 w-fit group">
            <div className="bg-primary/20 p-2.5 rounded-xl backdrop-blur-sm border border-primary/20 transition-transform group-hover:scale-105">
              <GraduationCap size={28} className="text-primary" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">
              Novice Lync
            </span>
          </Link>

          <div className="flex-1 flex flex-col justify-center max-w-lg mt-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-zinc-300 w-fit mb-6 backdrop-blur-md">
              <Sparkles size={16} className="text-primary" />
              <span>The platform for future innovators</span>
            </div>
            
            <h1 className="text-5xl font-extrabold text-white mb-6 leading-[1.1]">
              Connect with <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">College Students</span> Worldwide
            </h1>
            
            <p className="text-lg text-zinc-400 mb-12 leading-relaxed">
              Find project partners, form teams for hackathons, and showcase your skills to peers and institutions in one unified ecosystem.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 border border-white/10 backdrop-blur-md p-5 rounded-2xl hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3 mb-2">
                  <Users className="text-primary" size={20} />
                  <span className="text-2xl font-bold text-white">10k+</span>
                </div>
                <p className="text-sm text-zinc-400">Active Students</p>
              </div>
              
              <div className="bg-white/5 border border-white/10 backdrop-blur-md p-5 rounded-2xl hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3 mb-2">
                  <Globe className="text-secondary" size={20} />
                  <span className="text-2xl font-bold text-white">500+</span>
                </div>
                <p className="text-sm text-zinc-400">Colleges Joined</p>
              </div>
            </div>
          </div>
          
          <div className="mt-auto pt-12">
            <div className="flex items-center gap-4 text-sm text-zinc-500">
              <span>© 2026 Novice Lync</span>
              <span>•</span>
              <Link to="#" className="hover:text-white transition-colors">Privacy Policy</Link>
              <span>•</span>
              <Link to="#" className="hover:text-white transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </div>
      
      {/* Right side - Auth Form */}
      <div className="w-full lg:w-1/2 flex flex-col relative bg-background">
        <div className="lg:hidden p-6 absolute top-0 left-0 w-full flex justify-between items-center z-10">
          <Link to="/" className="flex items-center gap-2">
            <GraduationCap size={24} className="text-primary" />
            <span className="text-lg font-bold tracking-tight text-gradient-primary">
              Novice Lync
            </span>
          </Link>
        </div>
        
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md animate-in fade-in zoom-in duration-500">
            <AuthForm />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
