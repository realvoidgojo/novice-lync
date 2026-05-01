import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Award, Trophy } from "lucide-react";

const AdminCertifications = () => {
  const [certifications, setCertifications] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);
  const [isLoadingAchievements, setIsLoadingAchievements] = useState(true);

  useEffect(() => {
    fetchCertifications();
    fetchAchievements();
  }, []);

  const fetchCertifications = async () => {
    setIsLoadingCerts(true);
    try {
      const response = await api.get("/admin/certifications");
      setCertifications(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Error fetching certifications", error);
      toast.error("Failed to load certifications");
      setCertifications([]);
    } finally {
      setIsLoadingCerts(false);
    }
  };

  const fetchAchievements = async () => {
    setIsLoadingAchievements(true);
    try {
      const response = await api.get("/admin/achievements");
      setAchievements(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Error fetching achievements", error);
      toast.error("Failed to load achievements");
      setAchievements([]);
    } finally {
      setIsLoadingAchievements(false);
    }
  };

  const handleCertAction = async (certId: string, action: "APPROVED" | "REJECTED") => {
    try {
      await api.patch(`/admin/certifications/${certId}/approve`, { status: action });
      if (action === "APPROVED") {
        toast.success("Certification approved — it is now permanent on the student's profile.");
      } else {
        toast.success("Certification rejected and removed from the student's profile.");
      }
      fetchCertifications();
    } catch (error) {
      toast.error("Failed to update certification status");
    }
  };

  const handleAchievementAction = async (achievementId: string, action: "APPROVED" | "REJECTED") => {
    try {
      await api.patch(`/admin/achievements/${achievementId}/approve`, { status: action });
      if (action === "APPROVED") {
        toast.success("Achievement approved — it is now permanent on the student's profile.");
      } else {
        toast.success("Achievement rejected and removed from the student's profile.");
      }
      fetchAchievements();
    } catch (error) {
      toast.error("Failed to update achievement status");
    }
  };

  const pendingCerts = certifications.filter(c => c.status === "PENDING").length;
  const pendingAchievements = achievements.filter(a => a.status === "PENDING").length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Approvals</h2>
          <p className="text-muted-foreground mt-1">
            Review student submissions. Approved items are permanently saved; rejected items are removed.
          </p>
        </div>
        <div className="flex gap-3">
          {pendingCerts > 0 && (
            <Badge variant="secondary" className="text-sm px-3 py-1">
              <Award className="h-3 w-3 mr-1" />
              {pendingCerts} cert{pendingCerts !== 1 ? "s" : ""} pending
            </Badge>
          )}
          {pendingAchievements > 0 && (
            <Badge variant="secondary" className="text-sm px-3 py-1">
              <Trophy className="h-3 w-3 mr-1" />
              {pendingAchievements} achievement{pendingAchievements !== 1 ? "s" : ""} pending
            </Badge>
          )}
        </div>
      </div>

      <Tabs defaultValue="certifications">
        <TabsList>
          <TabsTrigger value="certifications" className="flex gap-2">
            <Award className="h-4 w-4" />
            Certifications
            {pendingCerts > 0 && (
              <span className="ml-1 bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5">
                {pendingCerts}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="achievements" className="flex gap-2">
            <Trophy className="h-4 w-4" />
            Achievements
            {pendingAchievements > 0 && (
              <span className="ml-1 bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5">
                {pendingAchievements}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Certifications Tab */}
        <TabsContent value="certifications">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Certifications</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingCerts ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Certification</TableHead>
                      <TableHead>Issuer</TableHead>
                      <TableHead>Domain</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {certifications.map((cert) => (
                      <TableRow key={cert.id}>
                        <TableCell className="font-medium">
                          {cert.user?.fullName || cert.user?.email || "Unknown"}
                        </TableCell>
                        <TableCell>{cert.name}</TableCell>
                        <TableCell>{cert.issuer}</TableCell>
                        <TableCell>{cert.domain}</TableCell>
                        <TableCell>
                          {cert.date ? new Date(cert.date).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              cert.status === "APPROVED"
                                ? "default"
                                : cert.status === "REJECTED"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {cert.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          {cert.status === "PENDING" && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => handleCertAction(cert.id, "APPROVED")}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleCertAction(cert.id, "REJECTED")}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {certifications.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No certifications submitted yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Achievements Tab */}
        <TabsContent value="achievements">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAchievements ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Event Name</TableHead>
                      <TableHead>Organization</TableHead>
                      <TableHead>Tags</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {achievements.map((ach) => (
                      <TableRow key={ach.id}>
                        <TableCell className="font-medium">
                          {ach.user?.fullName || ach.user?.email || "Unknown"}
                        </TableCell>
                        <TableCell>{ach.eventName}</TableCell>
                        <TableCell>{ach.organizationName}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(ach.tags || []).map((tag: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          {ach.createdAt ? new Date(ach.createdAt).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              ach.status === "APPROVED"
                                ? "default"
                                : ach.status === "REJECTED"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {ach.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          {ach.status === "PENDING" && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => handleAchievementAction(ach.id, "APPROVED")}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleAchievementAction(ach.id, "REJECTED")}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {achievements.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No achievements submitted yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminCertifications;
