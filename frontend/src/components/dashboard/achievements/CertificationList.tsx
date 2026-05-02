
import { CertificationType, AchievementType } from "./achievementTypes";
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
  Trophy,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

type CertificationListProps = {
  items: (CertificationType | AchievementType)[];
  isAdminView?: boolean;
};

const CertificationList = ({ items, isAdminView = false }: CertificationListProps) => {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed rounded-xl bg-muted/30">
        <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center mb-6">
          <Trophy className="h-10 w-10 text-muted-foreground/40" />
        </div>
        <h3 className="text-xl font-semibold text-foreground">No records found</h3>
        <p className="text-muted-foreground mt-2 max-w-xs text-center">
          {isAdminView 
            ? "There are no pending submissions to review at this time." 
            : "Upload your professional certificates and competitive achievements to start building your profile."}
        </p>
      </div>
    );
  }

  const handleApprove = (id: string) => {
    toast.success(`Submission ${id} approved successfully`);
  };

  const handleReject = (id: string) => {
    toast.error(`Submission ${id} rejected`);
  };

  const getStatusBadge = (status: string) => {
    const s = status?.toLowerCase();
    switch (s) {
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
      {items.map((item) => {
        const isAchievement = item.type === 'achievement';
        
        return (
          <Card key={item.id} className="transition-all hover:shadow-md">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex gap-2">
                  <div className={`mt-1 h-8 w-8 rounded-full flex items-center justify-center ${isAchievement ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                    {isAchievement ? <Trophy className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                  </div>
                  <div>
                    <CardTitle className="text-base">
                      {isAchievement ? (item as AchievementType).eventName : (item as CertificationType).name}
                    </CardTitle>
                    <CardDescription>
                      {isAchievement 
                        ? (item as AchievementType).organizationName 
                        : `Issued by ${(item as CertificationType).issuer}`}
                      {" • "}
                      {new Date(item.date).toLocaleDateString()}
                    </CardDescription>
                  </div>
                </div>
                </div>
                {/* Status badges removed for zero-validation workflow */}
              </CardHeader>
            <CardContent className="py-2">
              {isAchievement ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {(item as AchievementType).tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  {(item as CertificationType).description || "No description provided"}
                  {(item as CertificationType).credentialId && (
                    <div className="mt-1 text-xs font-mono bg-muted p-1 rounded">
                      ID: {(item as CertificationType).credentialId}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
            <CardFooter className="pt-2 flex justify-between">
              {!isAchievement && (item as CertificationType).verificationUrl && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-primary hover:bg-primary/5 gap-1.5 h-8 font-semibold"
                  asChild
                >
                  <a href={(item as CertificationType).verificationUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Show Credential
                  </a>
                </Button>
              )}
              {/* Removed View Doc button as requested */}
              
              {isAdminView && item.status === "pending" && (
                <div className="flex gap-2 ml-auto">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => handleReject(item.id)}
                  >
                    Reject
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => handleApprove(item.id)}
                  >
                    Approve
                  </Button>
                </div>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
};

export default CertificationList;
