import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Github, GitCommit, GitPullRequest, Activity, ExternalLink, ShieldCheck } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

interface ProjectGitHubInsightsProps {
  projectId: string;
  projectRepository?: string;
  isGithubAppConnected: boolean;
}

const ProjectGitHubInsights = ({ projectId, projectRepository, isGithubAppConnected }: ProjectGitHubInsightsProps) => {
  const queryClient = useQueryClient();
  const [repoUrl, setRepoUrl] = useState(projectRepository || "");
  const [isEditingUrl, setIsEditingUrl] = useState(!projectRepository);

  // Mutation to save project repository
  const saveRepoMutation = useMutation({
    mutationFn: (newUrl: string) => api.patch(`/dashboard/projects/${projectId}`, { repository: newUrl }),
    onSuccess: () => {
      toast.success("GitHub repository linked to project");
      setIsEditingUrl(false);
      queryClient.invalidateQueries({ queryKey: ['projectDetails', projectId] });
    },
    onError: () => toast.error("Failed to save repository URL")
  });

  const handleSaveRepo = () => {
    if (!repoUrl) return;
    saveRepoMutation.mutate(repoUrl);
  };

  // Query to fetch insights if repourl is saved
  const { data: insights, isLoading, isError, error } = useQuery({
    queryKey: ['githubInsights', projectRepository],
    queryFn: async () => await api.get(`/github/insights?repoUrl=${projectRepository}`),
    enabled: !!projectRepository && isGithubAppConnected,
    retry: false
  });

  if (!isGithubAppConnected) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <div className="bg-primary/10 p-4 rounded-full mb-4">
            <Github size={40} className="text-primary" />
          </div>
          <h3 className="text-xl font-bold mb-2">Connect Your GitHub Account</h3>
          <p className="text-muted-foreground max-w-md mx-auto mb-6">
            You need to install the Novice Lync GitHub App to view project insights and integrity scores.
          </p>
          <Button onClick={() => window.open("https://github.com/apps/novice-lync-project-validator/installations/new", "_blank")}>
            Connect GitHub
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Github size={20} /> Repository Connection
          </CardTitle>
          <CardDescription>Link the GitHub repository for this project to track its integrity.</CardDescription>
        </CardHeader>
        <CardContent>
          {isEditingUrl ? (
            <div className="flex gap-2">
              <Input 
                placeholder="https://github.com/username/repository" 
                value={repoUrl} 
                onChange={(e) => setRepoUrl(e.target.value)}
                className="max-w-md"
              />
              <Button onClick={handleSaveRepo} disabled={saveRepoMutation.isPending}>
                Save Repository
              </Button>
              {projectRepository && (
                <Button variant="ghost" onClick={() => {
                  setRepoUrl(projectRepository);
                  setIsEditingUrl(false);
                }}>Cancel</Button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
              <div className="flex items-center gap-3">
                <ShieldCheck size={20} className="text-green-500" />
                <div>
                  <div className="font-medium">Repository Linked</div>
                  <div className="text-sm text-muted-foreground">{projectRepository}</div>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setIsEditingUrl(true)}>
                Change
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {projectRepository && !isEditingUrl && (
        <>
          {isLoading ? (
            <div className="flex justify-center p-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : isError ? (
            <Card className="bg-destructive/10 border-destructive/20 text-destructive">
              <CardContent className="p-6 text-center">
                <p>Could not load insights. Ensure the URL is correct and the GitHub App has access to it.</p>
                <p className="text-sm mt-2 opacity-80">{(error as any)?.response?.data?.message || error?.message}</p>
              </CardContent>
            </Card>
          ) : insights && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="col-span-1 md:col-span-3">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-xl">Project Integrity Score</CardTitle>
                    <Badge variant={insights.integrityScore > 70 ? "default" : "secondary"}>
                      {insights.integrityScore}% Confirmed
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    The integrity score is calculated based on code contribution footprint, commit frequency, and peer reviews.
                  </p>
                  <Progress value={insights.integrityScore} className="h-3" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <GitCommit size={16} /> Total Commits
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{insights.totalCommits}</div>
                  <p className="text-xs text-muted-foreground mt-1">Commits tracked in history</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <GitPullRequest size={16} /> Pull Requests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{insights.totalPullRequests}</div>
                  <p className="text-xs text-muted-foreground mt-1">Total PRs created</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Activity size={16} /> Latest Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="font-medium line-clamp-2 text-sm">{insights.latestCommit || "No commits found"}</div>
                  <Button variant="link" className="p-0 h-auto text-xs mt-2" asChild>
                    <a href={insights.commitsUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1">
                      View all commits <ExternalLink size={12} />
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProjectGitHubInsights;
