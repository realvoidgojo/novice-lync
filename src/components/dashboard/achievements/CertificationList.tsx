
import { CertificationType } from "./achievementTypes";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Download,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  Award,
} from "lucide-react";
import { toast } from "sonner";

type CertificationListProps = {
  certifications: CertificationType[];
  isAdminView?: boolean;
};

const CertificationList = ({ certifications, isAdminView = false }: CertificationListProps) => {
  if (!certifications.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 border border-dashed rounded-lg">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">No certifications found</h3>
        <p className="text-muted-foreground mt-1">
          {isAdminView 
            ? "There are no pending certifications to review" 
            : "Upload your certificates and achievements to get started"}
        </p>
      </div>
    );
  }

  const handleApprove = (id: string) => {
    toast.success(`Certification ${id} approved successfully`);
  };

  const handleReject = (id: string) => {
    toast.error(`Certification ${id} rejected`);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-green-500 hover:bg-green-600">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="outline" className="border-amber-400 text-amber-500">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {certifications.map((cert) => (
        <Card key={cert.id} className="transition-all hover:shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-base">{cert.name}</CardTitle>
                <CardDescription>
                  Issued by {cert.issuer} on{" "}
                  {new Date(cert.issueDate).toLocaleDateString()}
                </CardDescription>
              </div>
              {getStatusBadge(cert.status)}
            </div>
          </CardHeader>
          <CardContent className="py-2">
            <div className="text-sm text-muted-foreground mb-2">
              {cert.description}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary">{cert.domain}</Badge>
              <Badge variant="outline" className="gap-1 ml-auto">
                <Award className="h-3 w-3" />
                {cert.points} points
              </Badge>
            </div>
          </CardContent>
          <CardFooter className="pt-2 flex justify-between">
            <Button variant="outline" size="sm" className="gap-1">
              <Download className="h-3 w-3" />
              View
            </Button>
            
            {isAdminView && cert.status === "pending" && (
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleReject(cert.id)}
                >
                  Reject
                </Button>
                <Button 
                  size="sm" 
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => handleApprove(cert.id)}
                >
                  Approve
                </Button>
              </div>
            )}
          </CardFooter>
        </Card>
      ))}
    </div>
  );
};

export default CertificationList;
