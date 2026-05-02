import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

  // Real data from API
  const monthlyProgress = data?.monthlyProgress || [];
  const teamPerformance = data?.teamPerformance || [];

  if (isLoading) return <div className="p-8 text-center text-muted-foreground animate-pulse font-bold tracking-widest uppercase">Analyzing Mentorship Impact...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mentoring Analytics</h1>
          <p className="text-muted-foreground mt-1">Detailed insights into your impact and mentee performance.</p>
        </div>
        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1 font-bold uppercase tracking-widest text-[10px]">
          Live Data
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-primary/10 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg">Average Team Progress</CardTitle>
            <CardDescription>Overall progression trend across all assigned teams.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {monthlyProgress.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyProgress}>
                  <defs>
                    <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.1} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="progress" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3} 
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground italic text-sm">
                No progress history available yet.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/10 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg">Team Performance</CardTitle>
            <CardDescription>Project completion percentage for each assigned team.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {teamPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teamPerformance} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} strokeOpacity={0.1} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false}
                    tick={{fill: 'hsl(var(--foreground))', fontSize: 10, fontWeight: 'bold'}}
                    width={80}
                  />
                  <Tooltip 
                     contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Bar 
                    dataKey="score" 
                    fill="hsl(var(--primary))" 
                    radius={[0, 4, 4, 0]} 
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground italic text-sm">
                Assign teams to see performance metrics.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/10 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Summary Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Retention Rate</p>
              <p className="text-3xl font-black text-primary">{data?.retentionRate || 0}%</p>
            </div>
            <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Avg Progress</p>
              <p className="text-3xl font-black text-primary">{data?.averageProgress || 0}%</p>
            </div>
            <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Satisfaction</p>
              <p className="text-3xl font-black text-primary">{data?.studentSatisfaction || 0}/5</p>
            </div>
            <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Projects Shipped</p>
              <p className="text-3xl font-black text-primary">{data?.completedProjects || 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MentorAnalytics;
