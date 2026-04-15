import { format } from "date-fns";
import { Users, Briefcase, Calendar, Award } from "lucide-react";
import ActivityCalendar from "./ActivityCalendar";
import ProjectProgressChart from "./ProjectProgressChart";
import StatCard from "./StatCard";
import TeamMembers from "./TeamMembers";
import StudentProfile from "./StudentProfile";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const DashboardHome = () => {
  const { user } = useAuth();
  
  const { data: stats } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => api.get('/dashboard/stats')
  });

  const { data: activityList } = useQuery({
    queryKey: ['dashboard', 'activity'],
    queryFn: () => api.get('/dashboard/activity')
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

  // Convert array to Record<string, number>
  const activityData: Record<string, number> = {};
  if (activityList && Array.isArray(activityList)) {
    activityList.forEach((item: any) => {
      activityData[item.date] = item.count;
    });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
      
      {/* Student Profile */}
      <StudentProfile student={studentData} />
      
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Connected Students" 
          value={stats?.connectedStudents?.toString() || "0"} 
          icon={Users}
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard 
          title="Active Projects" 
          value={stats?.activeProjects?.toString() || "0"} 
          icon={Briefcase}
          trend={{ value: 5, isPositive: true }}
        />
        <StatCard 
          title="Activity Score" 
          value={stats?.activityScore?.toString() || "0"} 
          icon={Calendar}
          trend={{ value: 2, isPositive: true }}
        />
        <StatCard 
          title="Skills Gained" 
          value={stats?.points?.toString() || "0"} 
          icon={Award}
          trend={{ value: 8, isPositive: true }}
        />
      </div>
      
      {/* Activity Calendar */}
      <ActivityCalendar activityData={activityData} />
      
      {/* Charts and data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProjectProgressChart />
        <TeamMembers />
      </div>
    </div>
  );
};

export default DashboardHome;
