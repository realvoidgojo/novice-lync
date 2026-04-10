
import { 
  Users, 
  Brain, 
  Bot, 
  Award, 
  Search,
  BarChart3,
  Calendar,
  MessageSquare
} from "lucide-react";

const features = [
  {
    icon: <Users className="h-10 w-10 text-primary" />,
    title: "Team Formation",
    description: "Find and connect with like-minded students from your college or other institutions based on skills and interests."
  },
  {
    icon: <Search className="h-10 w-10 text-primary" />,
    title: "Smart Matching",
    description: "AI-powered algorithms suggest the best teammates for your projects based on compatibility and complementary skills."
  },
  {
    icon: <Brain className="h-10 w-10 text-primary" />,
    title: "Skill Development",
    description: "Track your progress, identify skill gaps, and get personalized recommendations for improvement."
  },
  {
    icon: <Bot className="h-10 w-10 text-primary" />,
    title: "AI Task Monitoring",
    description: "Intelligent tracking of project milestones and automated performance evaluation."
  },
  {
    icon: <Calendar className="h-10 w-10 text-primary" />,
    title: "Event Discovery",
    description: "Find hackathons, workshops, and competitions relevant to your interests and skill level."
  },
  {
    icon: <BarChart3 className="h-10 w-10 text-primary" />,
    title: "Performance Analytics",
    description: "Comprehensive insights for colleges to monitor student activities and evaluate performance."
  },
  {
    icon: <MessageSquare className="h-10 w-10 text-primary" />,
    title: "Collaboration Tools",
    description: "Built-in messaging, file sharing, and project management tools to facilitate teamwork."
  },
  {
    icon: <Award className="h-10 w-10 text-primary" />,
    title: "Achievement Showcase",
    description: "Showcase your projects, hackathon wins, and skills on your profile to stand out to potential teammates and recruiters."
  }
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 bg-muted/10">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-gradient-primary mb-4">
            Powerful Features
          </h2>
          <p className="text-muted-foreground">
            Everything you need to collaborate effectively, build amazing projects, and showcase your skills.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="glass rounded-xl p-6 hover:bg-card/60 transition-all duration-300 hover:translate-y-[-4px] hover:shadow-lg"
            >
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
