import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, subDays, eachDayOfInterval, getDay } from "date-fns";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type ActivityCalendarProps = {
  activityData: Record<string, number>;
  className?: string;
};

const ActivityCalendar = ({ activityData, className }: ActivityCalendarProps) => {
  const currentDate = new Date();
  const totalDays = 364; // approx 52 weeks
  const startDate = subDays(currentDate, totalDays);

  const renderCalendarGrid = () => {
    const days = eachDayOfInterval({
      start: startDate,
      end: currentDate,
    });

    const columns: (Date | null)[][] = [];
    let currentColumn: (Date | null)[] = Array(7).fill(null);
    let monthLabels: { label: string; colIndex: number }[] = [];
    let lastMonth = -1;

    for (let i = 0; i < days.length; i++) {
      const day = days[i];
      const dayOfWeek = getDay(day); // 0 (Sun) to 6 (Sat)
      
      currentColumn[dayOfWeek] = day;

      if (dayOfWeek === 6 || i === days.length - 1) {
        // Record month label if it changed
        const firstDayInCol = currentColumn.find(d => d !== null);
        if (firstDayInCol) {
          const monthIndex = firstDayInCol.getMonth();
          if (monthIndex !== lastMonth) {
            monthLabels.push({ label: format(firstDayInCol, "MMM"), colIndex: columns.length });
            lastMonth = monthIndex;
          }
        }

        columns.push([...currentColumn]);
        currentColumn = Array(7).fill(null);
      }
    }

    return (
      <div className="flex flex-col gap-1 overflow-x-auto pb-2">
        <div className="min-w-max mx-auto">
          {/* Month labels */}
          <div className="flex text-[11px] text-muted-foreground ml-6 mb-1 relative h-4">
            {monthLabels.map((item, i) => (
              <div 
                key={i} 
                className="absolute" 
                style={{ left: `${item.colIndex * 16}px` }} 
              >
                {item.label}
              </div>
            ))}
          </div>
          
          <div className="flex">
            {/* Day labels (M, W, F) */}
            <div className="flex flex-col gap-[4px] mr-2 text-[10px] text-muted-foreground">
              <div className="h-3" />
              <div className="h-3 leading-3">M</div>
              <div className="h-3" />
              <div className="h-3 leading-3">W</div>
              <div className="h-3" />
              <div className="h-3 leading-3">F</div>
              <div className="h-3" />
            </div>
            
            {/* Grid */}
            <div className="flex gap-[4px]">
              {columns.map((column, colIndex) => (
                <div key={colIndex} className="flex flex-col gap-[4px]">
                  {column.map((day, rowIndex) => {
                    if (!day) return <div key={rowIndex} className="w-3 h-3 rounded-[2px] bg-transparent" />;
                    
                    const dateKey = format(day, "yyyy-MM-dd");
                    const activityLevel = activityData[dateKey] || 0;
                    
                    let bgColor = "bg-[#1e1e1e] dark:bg-[#1e1e1e] bg-muted";
                    if (activityLevel > 0) {
                      if (activityLevel === 1) bgColor = "bg-[#0e4429]";
                      else if (activityLevel === 2) bgColor = "bg-[#006d32]";
                      else if (activityLevel === 3) bgColor = "bg-[#26a641]";
                      else bgColor = "bg-[#39d353]";
                    }
                    
                    const formattedDate = format(day, "MMM d, yyyy");
                    const tooltip = `${activityLevel > 0 ? activityLevel : "No"} activity on ${formattedDate}`;
                    
                    return (
                      <TooltipProvider key={rowIndex}>
                        <Tooltip delayDuration={150}>
                          <TooltipTrigger asChild>
                            <div className={`w-3 h-3 rounded-[2px] ${bgColor} cursor-pointer hover:ring-1 hover:ring-primary transition-all duration-200`} />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">{tooltip}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-end gap-2 mt-4 min-w-max">
          <div className="text-[11px] text-muted-foreground mr-1">Less</div>
          {[0, 1, 2, 3, 4].map((level) => (
            <div 
              key={level} 
              className={`w-3 h-3 rounded-[2px] ${
                level === 0 ? 'bg-muted dark:bg-[#1e1e1e]' : 
                level === 1 ? 'bg-[#0e4429]' : 
                level === 2 ? 'bg-[#006d32]' :
                level === 3 ? 'bg-[#26a641]' : 'bg-[#39d353]'
              }`} 
            />
          ))}
          <div className="text-[11px] text-muted-foreground ml-1">More</div>
        </div>
      </div>
    );
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Activity Calendar</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs text-xs">Shows your activity over the past year. Darker squares indicate more activity on that day.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent>
        {renderCalendarGrid()}
      </CardContent>
    </Card>
  );
};

export default ActivityCalendar;

