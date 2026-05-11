import { Users, Briefcase, Calendar, Award, Loader2 } from "lucide-react";
import GithubHeatmap from "@/components/shared/GithubHeatmap";
import ProjectProgressChart from "./ProjectProgressChart";
import StatCard from "./StatCard";
import TeamMembers from "./TeamMembers";
import StudentProfile from "./StudentProfile";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatSocket } from "@/hooks/useChatSocket";
import { useEffect } from "react";

const DashboardHome = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { socket } = useChatSocket(user?.id);
  
  const { data: stats, isLoading: statsLoading, isFetching: statsFetching } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => api.get('/dashboard/stats'),
    staleTime: 0, 
    refetchInterval: 30000, // Refresh every 30s
  });

  // Listen for real-time updates to project milestones
  useEffect(() => {
    if (!socket) return;

    const handleUpdate = () => {
      // Instant invalidation for "High Standard" feel
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
    };

    socket.on('milestoneUpdated', handleUpdate);
    socket.on('tasksUpdated', handleUpdate);
    return () => {
      socket.off('milestoneUpdated', handleUpdate);
      socket.off('tasksUpdated', handleUpdate);
    };
  }, [socket, queryClient]);

  if (statsLoading && !stats) {
    return (
      <div className="h-[80vh] w-full flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-12 w-12 text-primary animate-spin opacity-50" />
        <p className="text-muted-foreground animate-pulse font-medium">Fetching your dashboard stats...</p>
      </div>
    );
  }


  // Calculate studentData based on user
  const studentData = {
    name: user?.fullName || "Unknown User",
    profilePic: user?.avatar || "/logo_128.png",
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
              title="Friends" 
              value={stats?.connectedStudents?.toString() || "0"} 
              icon={Users}
            />
            <StatCard 
              title="Active Projects" 
              value={stats?.activeProjects?.toString() || "0"} 
              icon={Briefcase}
              subtitle={`${stats?.academicProjects || 0} Academic • ${stats?.tempProjects || 0} Hackathon`}
            />
            <StatCard 
              title="Pending Tasks" 
              value={stats?.pendingTasks?.toString() || "0"} 
              icon={Calendar}
              subtitle="Assigned to you"
            />
            <StatCard 
              title="Repository Commits" 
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
