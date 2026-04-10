
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, Trophy, FileCheck, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import StudentProfile from "@/components/dashboard/StudentProfile";
import { sampleStudents } from "./sampleData";
import CertificationList from "./CertificationList";
import AddCertificationForm from "./AddCertificationForm";
import PointsOverview from "./PointsOverview";
import StudentRankings from "./StudentRankings";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const AchievementsPage = () => {
  const [isAddingCertification, setIsAddingCertification] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);

  const { data: studentData, isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: async () => await api.get('/dashboard/achievements')
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Achievements & Certifications</h1>
          <p className="text-muted-foreground mt-1">
            Track your achievements, certificates, and points
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isAdminView && (
            <Button 
              onClick={() => setIsAddingCertification(true)} 
              className="gap-1"
              disabled={isAddingCertification}
            >
              <Plus className="h-4 w-4" />
              Add Certification
            </Button>
          )}
          <Button 
            variant="outline" 
            onClick={() => setIsAdminView(!isAdminView)}
          >
            {isAdminView ? "Student View" : "Admin View"}
          </Button>
        </div>
      </div>

      {!isAdminView ? (
        <>
          {isLoading ? (
            <div className="flex h-40 items-center justify-center font-medium">Loading achievements...</div>
          ) : !studentData ? (
            <div className="flex h-40 items-center justify-center font-medium text-destructive">Failed to load achievements</div>
          ) : (
            <>
              <StudentProfile student={studentData} />
              
              {isAddingCertification ? (
                <AddCertificationForm onCancel={() => setIsAddingCertification(false)} />
              ) : (
                <Tabs defaultValue="all">
                  <TabsList>
                    <TabsTrigger value="all" className="gap-2">
                      <Trophy className="h-4 w-4" />
                      All Achievements
                    </TabsTrigger>
                    <TabsTrigger value="approved" className="gap-2">
                      <FileCheck className="h-4 w-4" />
                      Approved
                    </TabsTrigger>
                    <TabsTrigger value="pending">Pending</TabsTrigger>
                    <TabsTrigger value="rejected">Rejected</TabsTrigger>
                  </TabsList>

                  <TabsContent value="all" className="mt-6">
                    <CertificationList certifications={studentData.certifications} />
                  </TabsContent>
                  
                  <TabsContent value="approved" className="mt-6">
                    <CertificationList 
                      certifications={studentData.certifications.filter(
                        (cert: any) => cert.status === "approved"
                      )} 
                    />
                  </TabsContent>
                  
                  <TabsContent value="pending" className="mt-6">
                    <CertificationList 
                      certifications={studentData.certifications.filter(
                        (cert: any) => cert.status === "pending"
                      )} 
                    />
                  </TabsContent>
                  
                  <TabsContent value="rejected" className="mt-6">
                    <CertificationList 
                      certifications={studentData.certifications.filter(
                        (cert: any) => cert.status === "rejected"
                      )} 
                    />
                  </TabsContent>
                </Tabs>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <PointsOverview student={studentData} />
                <StudentRankings />
              </div>
            </>
          )}
        </>
      ) : (
        <AdminView />
      )}
    </div>
  );
};

const AdminView = () => {
  return (
    <div className="space-y-6">
      <Tabs defaultValue="students">
        <TabsList>
          <TabsTrigger value="students" className="gap-2">
            <Users className="h-4 w-4" />
            Students
          </TabsTrigger>
          <TabsTrigger value="pending">Pending Approvals</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>
        
        <TabsContent value="students" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Student Achievement Rankings</CardTitle>
              <CardDescription>
                View and manage student achievements
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StudentRankings isAdminView />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="pending" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Certifications</CardTitle>
              <CardDescription>
                Review and approve student submitted certifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CertificationList 
                certifications={
                  // Flatten all pending certifications from all students
                  sampleStudents.flatMap(student => 
                    student.certifications.filter(cert => cert.status === "pending")
                  )
                }
                isAdminView
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="reports" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Achievement Reports</CardTitle>
              <CardDescription>
                View analytics about student achievements and certifications
              </CardDescription>
            </CardHeader>
            <CardContent className="h-96 flex items-center justify-center">
              <p className="text-muted-foreground">Reports dashboard coming soon</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AchievementsPage;
