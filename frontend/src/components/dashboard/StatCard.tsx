import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

type StatCardProps = {
  title: string;
  value: string | number;
  icon: LucideIcon;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
};

const StatCard = ({ title, value, icon: Icon, subtitle, trend, className }: StatCardProps) => {
  return (
    <Card className={cn("transition-all hover:bg-muted/10 border-border/40 shadow-sm overflow-hidden", className)}>
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-[10px] sm:text-sm font-bold uppercase tracking-tight text-muted-foreground/70">
            <Icon className="h-3 w-3 sm:h-4 sm:w-4 text-primary/70" />
            <span className="truncate">{title}</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1 sm:mt-2">
            <h3 className="text-xl sm:text-3xl font-bold tracking-tight">{value}</h3>
            {trend && (
              <span className={cn(
                "text-xs font-medium",
                trend.isPositive ? "text-emerald-500" : "text-rose-500"
              )}>
                {trend.isPositive ? "+" : "-"}{Math.abs(trend.value)}%
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[9px] sm:text-xs text-muted-foreground/60 mt-0.5 sm:mt-1 line-clamp-1">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;
