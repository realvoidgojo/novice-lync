import { format } from "date-fns";
import { Users, Briefcase, Calendar, Award } from "lucide-react";
import GithubHeatmap from "@/components/shared/GithubHeatmap";
import ProjectProgressChart from "./ProjectProgressChart";
import StatCard from "./StatCard";
import TeamMembers from "./TeamMembers";
import StudentProfile from "./StudentProfile";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";

const DashboardHome = () => {
  const { user } = useAuth();
  
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => api.get('/dashboard/stats')
  });


  // Calculate studentData based on user
  const studentData = {
    name: user?.fullName || "Unknown User",
    profilePic: user?.avatar || "/lovable-uploads/35718b0a-d8ec-44fc-909d-67a2b6b3ba04.png",
    role: user?.primaryRole || "Student",
    department: user?.department || "University",
    skill: user?.primarySkill || "Computer Science",
    year: user?.year || "I",
    email: user?.email || "",
    id: user?.id || "N/A",
    bio: user?.bio,
    domain: user?.interestedDomain,
    secondarySkills: Array.isArray(user?.secondarySkills) ? user.secondarySkills : (user?.secondarySkills ? String(user.secondarySkills).split(",").map((s: string) => s.trim()) : [])
  };


  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
      
      {/* Student Profile */}
      <StudentProfile student={studentData} />
      
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading ? (
          <>
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </>
        ) : (
          <>
            <StatCard 
              title="Connected Students" 
              value={stats?.connectedStudents?.toString() || "0"} 
              icon={Users}
            />
            <StatCard 
              title="Active Projects" 
              value={stats?.activeProjects?.toString() || "0"} 
              icon={Briefcase}
            />
            <StatCard 
              title="Pending Tasks" 
              value={stats?.pendingTasks?.toString() || "0"} 
              icon={Calendar}
              subtitle="Assigned to you"
            />
            <StatCard 
              title="GitHub Commits" 
              value={stats?.githubCommits?.toString() || "0"} 
              icon={Award}
              subtitle="From linked projects"
            />
          </>
        )}
      </div>
      
      {/* GitHub Contributions */}
      {user?.githubUsername && <GithubHeatmap username={user.githubUsername} />}
      
      {/* Charts and data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProjectProgressChart data={stats?.projectProgress || []} />
        <TeamMembers />
      </div>
    </div>
  );
};

export default DashboardHome;
