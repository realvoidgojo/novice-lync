
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, subMonths, eachDayOfInterval, getDay, addDays } from "date-fns";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type ActivityCalendarProps = {
  activityData: Record<string, number>;
  className?: string;
};

const ActivityCalendar = ({ activityData, className }: ActivityCalendarProps) => {
  const currentDate = new Date();
  // Get date 12 months ago
  const startDate = subMonths(currentDate, 11);
  startDate.setDate(1); // Start from first day of the month

  // Generate months for display
  const months = [];
  for (let i = 0; i < 12; i++) {
    const monthDate = addDays(startDate, i * 30);
    months.push(format(monthDate, "MMM"));
  }

  // Create a grid of cells representing days
  const renderCalendarGrid = () => {
    // First, create an array for weekdays (0 = Sunday, 1 = Monday, etc.)
    const weekdays = Array.from({ length: 7 });

    // Calculate the number of days to display (approx. 52 weeks = 1 year)
    const totalDays = 52 * 7;
    
    // Get all days in the interval
    const days = eachDayOfInterval({
      start: subMonths(currentDate, 12),
      end: currentDate,
    }).slice(-totalDays);

    // Create a 7xN grid (7 days per week, N weeks)
    // First, group days by week (column)
    const columns = [];
    let currentColumn = [];
    
    for (let i = 0; i < days.length; i++) {
      const day = days[i];
      const dayOfWeek = getDay(day); // 0 = Sunday, 1 = Monday, etc.
      
      // Add to the current column
      currentColumn[dayOfWeek] = day;
      
      // If it's the last day of the week, start a new column
      if (dayOfWeek === 6 || i === days.length - 1) {
        columns.push([...currentColumn]);
        currentColumn = Array(7).fill(null);
      }
    }

    return (
      <div className="flex flex-col gap-1">
        <div className="grid grid-cols-1 gap-1">
          <div className="flex justify-between px-1 text-xs text-muted-foreground">
            {months.map((month, index) => (
              <div key={index} className="flex-1 text-center">{month}</div>
            ))}
          </div>
        </div>
        
        <div className="flex">
          <div className="grid grid-rows-7 gap-1 mr-2 text-xs text-muted-foreground">
            <div className="h-3">M</div>
            <div className="h-3">W</div>
            <div className="h-3"></div>
            <div className="h-3">F</div>
            <div className="h-3"></div>
            <div className="h-3"></div>
            <div className="h-3">S</div>
          </div>
          
          <div className="grid grid-flow-col gap-1 auto-cols-min">
            {columns.map((column, colIndex) => (
              <div key={colIndex} className="grid grid-rows-7 gap-1">
                {Array.from({ length: 7 }).map((_, rowIndex) => {
                  const day = column[rowIndex];
                  
                  if (!day) return <div key={rowIndex} className="w-3 h-3" />;
                  
                  const dateKey = format(day, "yyyy-MM-dd");
                  const activityLevel = activityData[dateKey] || 0;
                  
                  // Determine color based on activity level
                  let bgColor = "bg-[#1e1e1e]"; // Base color for no activity
                  if (activityLevel > 0) {
                    if (activityLevel === 1) bgColor = "bg-[#0e4429]";
                    else if (activityLevel === 2) bgColor = "bg-[#006d32]";
                    else if (activityLevel === 3) bgColor = "bg-[#26a641]";
                    else bgColor = "bg-[#39d353]"; // Maximum activity
                  }
                  
                  const formattedDate = format(day, "MMM d, yyyy");
                  const tooltip = `${activityLevel} activity on ${formattedDate}`;
                  
                  return (
                    <TooltipProvider key={rowIndex}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className={`w-3 h-3 rounded-sm ${bgColor} cursor-pointer`} />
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
        
        <div className="flex items-center justify-end gap-2 mt-2">
          <div className="text-xs text-muted-foreground mr-2">Less</div>
          {[0, 1, 2, 3, 4].map((level) => (
            <div 
              key={level} 
              className={`w-3 h-3 rounded-sm ${
                level === 0 ? 'bg-[#1e1e1e]' : 
                level === 1 ? 'bg-[#0e4429]' : 
                level === 2 ? 'bg-[#006d32]' :
                level === 3 ? 'bg-[#26a641]' : 'bg-[#39d353]'
              }`} 
            />
          ))}
          <div className="text-xs text-muted-foreground ml-2">More</div>
        </div>
      </div>
    );
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Activity Calendar</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground" />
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
