
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Award, TrendingUp, Clock, Search, Eye, FolderKanban, Shield } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import StudentDetailModal from "./StudentDetailModal";

interface StudentData {
  id: string;
  email: string;
  fullName: string;
  department: string;
  avatar: string | null;
  githubUsername: string | null;
  _count: {
    certifications: number;
    achievements: number;
  };
}

interface DashboardData {
  totalStudents: number;
  totalCertifications: number;
  totalAchievements: number;
  pendingApprovals: number;
  students: StudentData[];
}

const AdminDashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['admin', 'department-dashboard'],
    queryFn: () => api.get('/admin/department-dashboard'),
    staleTime: 0,
    refetchInterval: 30000, // Refresh every 30s
  });

  const students = data?.students || [];

  // Filter students based on search
  const filteredStudents = students.filter(student =>
    student.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading dashboard data...</div>;
  }

  const handleViewProfile = (studentId: string) => {
    setSelectedStudentId(studentId);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-6 lg:p-8 rounded-xl border border-border shadow-md">
        <div className="space-y-1 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary shrink-0">
              <Shield className="h-6 w-6" />
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">Institutional Dashboard</h1>
          </div>
          <p className="text-muted-foreground text-xs lg:text-sm font-medium">
            Manage student records, track certifications, and oversee institutional progress
          </p>
        </div>
      </div>

      {/* Statistics Cards - Horizontal Scroll on Mobile */}
      <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4 no-scrollbar lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0">
        <Card className="min-w-[160px] flex-1 hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden shrink-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-2xl font-bold">{data?.totalStudents || 0}</div>
            <p className="text-[9px] text-muted-foreground truncate">in department</p>
          </CardContent>
        </Card>

        <Card className="min-w-[160px] flex-1 hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden shrink-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Certs</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-2xl font-bold">{data?.totalCertifications || 0}</div>
            <p className="text-[9px] text-muted-foreground truncate">approved</p>
          </CardContent>
        </Card>

        <Card className="min-w-[160px] flex-1 hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden shrink-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-2xl font-bold">{data?.pendingApprovals || 0}</div>
            <p className="text-[9px] text-muted-foreground truncate">needs attention</p>
          </CardContent>
        </Card>

        <Card className="min-w-[160px] flex-1 hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden shrink-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:pb-2">
            <CardTitle className="text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground">Achieve</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:pt-0">
            <div className="text-xl sm:text-2xl font-bold">{data?.totalAchievements || 0}</div>
            <p className="text-[9px] text-muted-foreground truncate">by students</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Management */}
        <Card className="lg:col-span-3">
          <CardHeader className="p-4 lg:p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <CardTitle className="text-lg lg:text-xl">Student Management</CardTitle>
                <CardDescription className="text-xs lg:text-sm">View and manage all students in your institution</CardDescription>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            <div className="w-full overflow-x-auto relative">
              <Table className="text-sm min-w-[800px] lg:min-w-full">
                <TableHeader className="bg-muted/50">
                  <TableRow className="h-10">
                    <TableHead className="font-semibold text-foreground pl-4 lg:pl-6">Student ID</TableHead>
                    <TableHead className="font-semibold text-foreground">Name</TableHead>
                    <TableHead className="font-semibold text-foreground">Email</TableHead>
                    <TableHead className="font-semibold text-foreground">Department</TableHead>
                    <TableHead className="font-semibold text-foreground text-center">Achievements</TableHead>
                    <TableHead className="font-semibold text-foreground text-center">Certifications</TableHead>
                    <TableHead className="text-right font-semibold text-foreground pr-4 lg:pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No students found matching your criteria.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStudents.map((student) => (
                      <TableRow 
                        key={student.id} 
                        className="cursor-pointer hover:bg-muted/30 transition-colors h-10"
                        onClick={() => handleViewProfile(student.id)}
                      >
                        <TableCell className="font-mono text-xs text-muted-foreground uppercase py-1 pl-4 lg:pl-6">
                          {student.id.substring(0, 8)}
                        </TableCell>
                        <TableCell className="font-medium text-foreground py-1">
                          {student.fullName || 'Unknown'}
                        </TableCell>
                        <TableCell className="text-muted-foreground py-1">
                          {student.email}
                        </TableCell>
                        <TableCell className="text-muted-foreground py-1">
                          {student.department || 'N/A'}
                        </TableCell>
                        <TableCell className="text-center py-1">
                          <Badge variant="secondary" className="font-mono">{student._count.achievements}</Badge>
                        </TableCell>
                        <TableCell className="text-center py-1">
                          <Badge variant="outline" className="font-mono">{student._count.certifications}</Badge>
                        </TableCell>
                        <TableCell className="text-right py-1 pr-4 lg:pr-6">
                          <div className="flex justify-end gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (student.githubUsername) {
                                  navigate(`/u/@${student.githubUsername}`);
                                } else {
                                  toast.error("Student hasn't connected GitHub yet");
                                }
                              }}
                              className="h-8 w-8 p-0 hover:bg-primary/20 hover:text-primary transition-colors"
                              title="View Public Profile"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 text-[10px] text-primary font-bold hover:bg-primary/10 gap-1 px-3"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/admin/projects?studentId=${student.id}`);
                              }}
                            >
                              <FolderKanban size={14} />
                              <span className="hidden sm:inline">PROJECTS</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

      </div>

      <StudentDetailModal 
        studentId={selectedStudentId} 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </div>
  );
};

export default AdminDashboard;
