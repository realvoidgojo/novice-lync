
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";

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
  };
  className?: string;
};

const StudentProfile = ({ student, className }: StudentProfileProps) => {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="flex flex-col items-center gap-2">
            <Avatar className="h-24 w-24 border-2 border-primary/10">
              <AvatarImage src={student.profilePic} alt={student.name} />
              <AvatarFallback className="text-2xl">{student.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
            </Avatar>
            <Button variant="outline" size="sm" className="mt-2 text-xs gap-1.5">
              <Pencil className="h-3 w-3" />
              Edit Profile
            </Button>
          </div>
          
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <h2 className="text-2xl font-bold">{student.name}</h2>
              <span className="text-sm bg-primary/10 px-2 py-1 rounded-full">ID: {student.id}</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 mt-4">
              <div className="text-sm">
                <span className="text-muted-foreground">Role:</span> {student.role}
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Email:</span> {student.email}
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Department:</span> {student.department}
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Skill:</span> {student.skill}
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Year:</span> {student.year}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StudentProfile;
