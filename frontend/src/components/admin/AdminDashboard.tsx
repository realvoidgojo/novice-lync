
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Award, TrendingUp, Clock, Search, Eye, FolderKanban } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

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

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['admin', 'department-dashboard'],
    queryFn: () => api.get('/admin/department-dashboard'),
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

  const handleViewProfile = (githubUsername: string | null) => {
    if (!githubUsername) {
      toast.error("This student hasn't linked their GitHub account yet.");
      return;
    }
    navigate(`/@${githubUsername}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Manage students and certifications for your institution
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalStudents || 0}</div>
            <p className="text-xs text-muted-foreground">
              in your department
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Certifications</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalCertifications || 0}</div>
            <p className="text-xs text-muted-foreground">
              approved
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.pendingApprovals || 0}</div>
            <p className="text-xs text-muted-foreground">
              require your attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Achievements</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalAchievements || 0}</div>
            <p className="text-xs text-muted-foreground">
              by your students
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Management */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Student Management</CardTitle>
                <CardDescription>View and manage all students in your institution</CardDescription>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Achievements</TableHead>
                  <TableHead>Certifications</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No students found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={student.avatar || undefined} alt={student.fullName} />
                            <AvatarFallback className="text-xs">
                              {student.fullName ? student.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'ST'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{student.fullName || 'Unknown Student'}</div>
                            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{student.id.substring(0, 8)}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{student._count.achievements}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{student._count.certifications}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewProfile(student.githubUsername)}
                            disabled={!student.githubUsername}
                            className="h-8 w-8 p-0"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-xs text-primary font-bold hover:bg-primary/5 gap-1.5"
                            onClick={() => navigate(`/admin/projects?studentId=${student.id}`)}
                          >
                            <FolderKanban size={14} />
                            PROJECTS
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Explore Projects Section */}
        <Card className="lg:col-span-1 border-primary/20 bg-primary/5 shadow-lg relative overflow-hidden group h-full flex flex-col">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none group-hover:scale-110 transition-transform duration-500">
            <FolderKanban size={120} />
          </div>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderKanban className="text-primary" />
              Explore Projects
            </CardTitle>
            <CardDescription>Oversee all academic projects across the institution</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 relative z-10 flex-1">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Access the global projects directory to monitor team progress, GitHub activity, and department-wide academic metrics.
            </p>
            <Button 
              className="w-full mt-4 h-12 shadow-xl shadow-primary/20 font-bold bg-primary hover:bg-primary/90 text-white rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] gap-2"
              onClick={() => navigate("/admin/projects")}
            >
              View Institutional Projects
              <Eye size={18} />
            </Button>
          </CardContent>
          <div className="px-6 py-4 border-t border-primary/10 bg-primary/5 mt-auto">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-primary/70">
              <span>Status: Live Monitoring</span>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                Active
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
