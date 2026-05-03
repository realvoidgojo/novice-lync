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
    refetchInterval: 30000, // Background refresh every 30s
  });
};

export const useTeamOverview = (teamId: string | undefined) => {
  return useQuery({
    queryKey: ['mentor', 'team', teamId, 'overview'],
    queryFn: () => api.get(`/mentor/team/${teamId}/overview`),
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
