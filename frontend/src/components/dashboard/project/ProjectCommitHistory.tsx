import { useState, useMemo, useEffect } from "react";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  GitCommit, 
  RefreshCw, 
  Copy, 
  Code2, 
  ChevronDown, 
  User as UserIcon, 
  Clock, 
  History,
  CheckCircle2,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { format, subDays } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ProjectCommitHistoryProps {
  projectId: string;
  repoUrl: string;
}

const ProjectCommitHistory = ({ repoUrl, projectId }: ProjectCommitHistoryProps) => {
  const [selectedBranch, setSelectedBranch] = useState<string>("main");
  const [selectedAuthor, setSelectedAuthor] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<string>("all");

  // Fetch Branches
  const { data: branches } = useQuery({
    queryKey: ['repoBranches', repoUrl, projectId],
    queryFn: () => api.get(`/github/branches?repoUrl=${repoUrl}&projectId=${projectId}`),
    enabled: !!repoUrl,
  });

  // Fetch Collaborators
  const { data: collaborators } = useQuery({
    queryKey: ['repoCollaborators', repoUrl, projectId],
    queryFn: () => api.get(`/github/collaborators?repoUrl=${repoUrl}&projectId=${projectId}`),
    enabled: !!repoUrl,
  });

  const sinceDate = useMemo(() => {
    if (timeRange === "all") return undefined;
    const now = new Date();
    if (timeRange === "7d") return subDays(now, 7).toISOString();
    if (timeRange === "30d") return subDays(now, 30).toISOString();
    return undefined;
  }, [timeRange]);

  // Fetch Commits with filters
  const { 
    data, 
    isLoading, 
    isError, 
    error, 
    refetch, 
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ['projectCommits', repoUrl, selectedBranch, selectedAuthor, timeRange, projectId],
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ 
        repoUrl, 
        page: pageParam.toString(), 
        perPage: "30" 
      });
      if (projectId) params.append("projectId", projectId);
      if (selectedBranch && selectedBranch !== "all") params.append("branch", selectedBranch);
      if (selectedAuthor && selectedAuthor !== "all") params.append("author", selectedAuthor);
      if (sinceDate) params.append("since", sinceDate);
      return api.get(`/github/commits?${params.toString()}`);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage: any, allPages: any[]) => {
      const totalLoaded = allPages.length * 30;
      return totalLoaded < lastPage.total ? allPages.length + 1 : undefined;
    },
    enabled: !!repoUrl,
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Commit hash copied!");
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-xl bg-destructive/5 border-destructive/20 mt-6 lg:mx-auto max-w-4xl">
        <div className="bg-destructive/10 p-4 rounded-full mb-4">
          <History size={32} className="text-destructive/70" />
        </div>
        <h3 className="text-lg font-bold text-destructive mb-2">Failed to load commits</h3>
        <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
          We couldn't fetch the commit history. Please verify the GitHub repository exists and that the Novice Lync GitHub App has access to it.
        </p>
        <Button variant="outline" onClick={() => refetch()}>Try Again</Button>
      </div>
    );
  }

  // Flatten and group commits by date
  const commitList = data?.pages.flatMap(page => Array.isArray(page) ? page : (page.commits || [])) || [];
  const totalCommits = data?.pages[0]?.total || commitList.length;

  const groupedCommits = commitList.reduce((acc: any, commit: any) => {
    const date = format(new Date(commit.date), 'MMMM d, yyyy');
    if (!acc[date]) acc[date] = [];
    acc[date].push(commit);
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header / Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/30 p-4 rounded-xl border border-muted/50 shadow-sm -sm">
        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 px-3 gap-2 bg-background/50 border-muted">
                <History size={14} className="text-muted-foreground" />
                <span className="font-semibold text-xs">{selectedBranch || "main"}</span>
                <ChevronDown size={14} className="text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-[200px]">
              <DropdownMenuLabel className="text-xs">Switch Branch</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {branches?.map((branch: string) => (
                <DropdownMenuItem key={branch} onClick={() => setSelectedBranch(branch)} className="text-xs">
                  <GitCommit size={14} className="mr-2" />
                  {branch}
                </DropdownMenuItem>
              ))}
              {!branches && <div className="p-4 text-center text-[10px] text-muted-foreground">Loading branches...</div>}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="h-4 w-[1px] bg-muted mx-1 hidden md:block" />
          
          <p className="text-[11px] font-medium text-muted-foreground hidden lg:block uppercase tracking-wider">
            {totalCommits} commits
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Select value={selectedAuthor} onValueChange={setSelectedAuthor}>
            <SelectTrigger className="h-9 w-[140px] bg-background/50 text-xs border-muted">
              <UserIcon size={14} className="mr-2 text-muted-foreground" />
              <SelectValue placeholder="All users" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All users</SelectItem>
              {collaborators?.map((c: any) => (
                <SelectItem key={c.login} value={c.login} className="text-xs">{c.login}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="h-9 w-[130px] bg-background/50 text-xs border-muted">
              <Clock size={14} className="mr-2 text-muted-foreground" />
              <SelectValue placeholder="All time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All time</SelectItem>
              <SelectItem value="7d" className="text-xs">Last 7 days</SelectItem>
              <SelectItem value="30d" className="text-xs">Last 30 days</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="ghost" size="icon" onClick={() => refetch()} disabled={isRefetching} className="h-9 w-9">
            <RefreshCw size={14} className={isRefetching ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      {/* Commit List Container */}
      <div className="border border-muted/50 rounded-xl overflow-hidden bg-background/40 shadow-sm border border-border/50">
        {groupedCommits && Object.entries(groupedCommits).map(([date, dateCommits]: [string, any]) => (
          <div key={date}>
            <div className="bg-muted/30 px-6 py-3 border-b border-muted/50">
              <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.1em]">
                <GitCommit size={12} className="text-primary/70" />
                Commits on {date}
              </div>
            </div>
            
            <div className="divide-y divide-muted/30">
              {dateCommits.map((commit: any) => (
                <div key={commit.sha} className="p-4 sm:p-6 hover:bg-primary/[0.03] transition-all group">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex gap-3 sm:gap-4 flex-1 min-w-0">
                      <Avatar className="h-8 w-8 sm:h-10 sm:w-10 mt-1 border border-muted shadow-sm ring-1 ring-background shrink-0">
                        <AvatarImage src={commit.author.avatar} />
                        <AvatarFallback className="bg-muted text-[10px] font-bold">{commit.author.login[0]}</AvatarFallback>
                      </Avatar>
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                           <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors cursor-pointer break-words leading-snug">
                             {commit.message}
                           </h4>
                           <div className="flex items-center gap-1 text-[9px] text-green-500 bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded-full font-black uppercase tracking-tight">
                             <CheckCircle2 size={10} />
                             <span>Verified</span>
                           </div>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="font-bold text-foreground/80 hover:text-primary transition-colors cursor-pointer">{commit.author.login}</span>
                          <span className="opacity-60 font-medium">committed on {format(new Date(commit.date), 'MMM d, yyyy')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 mt-2 sm:mt-0 pt-2 sm:pt-0 border-t border-muted/20 sm:border-none">
                      <div className="flex items-center gap-1 bg-muted/50 hover:bg-muted/80 transition-colors px-2 py-1 rounded-md font-mono text-[11px] border border-muted/50">
                         <span className="text-muted-foreground tracking-tight">{commit.sha.substring(0, 7)}</span>
                         <Button variant="ghost" size="icon" className="h-4 w-4 hover:bg-background/80" onClick={() => copyToClipboard(commit.sha)}>
                           <Copy size={10} />
                         </Button>
                      </div>
                      <Button variant="outline" size="sm" className="h-8 gap-2 bg-background/50 border-muted group-hover:bg-primary/10 group-hover:border-primary/30 transition-all text-xs" asChild>
                        <a href={commit.url} target="_blank" rel="noreferrer">
                          <span className="sm:hidden">View Detail</span>
                          <ExternalLink size={14} />
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {hasNextPage && (
          <div className="p-8 flex justify-center border-t border-muted/30 bg-muted/10">
            <Button 
              variant="outline" 
              onClick={() => fetchNextPage()} 
              disabled={isFetchingNextPage}
              className="px-12 h-10 rounded-full border-primary/20 hover:bg-primary/5 hover:border-primary/40 gap-2"
            >
              {isFetchingNextPage ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <ChevronDown size={14} />
              )}
              {isFetchingNextPage ? "Loading..." : "Load More Commits"}
            </Button>
          </div>
        )}

        {commitList.length === 0 && (
          <div className="py-32 flex flex-col items-center justify-center text-center px-4">
            <div className="bg-primary/5 p-6 rounded-full mb-6 ring-1 ring-primary/20">
               <History size={48} className="text-primary/40" />
            </div>
            <h3 className="text-xl font-bold tracking-tight">Empty selection</h3>
            <p className="text-muted-foreground max-w-xs mt-3 text-sm leading-relaxed">
               No commits matched the filters. Try switching branches or expanding the time range.
            </p>
            <Button variant="outline" className="mt-8 px-8 h-10 rounded-full border-muted hover:bg-muted/50" onClick={() => {
              setSelectedBranch("main");
              setSelectedAuthor("all");
              setTimeRange("all");
            }}>
               Reset All Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectCommitHistory;
