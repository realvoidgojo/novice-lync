import { useNavigate } from "react-router-dom";
import CommunityCard from "./CommunityCard";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Community } from "./communityTypes";
import { Skeleton } from "@/components/ui/skeleton";

interface CommunityExploreProps {
  type: 'GLOBAL' | 'LOCAL';
  search: string;
}

const CommunityExplore = ({ type, search }: CommunityExploreProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const { data: exploreCommunities = [], isLoading } = useQuery<Community[]>({
    queryKey: ['exploreCommunities', type, search],
    queryFn: async () => await api.get('/dashboard/communities/explore', { params: { type, search } })
  });
  
  const joinMutation = useMutation({
    mutationFn: (communityId: string) => api.post('/dashboard/communities/join', { communityId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exploreCommunities'] });
      queryClient.invalidateQueries({ queryKey: ['myCommunities'] });
      toast.success(`Welcome to the community!`);
    }
  });

  const handleJoinCommunity = (communityId: string) => {
    joinMutation.mutate(communityId);
  };

  const handleNavigate = (communityId: string) => {
    navigate(`/dashboard/communities/${communityId}`);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-[320px] rounded-xl bg-card border border-border/50 p-6 space-y-4">
            <Skeleton className="h-12 w-12 rounded-lg" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-20 w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (exploreCommunities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in zoom-in duration-300">
        <div className="text-muted-foreground mb-4">
          <svg className="mx-auto h-12 w-12 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m16-10a4 4 0 11-8 0 4 4 0 018 0zM9 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </div>
        <h3 className="text-xl font-medium">No communities found</h3>
        <p className="text-muted-foreground max-w-xs mt-1">Try adjusting your search or check back later for new communities.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-500">
      {exploreCommunities.map((community) => (
        <CommunityCard
          key={community.id}
          community={community}
          onClick={() => handleNavigate(community.id)}
          onJoin={() => handleJoinCommunity(community.id)}
          isMember={community.isJoined}
          isViewOnly={type === 'GLOBAL'}
        />
      ))}
    </div>
  );
};

export default CommunityExplore;
