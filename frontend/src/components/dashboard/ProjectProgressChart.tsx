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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";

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
  }[];
}

export function ProjectProgressChart({ data = [] }: ProjectProgressChartProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Project Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[200px] md:h-[280px] items-center justify-center text-muted-foreground border-2 border-dashed rounded-lg">
            No projects available to display progress.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Project Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[200px] md:h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.map(p => ({
                ...p,
                percentage: p.total > 0 ? (p.completed / p.total) * 100 : 0
              }))}
              layout="vertical"
              barSize={10}
              margin={{ top: 10, right: 30, left: 40, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} strokeOpacity={0.1} />
              <XAxis 
                type="number" 
                domain={[0, 100]} 
                tickFormatter={(value) => `${value}%`}
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                type="category" 
                dataKey="name" 
                width={80} 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar 
                dataKey="percentage" 
                fill="var(--color-completed)" 
                radius={[5, 5, 5, 5]}
                background={{ fill: 'var(--color-remaining)', fillOpacity: 0.1, radius: 5 }}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export default ProjectProgressChart;
