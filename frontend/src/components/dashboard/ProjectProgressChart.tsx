import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";

const chartConfig = {
  completed: {
    label: "Completed",
    theme: {
      light: "#4ade80",
      dark: "#4ade80",
    },
  },
  remaining: {
    label: "Remaining",
    theme: {
      light: "#e5e7eb",
      dark: "#374151",
    },
  },
};

interface ProjectProgressChartProps {
  data?: {
    name: string;
    completed: number;
    remaining: number;
    total: number;
    percentage?: number;
  }[];
}

export function ProjectProgressChart({ data = [] }: ProjectProgressChartProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="border-primary/10 bg-card/50 backdrop-blur-sm overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-bold">Project Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[200px] md:h-[280px] items-center justify-center text-muted-foreground border-2 border-dashed border-primary/10 rounded-xl">
            No projects available to display progress.
          </div>
        </CardContent>
      </Card>
    );
  }

  const formattedData = data.map(p => ({
    ...p,
    progress: p.percentage || (p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0),
    max: 100
  }));

  return (
    <Card className="border-primary/10 bg-card/50 backdrop-blur-sm overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-bold">Project Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] md:h-[280px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={formattedData}
              layout="vertical"
              barSize={12}
              margin={{ top: 10, right: 60, left: 20, bottom: 20 }}
            >
              <defs>
                <linearGradient id="mainProgressGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
                <filter id="mainGlow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} strokeOpacity={0.05} />
              <XAxis 
                type="number" 
                domain={[0, 100]} 
                tickFormatter={(value) => `${value}%`}
                fontSize={11}
                tick={{ fill: '#4b5563' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                type="category" 
                dataKey="name" 
                width={80} 
                fontSize={12}
                tick={{ fill: '#f3f4f6', fontWeight: 'bold' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip 
                cursor={{fill: 'rgba(255,255,255,0.02)'}}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const p = payload.find(x => x.dataKey === 'progress');
                    if (p) return (
                      <div className="bg-background/95 border border-primary/20 p-3 rounded-lg shadow-2xl backdrop-blur-xl">
                        <p className="text-xs font-bold text-white mb-1">{p.payload.name}</p>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                          <p className="text-[11px] font-medium text-primary-foreground/80">{p.value}% Complete</p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {/* Background Bar */}
              <Bar 
                dataKey="max" 
                fill="rgba(255,255,255,0.03)" 
                radius={[0, 10, 10, 0]} 
                isAnimationActive={false}
              />
              {/* Progress Bar */}
              <Bar 
                dataKey="progress" 
                fill="url(#mainProgressGradient)" 
                radius={[0, 10, 10, 0]} 
                style={{ filter: 'url(#mainGlow)' }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export default ProjectProgressChart;
