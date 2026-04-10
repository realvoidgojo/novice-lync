
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";

const data = [
  {
    name: "Project A",
    completed: 67,
    remaining: 33,
  },
  {
    name: "Project B",
    completed: 45,
    remaining: 55,
  },
  {
    name: "Project C",
    completed: 92,
    remaining: 8,
  },
  {
    name: "Project D",
    completed: 12,
    remaining: 88,
  },
];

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

export function ProjectProgressChart() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Project Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-[4/3] h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <>
              <ChartTooltip content={<ChartTooltipContent />} />
              <BarChart
                data={data}
                layout="vertical"
                stackOffset="expand"
                barSize={20}
                margin={{ top: 10, right: 10, left: 40, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(value) => `${value}%`} />
                <YAxis type="category" dataKey="name" />
                <Bar dataKey="completed" stackId="a" fill="var(--color-completed)" radius={[0, 4, 4, 0]} />
                <Bar dataKey="remaining" stackId="a" fill="var(--color-remaining)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export default ProjectProgressChart;
