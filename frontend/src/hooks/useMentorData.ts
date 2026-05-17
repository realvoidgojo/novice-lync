import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useMentees = () => {
  return useQuery({
    queryKey: ['mentor', 'mentees'],
    queryFn: () => api.get('/mentor/mentees'),
  });
};

export const useMentorAnalytics = () => {
  return useQuery({
    queryKey: ['mentor', 'analytics'],
    queryFn: () => api.get('/mentor/analytics'),
  });
};

export const useTeamOverview = (teamId: string | undefined) => {
  return useQuery({
    queryKey: ['mentor', 'team', teamId, 'overview'],
    queryFn: async () => {
      const response = await api.raw.get(`/mentor/team/${teamId}/overview`);
      if (response.status >= 400) {
        throw new Error(response.data?.error || `Error (${response.status})`);
      }
      
      const data = response.data || {};
      if (response.status === 202) {
        data.isPending = true;
      }
      return data;
    },
    refetchInterval: (query) => {
      return (query.state.data?.isPending) ? 3000 : false;
    },
    enabled: !!teamId,
  });
};

export const useWeeklyLogs = (teamId: string | undefined) => {
  return useQuery({
    queryKey: ['mentor', 'team', teamId, 'weekly-logs'],
    queryFn: () => api.get(`/mentor/team/${teamId}/weekly-logs`),
    enabled: !!teamId,
  });
};
