import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const MentorAnalytics = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/mentor/analytics');
        setData(res);
      } catch (error) {
        console.error("Error fetching analytics:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  // Mock data for the charts
  const monthlyProgress = [
    { name: 'Jan', progress: 20 },
    { name: 'Feb', progress: 45 },
    { name: 'Mar', progress: 60 },
    { name: 'Apr', progress: 75 },
  ];

  const teamPerformance = [
    { name: 'Team Alpha', score: 85 },
    { name: 'Team Beta', score: 92 },
    { name: 'Team Gamma', score: 78 },
  ];

  if (isLoading) return <div>Loading Analytics...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Mentoring Analytics</h1>
      <p className="text-muted-foreground">Detailed insights into your impact and mentee performance.</p>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Average Team Progress Over Time</CardTitle>
            <CardDescription>Tracking how your teams are moving through their project milestones.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyProgress}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="progress" stroke="#8884d8" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Performance Scores</CardTitle>
            <CardDescription>Relative performance across your assigned teams based on reviews.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamPerformance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="score" fill="#82ca9d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Summary Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 rounded-lg bg-primary/5">
              <p className="text-sm text-muted-foreground">Retention Rate</p>
              <p className="text-2xl font-bold">98%</p>
            </div>
            <div className="p-4 rounded-lg bg-primary/5">
              <p className="text-sm text-muted-foreground">Review Turnaround</p>
              <p className="text-2xl font-bold">1.2 Days</p>
            </div>
            <div className="p-4 rounded-lg bg-primary/5">
              <p className="text-sm text-muted-foreground">Student Satisfaction</p>
              <p className="text-2xl font-bold">4.9/5</p>
            </div>
            <div className="p-4 rounded-lg bg-primary/5">
              <p className="text-sm text-muted-foreground">Projects Shipped</p>
              <p className="text-2xl font-bold">{data?.completedProjects || 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MentorAnalytics;
