
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Menu, X, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-300 ${
        isScrolled ? "bg-background/60 backdrop-blur-xl border-b border-border/40 py-2" : "bg-transparent py-4"
      }`}
    >
      <div className="container mx-auto px-4 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo_title_dark.png" alt="Novice Lync" className="h-8 md:h-10 w-auto" />
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-6">
          <div className="flex items-center gap-6 text-sm">
            <a href="#features" className="hover:text-primary transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-primary transition-colors">
              How It Works
            </a>
            <a href="#use-cases" className="hover:text-primary transition-colors">
              Use Cases
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="outline" size="sm">
                Log in
              </Button>
            </Link>
            <Link to="/get-started">
              <Button size="sm">Create Account</Button>
            </Link>
          </div>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle Menu"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <div 
        className={cn(
          "absolute top-full left-0 right-0 bg-background/70 backdrop-blur-md border-b border-white/10 md:hidden overflow-hidden transition-all duration-300 ease-in-out shadow-2xl",
          isMenuOpen ? "max-h-[500px] py-4 opacity-100" : "max-h-0 py-0 opacity-0"
        )}
      >
        <div className="container mx-auto px-6 flex flex-col space-y-3">
          <a
            href="#features"
            className="text-base font-semibold hover:text-primary transition-colors py-1.5"
            onClick={() => setIsMenuOpen(false)}
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="text-base font-semibold hover:text-primary transition-colors py-1.5"
            onClick={() => setIsMenuOpen(false)}
          >
            How It Works
          </a>
          <a
            href="#use-cases"
            className="text-base font-semibold hover:text-primary transition-colors py-1.5"
            onClick={() => setIsMenuOpen(false)}
          >
            Use Cases
          </a>
          <div className="pt-3 border-t border-white/5 flex flex-col gap-2.5">
            <Link to="/auth" onClick={() => setIsMenuOpen(false)}>
              <Button variant="outline" className="w-full rounded-xl h-10 text-sm">
                Log in
              </Button>
            </Link>
            <Link to="/get-started" onClick={() => setIsMenuOpen(false)}>
              <Button className="w-full rounded-xl h-10 text-sm shadow-lg shadow-primary/20">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
