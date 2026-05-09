import { CertificationType, AchievementType } from "./achievementTypes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  Clock,
  XCircle,
  Award,
  Trophy,
  ExternalLink,
  Calendar,
  Shield,
  Trash2
} from "lucide-react";

const getStatusConfig = (status: string) => {
  const upperStatus = status?.toUpperCase();
  switch (upperStatus) {
    case 'APPROVED':
      return { icon: <CheckCircle className="w-3 h-3" />, label: 'Approved', className: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
    case 'REJECTED':
      return { icon: <XCircle className="w-3 h-3" />, label: 'Rejected', className: 'bg-red-500/10 text-red-500 border-red-500/20' };
    default:
      return { icon: <Clock className="w-3 h-3" />, label: 'Pending', className: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
  }
};

type CertificationListProps = {
  items: (CertificationType | AchievementType)[];
  isAdminView?: boolean;
};

const CertificationList = ({ items }: CertificationListProps) => {
  if (!items.length) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {items.map((item) => {
        const isAchievement = item.type === 'achievement';
        const cert = item as CertificationType;
        const achieve = item as AchievementType;
        return (
          <div 
            key={item.id} 
            className={`group relative flex flex-col sm:flex-row items-start sm:items-center p-4 md:p-6 rounded-2xl border transition-all duration-300 hover:shadow-xl ${
              isAchievement 
                ? 'bg-amber-500/[0.03] border-amber-500/20 hover:border-amber-500/40' 
                : 'bg-blue-500/[0.03] border-blue-500/20 hover:border-blue-500/40'
            }`}
          >
            <div className={`p-3 md:p-4 rounded-2xl border mb-4 sm:mb-0 sm:mr-6 transition-transform group-hover:scale-110 shrink-0 ${
              isAchievement 
                ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' 
                : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
            }`}>
              {isAchievement ? (
                <Trophy className="w-6 h-6 md:w-8 md:h-8" />
              ) : (
                <div className="flex items-center justify-center">
                  {cert.issuer?.toLowerCase().includes('udemy') ? (
                    <svg className="w-6 h-6 md:w-8 md:h-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0L5.81 3.55v13.33L12 20.44l6.19-3.56V3.55L12 0zm0 15.65l-3.35-1.92V6.63L12 4.71l3.35 1.92v7.1l-3.35 1.92z"/>
                    </svg>
                  ) : cert.issuer?.toLowerCase().includes('google') ? (
                    <svg className="w-6 h-6 md:w-8 md:h-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.91 3.23-1.91 4.23-1.24 1.24-3.13 2.58-6.93 2.58-6.03 0-10.73-4.88-10.73-10.91S5.45 1.1 11.48 1.1c3.26 0 5.6 1.28 7.37 2.97l2.31-2.31C19.16 0 16.14-1.1 11.48-1.1 5.24-1.1 0 4.02 0 10.27s5.24 11.37 11.48 11.37c3.42 0 6.01-1.13 8.08-3.29 2.1-2.11 2.76-5.07 2.76-7.44 0-.71-.05-1.39-.16-2.03h-9.68z"/>
                    </svg>
                  ) : (
                    <Award className="w-6 h-6 md:w-8 md:h-8" />
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pr-4">
              <div className="flex items-start justify-between gap-4 mb-1">
                <h4 className="text-base md:text-lg font-bold text-foreground leading-tight">
                  {isAchievement ? achieve.eventName : cert.name}
                </h4>
                {!isAchievement && cert.verificationUrl && (
                  <Button 
                    size="icon"
                    variant="ghost" 
                    className="h-6 w-6 rounded-full hover:bg-primary/10 hover:text-primary shrink-0 mt-0.5"
                    asChild
                  >
                    <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </Button>
                )}
              </div>
              
              <p className="text-sm text-muted-foreground font-medium mb-3">
                {isAchievement ? achieve.organizationName : cert.issuer}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-md">
                  <Calendar className="w-3.5 h-3.5 opacity-60" />
                  {new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}
                </div>
                
                {!isAchievement && cert.credentialId && (
                  <div className="flex items-center gap-1.5 text-[10px] md:text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-md max-w-full">
                    <Shield className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    <span className="font-mono break-all truncate sm:overflow-visible sm:whitespace-normal">{cert.credentialId}</span>
                  </div>
                )}

                {isAchievement && achieve.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {achieve.tags.map((tag, i) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 font-medium">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CertificationList;
