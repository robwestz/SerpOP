/**
 * Platform Metrics Hook
 * React Query hooks for platform analytics
 */

import { useQuery } from '@tanstack/react-query';
import { adminApiService } from '../../services/admin-api.service';
import { MetricsFilters } from '../../types';

// Query keys
export const metricsKeys = {
  all: ['admin', 'metrics'] as const,
  platform: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'platform', filters] as const,
  users: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'users', filters] as const,
  revenue: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'revenue', filters] as const,
  usage: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'usage', filters] as const,
  geographic: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'geographic', filters] as const,
  cohorts: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'cohorts', filters] as const,
  funnel: (filters: MetricsFilters) =>
    [...metricsKeys.all, 'funnel', filters] as const,
};

/**
 * Hook to fetch overall platform metrics
 */
export function usePlatformMetrics(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.platform(filters),
    queryFn: () => adminApiService.getPlatformMetrics(filters),
    staleTime: 60000, // 1 minute
    refetchInterval: 60000, // Refetch every minute for real-time updates
  });
}

/**
 * Hook to fetch user analytics
 */
export function useUserAnalytics(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.users(filters),
    queryFn: () => adminApiService.getUserAnalytics(filters),
    staleTime: 60000,
  });
}

/**
 * Hook to fetch revenue analytics
 */
export function useRevenueAnalytics(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.revenue(filters),
    queryFn: () => adminApiService.getRevenueAnalytics(filters),
    staleTime: 60000,
  });
}

/**
 * Hook to fetch usage analytics
 */
export function useUsageAnalytics(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.usage(filters),
    queryFn: () => adminApiService.getUsageAnalytics(filters),
    staleTime: 60000,
  });
}

/**
 * Hook to fetch geographic distribution
 */
export function useGeographicDistribution(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.geographic(filters),
    queryFn: () => adminApiService.getGeographicDistribution(filters),
    staleTime: 300000, // 5 minutes
  });
}

/**
 * Hook to fetch cohort analysis
 */
export function useCohortAnalysis(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.cohorts(filters),
    queryFn: () => adminApiService.getCohortAnalysis(filters),
    staleTime: 300000,
  });
}

/**
 * Hook to fetch funnel analytics
 */
export function useFunnelAnalytics(filters: MetricsFilters) {
  return useQuery({
    queryKey: metricsKeys.funnel(filters),
    queryFn: () => adminApiService.getFunnelAnalytics(filters),
    staleTime: 60000,
  });
}
