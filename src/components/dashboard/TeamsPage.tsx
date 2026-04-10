
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TeamsPage = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Teams</h1>
      <Card>
        <CardHeader>
          <CardTitle>Your Teams</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This page will display the teams you are a part of and allow you to create new teams.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default TeamsPage;
