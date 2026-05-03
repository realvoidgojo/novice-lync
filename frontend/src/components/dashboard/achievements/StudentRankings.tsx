
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Award, Eye, Trophy, Medal } from "lucide-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

type StudentRankingsProps = {
  isAdminView?: boolean;
};

const StudentRankings = ({ isAdminView = false }: StudentRankingsProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const { data: rankings, isLoading } = useQuery({
    queryKey: ['rankings'],
    queryFn: async () => await api.get('/dashboard/achievements/rankings')
  });
  
  const filteredStudents = (rankings || [])
    .filter((student: any) => 
      student.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (student.department && student.department.toLowerCase().includes(searchQuery.toLowerCase()))
    );

  const handleViewStudent = (githubUsername: string) => {
    navigate(`/u/@${githubUsername}`);
  };

  const getRankBadge = (index: number) => {
    switch (index) {
      case 0:
        return <Medal className="h-5 w-5 text-yellow-500 drop-shadow-sm" />;
      case 1:
        return <Medal className="h-5 w-5 text-gray-300 drop-shadow-sm" />;
      case 2:
        return <Medal className="h-5 w-5 text-amber-600 drop-shadow-sm" />;
      default:
        return <span className="text-muted-foreground tabular-nums text-sm">{index + 1}</span>;
    }
  };
  
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-muted/30 p-3 rounded-lg border border-border/50">
        <h3 className="text-lg font-bold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Global Leaderboard
        </h3>
        
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search students or departments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm bg-background border-border/50 focus-visible:ring-primary/20"
          />
        </div>
      </div>
      
      <div className="border border-border/50 rounded-xl overflow-hidden shadow-sm bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-16 text-center font-bold">Rank</TableHead>
              <TableHead className="font-bold">Student</TableHead>
              <TableHead className="font-bold">Points</TableHead>
              <TableHead className="w-20 text-right font-bold">Profile</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-6 mx-auto" /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Skeleton className="h-6 w-12" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-7 w-7 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : filteredStudents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center h-32 text-muted-foreground italic">
                  No students matching your search
                </TableCell>
              </TableRow>
            ) : (
              filteredStudents.map((student: any, index: number) => {
                const isTopThree = index < 3;
                return (
                  <TableRow 
                    key={student.id} 
                    className={`transition-colors hover:bg-muted/30 ${isTopThree ? 'bg-primary/5 font-semibold' : ''}`}
                  >
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        {getRankBadge(index)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className={`h-9 w-9 border-2 ${index === 0 ? 'border-yellow-500/50' : 'border-background'}`}>
                          <AvatarImage src={student.avatar} alt={student.fullName} />
                          <AvatarFallback className="text-xs bg-muted">
                            {student.fullName.split(' ').map((n: string) => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="text-sm">{student.fullName}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{student.department || 'General'}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={index === 0 ? "default" : "secondary"} 
                        className={`gap-1 px-2 ${index === 0 ? 'bg-yellow-500 hover:bg-yellow-600 text-black font-bold' : ''}`}
                      >
                        <Award className="h-3 w-3" />
                        {student.points}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0 rounded-full hover:bg-primary/10 hover:text-primary"
                        onClick={() => handleViewStudent(student.githubUsername)}
                      >
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">View profile</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default StudentRankings;
