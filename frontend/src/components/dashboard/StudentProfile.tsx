import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Mail, 
  BookOpen, 
  Globe, 
  ExternalLink,
  MessageCircle,
  Code2
} from "lucide-react";

type StudentProfileProps = {
  student: {
    name: string;
    profilePic?: string;
    role: string;
    department: string;
    skill: string;
    year: string | number;
    email: string;
    id: string;
    bio?: string;
    domain?: string;
    secondarySkills?: string[];
  };
  className?: string;
};

const StudentProfile = ({ student, className }: StudentProfileProps) => {
  return (
    <Card className={`overflow-hidden border-border bg-card shadow-sm border border-border/50 rounded-xl ${className}`}>
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row min-h-[300px]">
          
          {/* Section 1: Profile (Left) */}
          <div className="w-full lg:w-[38%] p-8 border-b lg:border-b-0 lg:border-r border-border flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
            <Avatar className="h-28 w-28 border-2 border-border shadow-inner">
              <AvatarImage src={student.profilePic} alt={student.name} className="object-cover" />
              <AvatarFallback className="text-3xl font-black bg-muted text-muted-foreground">
                {student.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1">
              <h2 className="text-3xl font-bold tracking-tight text-foreground">{student.name}</h2>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">{student.role || "Backend Developer"}</p>
            </div>

            {student.bio && (
              <p className="text-sm text-foreground/70 leading-relaxed max-w-sm">
                {student.bio}
              </p>
            )}
          </div>
          
          {/* Section 2: Info & Skills (Right) */}
          <div className="flex-1 p-8 flex flex-col justify-center space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-8">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                   Email Address
                </div>
                <p className="text-sm font-medium text-foreground truncate">{student.email}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                   Department
                </div>
                <p className="text-sm font-medium text-foreground">{student.year} Year • {student.department}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                   Primary Skill
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 px-3 py-0.5 text-[10px] uppercase font-bold">
                    {student.skill}
                  </Badge>
                </div>
              </div>

              {student.domain && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                     Primary Domain
                  </div>
                  <p className="text-sm font-bold text-primary">
                    {student.domain}
                  </p>
                </div>
              )}
            </div>

            {/* Skills Pills */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                 Secondary Skills
              </div>
              <div className="flex flex-wrap gap-2">
                {student.secondarySkills?.slice(0, 5).map((skill, index) => (
                  <Badge key={index} variant="secondary" className="px-3 py-1 text-[10px] font-semibold bg-muted/50 text-foreground border border-border rounded-full hover:bg-muted transition-colors">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StudentProfile;
