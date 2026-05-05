import React, { Suspense } from 'react';
import { GitHubCalendar } from 'react-github-calendar';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

interface GithubHeatmapProps {
  username: string;
  className?: string;
}

const GithubHeatmapSkeleton = () => (
  <Card className="w-full">
    <CardHeader className="pb-4 flex flex-row items-center justify-between">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-4 w-4 rounded-full" />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-[120px] w-full" />
      <div className="flex items-center justify-end gap-2 mt-4">
        <Skeleton className="h-3 w-8" />
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-3 w-3 rounded-[2px]" />
          ))}
        </div>
        <Skeleton className="h-3 w-8" />
      </div>
    </CardContent>
  </Card>
);

import { useTheme } from '@/contexts/ThemeContext';

const GithubHeatmap = ({ username, className }: GithubHeatmapProps) => {
  const { colorMode } = useTheme();
  
  if (!username) {
    return null;
  }

  // Determine the actual color scheme if system is selected
  const actualColorScheme = colorMode === 'system' 
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? 'dark' : 'light')
    : colorMode;

  // Normalize username to remove leading '@' if present
  const normalizedUsername = username.startsWith('@') ? username.slice(1) : username;

  return (
    <Card className={className}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-base">GitHub Contributions</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-3.5 w-3.5 text-muted-foreground cursor-pointer" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs text-[10px]">Shows public contributions from @{normalizedUsername} on GitHub over the past year.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent className="p-3">
        <div className="w-full overflow-x-auto pb-4 custom-scrollbar">
          <div className="min-w-[800px] lg:min-w-0 flex justify-center">
            <GitHubCalendar 
              username={normalizedUsername} 
              colorScheme={actualColorScheme as 'light' | 'dark'}
              theme={{
                light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
                dark: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
              }}
              blockSize={10}
              blockMargin={3}
              fontSize={12}
              showWeekdayLabels
              labels={{
                totalCount: "{{count}} contributions in the last year",
              }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default function GithubHeatmapWrapper(props: GithubHeatmapProps) {
  return (
    <Suspense fallback={<GithubHeatmapSkeleton />}>
      <GithubHeatmap {...props} />
    </Suspense>
  );
}
