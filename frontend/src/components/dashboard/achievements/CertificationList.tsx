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

const CertificationList = ({ items, isAdminView = false }: CertificationListProps) => {
  if (!items.length) {
    return null; // Parent handles empty state
  }

  return (
    <div className="divide-y divide-border/30">
      {items.map((item) => {
        const isAchievement = item.type === 'achievement';
        const cert = item as CertificationType;
        const achieve = item as AchievementType;
        
        return (
          <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-muted/40 transition-all group/item">
            {/* Icon Box */}
            <div className={`p-2.5 rounded-xl shrink-0 border transition-transform group-hover/item:scale-110 ${
              isAchievement 
                ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' 
                : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
            }`}>
              {isAchievement ? (
                <Trophy className="w-4 h-4" />
              ) : (
                <div className="flex items-center justify-center">
                  {cert.issuer?.toLowerCase().includes('udemy') ? (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0L5.81 3.55v13.33L12 20.44l6.19-3.56V3.55L12 0zm0 15.65l-3.35-1.92V6.63L12 4.71l3.35 1.92v7.1l-3.35 1.92z"/>
                    </svg>
                  ) : cert.issuer?.toLowerCase().includes('google') ? (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.91 3.23-1.91 4.23-1.24 1.24-3.13 2.58-6.93 2.58-6.03 0-10.73-4.88-10.73-10.91S5.45 1.1 11.48 1.1c3.26 0 5.6 1.28 7.37 2.97l2.31-2.31C19.16 0 16.14-1.1 11.48-1.1 5.24-1.1 0 4.02 0 10.27s5.24 11.37 11.48 11.37c3.42 0 6.01-1.13 8.08-3.29 2.1-2.11 2.76-5.07 2.76-7.44 0-.71-.05-1.39-.16-2.03h-9.68z"/>
                    </svg>
                  ) : (
                    <Shield className="w-4 h-4" />
                  )}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground group-hover/item:text-primary transition-colors leading-tight">
                    {isAchievement ? achieve.eventName : cert.name}
                  </h4>
                </div>
                
                <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
                  <p className="text-[11px] text-muted-foreground truncate">
                    {isAchievement ? achieve.organizationName : cert.issuer}
                  </p>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
                    <Calendar className="w-3 h-3" />
                    {new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}
                  </div>
                </div>

                {!isAchievement && cert.credentialId && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-[9px] font-mono text-muted-foreground uppercase tracking-wider opacity-50">ID:</span>
                    <span className="text-[10px] font-mono text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded border border-border/50">
                      {cert.credentialId}
                    </span>
                  </div>
                )}

                {isAchievement && achieve.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {achieve.tags.map((tag, i) => (
                      <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/50">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {!isAchievement && cert.verificationUrl && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-8 text-[10px] px-3 bg-muted/50 border-border hover:bg-muted text-muted-foreground hover:text-blue-500 gap-1.5 hidden sm:flex"
                  asChild
                >
                  <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="w-3 h-3" />
                    Credential
                  </a>
                </Button>
              )}
              
              {/* Optional delete or manage buttons could go here */}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CertificationList;
