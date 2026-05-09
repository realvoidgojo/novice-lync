import { 
  Users, 
  GitBranch, 
  ShieldCheck, 
  BarChart3,
  MessageSquare,
  Search
} from "lucide-react";

const features = [
  {
    icon: <ShieldCheck className="h-6 w-6 text-muted-foreground" />,
    title: "Mentor Oversight",
    description: "Academic supervisors track project milestones and provide structured evaluations."
  },
  {
    icon: <GitBranch className="h-6 w-6 text-muted-foreground" />,
    title: "Verified GitHub Insights",
    description: "Automated analysis of repository commits and pull requests for real-world metrics."
  },
  {
    icon: <Users className="h-6 w-6 text-muted-foreground" />,
    title: "Collaborative Workspaces",
    description: "Built-in environments for academic teams to coordinate tasks and share documentation."
  },
  {
    icon: <BarChart3 className="h-6 w-6 text-muted-foreground" />,
    title: "Performance Analytics",
    description: "Comprehensive institutional insights to monitor student engagement and activities."
  },
  {
    icon: <Search className="h-6 w-6 text-muted-foreground" />,
    title: "Smart Teaming",
    description: "Algorithmic matching suggests optimal team structures based on technical proficiencies."
  },
  {
    icon: <MessageSquare className="h-6 w-6 text-muted-foreground" />,
    title: "Integrated Communication",
    description: "Centralized discussion boards and contextual alerts for streamlined project updates."
  }
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold text-gradient-primary">
            Enterprise-Grade Academic Tracking
          </h2>
          <p className="text-muted-foreground text-lg">
            Robust tools designed to elevate student projects with clear oversight and verifiable metrics.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="bg-card rounded-xl p-8 border border-border/40 shadow-sm transition-colors hover:bg-muted/30 flex flex-col space-y-4"
            >
              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                {feature.icon}
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
