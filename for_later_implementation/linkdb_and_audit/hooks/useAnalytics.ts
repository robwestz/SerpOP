/**
 * useAnalytics Hook
 * 
 * React Query hooks for fetching analytics and dashboard data.
 * Provides automatic refetching and background updates.
 * 
 * @hook
 * @example
 * ```tsx
 * const { data: dashboardStats } = useDashboardStats(projectId);
 * const { data: anchorAnalysis } = useAnchorAnalysis(customerId);
 * ```
 */

import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api/endpoints';

/**
 * Query key factory for analytics
 */
export const analyticsKeys = {
  all: ['analytics'] as const,
  dashboard: (customerId?: string) => [...analyticsKeys.all, 'dashboard', customerId] as const,
  anchorAnalysis: (customerId: string, filters?: any) =>
    [...analyticsKeys.all, 'anchor-analysis', customerId, filters] as const,
  temporalPatterns: (customerId: string, filters?: any) =>
    [...analyticsKeys.all, 'temporal-patterns', customerId, filters] as const,
  domainQuality: (customerId: string) =>
    [...analyticsKeys.all, 'domain-quality', customerId] as const,
  targetUrls: (customerId: string, filters?: any) =>
    [...analyticsKeys.all, 'target-urls', customerId, filters] as const,
  linkVelocity: (customerId: string, filters?: any) =>
    [...analyticsKeys.all, 'link-velocity', customerId, filters] as const,
  domainSources: (customerId: string, filters?: any) =>
    [...analyticsKeys.all, 'domain-sources', customerId, filters] as const,
  comparison: (customerId: string, periods: any) =>
    [...analyticsKeys.all, 'comparison', customerId, periods] as const,
};

/**
 * Fetch dashboard statistics
 */
export function useDashboardStats(customerId?: string) {
  return useQuery({
    queryKey: analyticsKeys.dashboard(customerId),
    queryFn: () => api.analytics.dashboard(customerId),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 5 * 60 * 1000, // Auto-refetch every 5 minutes
    refetchOnWindowFocus: true,
  });
}

/**
 * Fetch anchor analysis data
 */
export function useAnchorAnalysis(
  customerId: string,
  filters?: { from_date?: string; to_date?: string }
) {
  return useQuery({
    queryKey: analyticsKeys.anchorAnalysis(customerId, filters),
    queryFn: () => api.analytics.anchorAnalysis(customerId, filters),
    enabled: !!customerId,
    staleTime: 10 * 60 * 1000, // 10 minutes (less dynamic)
  });
}

/**
 * Fetch temporal patterns
 */
export function useTemporalPatterns(
  customerId: string,
  filters?: { from_date?: string; to_date?: string }
) {
  return useQuery({
    queryKey: analyticsKeys.temporalPatterns(customerId, filters),
    queryFn: () => api.analytics.temporalPatterns(customerId, filters),
    enabled: !!customerId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch domain quality data
 */
export function useDomainQuality(customerId: string) {
  return useQuery({
    queryKey: analyticsKeys.domainQuality(customerId),
    queryFn: () => api.analytics.domainQuality(customerId),
    enabled: !!customerId,
    staleTime: 15 * 60 * 1000, // 15 minutes (very stable)
  });
}

/**
 * Fetch target URLs analysis (Phase 16-20)
 */
export function useTargetUrls(
  customerId: string,
  filters?: { from_date?: string; to_date?: string }
) {
  return useQuery({
    queryKey: analyticsKeys.targetUrls(customerId, filters),
    queryFn: () => api.advancedAnalytics.targetUrls(customerId, filters),
    enabled: !!customerId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch link velocity analysis
 */
export function useLinkVelocity(
  customerId: string,
  filters?: { from_date?: string; to_date?: string }
) {
  return useQuery({
    queryKey: analyticsKeys.linkVelocity(customerId, filters),
    queryFn: () => api.advancedAnalytics.linkVelocity(customerId, filters),
    enabled: !!customerId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch domain sources analysis
 */
export function useDomainSources(
  customerId: string,
  filters?: { from_date?: string; to_date?: string }
) {
  return useQuery({
    queryKey: analyticsKeys.domainSources(customerId, filters),
    queryFn: () => api.advancedAnalytics.domainSources(customerId, filters),
    enabled: !!customerId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch comparison analysis
 */
export function useComparison(
  customerId: string,
  period1: { from: string; to: string },
  period2: { from: string; to: string }
) {
  return useQuery({
    queryKey: analyticsKeys.comparison(customerId, { period1, period2 }),
    queryFn: () => api.advancedAnalytics.comparison(customerId, period1, period2),
    enabled: !!customerId && !!period1.from && !!period2.from,
    staleTime: 15 * 60 * 1000,
  });
}
