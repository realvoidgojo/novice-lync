
import { 
  Search, 
  Users, 
  Lightbulb, 
  CheckCircle, 
  ArrowRight 
} from "lucide-react";
import Brain from "./Brain";

const steps = [
  {
    icon: <Search className="h-12 w-12 text-primary" />,
    title: "Discover",
    description: "Create your profile highlighting your skills, interests, and academic background."
  },
  {
    icon: <Users className="h-12 w-12 text-primary" />,
    title: "Connect",
    description: "Find teammates or join existing projects based on smart skill-based recommendations."
  },
  {
    icon: <Lightbulb className="h-12 w-12 text-primary" />,
    title: "Collaborate",
    description: "Work together on projects, participate in events, and track your progress."
  },
  {
    icon: <CheckCircle className="h-12 w-12 text-primary" />,
    title: "Achieve",
    description: "Complete projects, earn recognition, and build a portfolio of accomplishments."
  }
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-gradient-primary mb-4">
            How It Works
          </h2>
          <p className="text-muted-foreground">
            From finding the perfect teammates to showcasing your accomplishments, we've simplified the entire process.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((step, index) => (
            <div key={index} className="relative z-10">
              <div className="glass rounded-xl p-8 h-full flex flex-col items-center text-center">
                <div className="mb-4 bg-muted/50 p-4 rounded-full">{step.icon}</div>
                <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm">{step.description}</p>
              </div>
              
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 right-0 transform translate-x-1/2 -translate-y-1/2 z-0">
                  <ArrowRight className="h-8 w-8 text-muted-foreground/30" />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-24 glass rounded-xl p-8 max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-2xl font-semibold mb-4">AI-Powered Automation</h3>
              <p className="text-muted-foreground mb-6">
                Novice Lync leverages artificial intelligence to eliminate administrative overhead, allowing mentors and students to focus on what matters most.
              </p>
              <ul className="space-y-2">
                {[
                  "AI-Driven Certification Validation",
                  "Automated Credential Extraction",
                  "Smart Weekly Progress Summaries",
                  "Actionable Mentor Insights"
                ].map((item, index) => (
                  <li key={index} className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-muted/50 rounded-lg p-8 flex items-center justify-center">
              <div className="text-center">
                <Brain className="h-16 w-16 text-primary mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Our Gemini-powered AI engine instantly validates credentials and summarizes team logs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
