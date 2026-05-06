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
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {items.map((item) => {
        const isAchievement = item.type === 'achievement';
        const cert = item as CertificationType;
        const achieve = item as AchievementType;
        const status = getStatusConfig(item.status || 'pending');

        return (
          <div 
            key={item.id} 
            className="group relative flex flex-col p-5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-md transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:shadow-primary/5 hover:border-primary/20 overflow-hidden"
          >
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
            
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className={`p-3 rounded-xl border transition-colors ${
                isAchievement 
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 group-hover:border-amber-500/40' 
                  : 'bg-blue-500/10 text-blue-500 border-blue-500/20 group-hover:border-blue-500/40'
              }`}>
                {isAchievement ? (
                  <Trophy className="w-5 h-5" />
                ) : (
                  <div className="flex items-center justify-center">
                    {cert.issuer?.toLowerCase().includes('udemy') ? (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0L5.81 3.55v13.33L12 20.44l6.19-3.56V3.55L12 0zm0 15.65l-3.35-1.92V6.63L12 4.71l3.35 1.92v7.1l-3.35 1.92z"/>
                      </svg>
                    ) : cert.issuer?.toLowerCase().includes('google') ? (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.91 3.23-1.91 4.23-1.24 1.24-3.13 2.58-6.93 2.58-6.03 0-10.73-4.88-10.73-10.91S5.45 1.1 11.48 1.1c3.26 0 5.6 1.28 7.37 2.97l2.31-2.31C19.16 0 16.14-1.1 11.48-1.1 5.24-1.1 0 4.02 0 10.27s5.24 11.37 11.48 11.37c3.42 0 6.01-1.13 8.08-3.29 2.1-2.11 2.76-5.07 2.76-7.44 0-.71-.05-1.39-.16-2.03h-9.68z"/>
                      </svg>
                    ) : (
                      <Award className="w-5 h-5" />
                    )}
                  </div>
                )}
              </div>

              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${status.className}`}>
                {status.icon}
                {status.label}
              </div>
            </div>

            <div className="flex-1 relative z-10">
              <h4 className="text-base font-bold text-foreground mb-1 leading-tight group-hover:text-primary transition-colors line-clamp-2">
                {isAchievement ? achieve.eventName : cert.name}
              </h4>
              <p className="text-xs text-muted-foreground font-medium mb-3">
                {isAchievement ? achieve.organizationName : cert.issuer}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-auto pt-3 border-t border-border/30">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
                  <Calendar className="w-3.5 h-3.5 opacity-60" />
                  {new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}
                </div>
                
                {!isAchievement && cert.credentialId && (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono">
                    <Shield className="w-3.5 h-3.5 opacity-60" />
                    <span className="opacity-50">ID:</span>
                    <span className="truncate max-w-[80px]">{cert.credentialId}</span>
                  </div>
                )}
              </div>

              {isAchievement && achieve.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {achieve.tags.slice(0, 3).map((tag, i) => (
                    <span key={i} className="text-[9px] px-2 py-0.5 rounded bg-muted/50 text-muted-foreground border border-border/50">
                      #{tag}
                    </span>
                  ))}
                  {achieve.tags.length > 3 && (
                    <span className="text-[9px] text-muted-foreground self-center">+{achieve.tags.length - 3}</span>
                  )}
                </div>
              )}
            </div>

            {/* Actions overlay */}
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-20">
              {!isAchievement && cert.verificationUrl && (
                <Button 
                  size="icon"
                  variant="ghost" 
                  className="h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm border border-border/50 hover:bg-primary hover:text-primary-foreground"
                  asChild
                >
                  <a href={cert.verificationUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CertificationList;
