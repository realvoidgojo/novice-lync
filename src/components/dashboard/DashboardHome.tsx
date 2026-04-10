
import { format } from "date-fns";
import { Users, Briefcase, Calendar, Award } from "lucide-react";
import ActivityCalendar from "./ActivityCalendar";
import ProjectProgressChart from "./ProjectProgressChart";
import StatCard from "./StatCard";
import TeamMembers from "./TeamMembers";
import StudentProfile from "./StudentProfile";

const DashboardHome = () => {
  // Sample student data (in a real app, this would come from an API)
  const studentData = {
    name: "Alexandra Johnson",
    profilePic: "/lovable-uploads/35718b0a-d8ec-44fc-909d-67a2b6b3ba04.png", // Using the uploaded image
    age: 21,
    college: "Stanford University",
    degree: "Computer Science",
    year: 3,
    email: "alexandra.j@stanford.edu",
    id: "STU20230145"
  };

  // Simulate activity data (in a real app, this would come from an API)
  const activityData: Record<string, number> = {};
  const now = new Date();
  
  // Generate random activity data for the last 365 days
  for (let i = 0; i < 365; i++) {
    const date = new Date();
    date.setDate(now.getDate() - i);
    const dateStr = format(date, "yyyy-MM-dd");
    
    // Random activity level between 0-4, with higher probability for 0
    const rand = Math.random();
    let activityLevel = 0;
    if (rand > 0.7) activityLevel = 1;
    if (rand > 0.85) activityLevel = 2;
    if (rand > 0.93) activityLevel = 3;
    if (rand > 0.97) activityLevel = 4;
    
    activityData[dateStr] = activityLevel;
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
          value="157" 
          icon={Users}
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard 
          title="Active Projects" 
          value="23" 
          icon={Briefcase}
          trend={{ value: 5, isPositive: true }}
        />
        <StatCard 
          title="Upcoming Events" 
          value="7" 
          icon={Calendar}
          trend={{ value: 2, isPositive: true }}
        />
        <StatCard 
          title="Skills Gained" 
          value="35" 
          icon={Award}
          trend={{ value: 8, isPositive: true }}
        />
      </div>
      
      {/* Activity Calendar (now full width to accommodate GitHub-style display) */}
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
