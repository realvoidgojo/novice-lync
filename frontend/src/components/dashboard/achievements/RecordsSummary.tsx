
import { Student } from "./achievementTypes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Award, Trophy, CheckCircle } from "lucide-react";

type RecordsSummaryProps = {
  student: Student;
};

const RecordsSummary = ({ student }: RecordsSummaryProps) => {
  const approvedCerts = student.certifications.filter(cert => cert.status === "approved");
  const approvedAchievements = student.achievements.filter(ach => ach.status === "approved");
  
  const certCount = approvedCerts.length;
  const achievementCount = approvedAchievements.length;
  const totalCount = certCount + achievementCount;

  // Calculate breakdown by domain for certifications
  const certsByDomain = approvedCerts.reduce((acc, cert) => {
    if (!acc[cert.domain]) {
      acc[cert.domain] = 0;
    }
    acc[cert.domain] += 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedDomains = Object.entries(certsByDomain)
    .sort((a, b) => b[1] - a[1]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-500" />
          Summary of Records
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800/50">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-1">
              <Award className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Certifications</span>
            </div>
            <div className="text-2xl font-bold">{certCount}</div>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl border border-purple-100 dark:border-purple-800/50">
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 mb-1">
              <Trophy className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Achievements</span>
            </div>
            <div className="text-2xl font-bold">{achievementCount}</div>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Certifications by Domain</h4>
          {sortedDomains.map(([domain, count]) => (
            <div key={domain}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">{domain}</span>
                <span className="text-muted-foreground">{count} {count === 1 ? 'record' : 'records'}</span>
              </div>
              <Progress value={(count / (certCount || 1)) * 100} className="h-1.5" />
            </div>
          ))}
          
          {sortedDomains.length === 0 && (
            <div className="text-center py-6 text-muted-foreground text-sm border border-dashed rounded-lg">
              No approved records yet
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RecordsSummary;
