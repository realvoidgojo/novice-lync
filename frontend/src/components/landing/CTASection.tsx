
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Sparkles, GraduationCap } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="glass rounded-xl overflow-hidden">
          <div className="p-8 md:p-12 relative">
            {/* Background gradient effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-secondary/20 z-0"></div>
            
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="text-center md:text-left max-w-2xl">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Ready to Start Collaborating?
                </h2>
                <p className="text-muted-foreground text-lg mb-6">
                  Join thousands of college students discovering new opportunities, building projects, and enhancing their skills together.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                  <Link to="/get-started">
                    <Button size="lg" className="font-medium text-base px-6">
                      <Sparkles className="mr-2 h-5 w-5" /> Create Account
                    </Button>
                  </Link>
                  <Link to="/auth">
                    <Button variant="outline" size="lg" className="font-medium text-base px-6">
                      Sign In
                    </Button>
                  </Link>
                </div>
              </div>
              
              <div className="flex-shrink-0 flex items-center justify-center">
                <div className="bg-muted/50 rounded-full p-8 animate-pulse-slow">
                  <img src="/logo.png" alt="Logo" className="h-20 w-20 object-contain" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
