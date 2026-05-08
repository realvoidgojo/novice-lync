
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  GraduationCap, 
  Users, 
  Trophy, 
  BarChart3 
} from "lucide-react";

const useCases = {
  students: [
    {
      title: "Find Project Teammates",
      description: "Connect with students who have complementary skills to build innovative projects together.",
      icon: <Users className="h-8 w-8 text-primary" />,
      tags: ["Team Formation", "Project Collaboration", "Skill Matching"]
    },
    {
      title: "Participate in Hackathons",
      description: "Form the perfect team to compete in hackathons and maximize your chances of winning.",
      icon: <Trophy className="h-8 w-8 text-primary" />,
      tags: ["Events", "Competitions", "Team Building"]
    },
    {
      title: "Skill Development",
      description: "Identify skill gaps and collaborate with peers to enhance your knowledge and abilities.",
      icon: <img src="/header_logo.png" className="h-8 w-8 object-contain" />,
      tags: ["Learning", "Upskilling", "Peer Mentoring"]
    },
  ],
  colleges: [
    {
      title: "Monitor Student Engagement",
      description: "Track student participation in projects and events to evaluate active learning and initiative.",
      icon: <BarChart3 className="h-8 w-8 text-primary" />,
      tags: ["Analytics", "Student Tracking", "Performance Metrics"]
    },
    {
      title: "Evaluate Collaborative Skills",
      description: "Assess students' ability to work in teams and contribute to collective outcomes.",
      icon: <Users className="h-8 w-8 text-primary" />,
      tags: ["Soft Skills", "Collaboration", "Evaluation"]
    },
    {
      title: "Recognize Achievement",
      description: "Identify and reward outstanding student accomplishments and innovative projects.",
      icon: <Trophy className="h-8 w-8 text-primary" />,
      tags: ["Recognition", "Rewards", "Excellence"]
    },
  ]
};

const UseCasesSection = () => {
  return (
    <section id="use-cases" className="py-20 bg-muted/10">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-gradient-primary mb-4">
            How You Can Use Novice Lync
          </h2>
          <p className="text-muted-foreground">
            Our platform benefits both students seeking collaboration and colleges monitoring performance.
          </p>
        </div>

        <Tabs defaultValue="students" className="w-full max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 mb-8 h-auto p-1 bg-muted/50 rounded-xl">
            <TabsTrigger value="students" className="text-base py-3 rounded-lg data-[state=active]:bg-card">
              For Students
            </TabsTrigger>
            <TabsTrigger value="colleges" className="text-base py-3 rounded-lg data-[state=active]:bg-card">
              For Colleges
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="students" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {useCases.students.map((useCase, index) => (
                <Card key={index} className="glass overflow-hidden">
                  <div className="p-6">
                    <div className="mb-4 bg-muted/50 p-3 rounded-full w-fit">
                      {useCase.icon}
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{useCase.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag, tagIdx) => (
                        <Badge key={tagIdx} variant="secondary" className="bg-muted/50">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>
          
          <TabsContent value="colleges" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {useCases.colleges.map((useCase, index) => (
                <Card key={index} className="glass overflow-hidden">
                  <div className="p-6">
                    <div className="mb-4 bg-muted/50 p-3 rounded-full w-fit">
                      {useCase.icon}
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{useCase.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag, tagIdx) => (
                        <Badge key={tagIdx} variant="secondary" className="bg-muted/50">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

export default UseCasesSection;
