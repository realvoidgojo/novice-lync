
import { Student } from "./achievementTypes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type PointsOverviewProps = {
  student: Student;
};

const PointsOverview = ({ student }: PointsOverviewProps) => {
  // Calculate points breakdown by domain
  const pointsByDomain = student.certifications
    .filter(cert => cert.status === "approved")
    .reduce((acc, cert) => {
      if (!acc[cert.domain]) {
        acc[cert.domain] = 0;
      }
      acc[cert.domain] += cert.points;
      return acc;
    }, {} as Record<string, number>);
  
  // Sort domains by points
  const sortedDomains = Object.entries(pointsByDomain)
    .sort((a, b) => b[1] - a[1]);
  
  // Calculate percentages
  const total = student.totalPoints;
  const domainPercentages = sortedDomains.map(([domain, points]) => ({
    domain,
    points,
    percentage: Math.round((points / total) * 100)
  }));
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Points Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-4">{student.totalPoints} Points</div>
        
        <div className="space-y-4">
          {domainPercentages.map(({ domain, points, percentage }) => (
            <div key={domain}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">{domain}</span>
                <span className="text-muted-foreground">{points} pts ({percentage}%)</span>
              </div>
              <Progress value={percentage} className="h-2" />
            </div>
          ))}
          
          {domainPercentages.length === 0 && (
            <div className="text-center py-6 text-muted-foreground">
              No approved certificates yet
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PointsOverview;
