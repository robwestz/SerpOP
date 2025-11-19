'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';

export interface ApiQuota {
  limit: number;
  used: number;
  remaining: number;
  resetAt: Date;
  percentage: number;
}

export interface UseApiQuotaOptions {
  /**
   * Refetch interval in ms
   * @default 60000 (1 minute)
   */
  refetchInterval?: number;

  /**
   * Enable automatic refetch
   * @default true
   */
  enabled?: boolean;
}

/**
 * Hook to fetch and track API quota usage
 *
 * @example
 * ```tsx
 * const { data: quota, isLoading } = useApiQuota();
 * ```
 */
export function useApiQuota(options: UseApiQuotaOptions = {}) {
  const { refetchInterval = 60000, enabled = true } = options;

  return useQuery<ApiQuota>({
    queryKey: ['api-quota'],
    queryFn: async () => {
      const response = await apiClient.get('/api-usage/quota');
      return {
        ...response.data,
        resetAt: new Date(response.data.resetAt),
      };
    },
    refetchInterval,
    enabled,
    staleTime: 30000, // Consider data stale after 30s
  });
}

/**
 * Hook to fetch usage breakdown by endpoint
 */
export function useApiUsageByEndpoint() {
  return useQuery<Record<string, number>>({
    queryKey: ['api-usage-by-endpoint'],
    queryFn: async () => {
      const response = await apiClient.get('/api-usage/by-endpoint');
      return response.data;
    },
    staleTime: 60000, // Consider data stale after 1 min
  });
}

/**
 * Hook to fetch usage history
 */
export function useApiUsageHistory(days: number = 30) {
  return useQuery<Array<{ date: string; usage: number }>>({
    queryKey: ['api-usage-history', days],
    queryFn: async () => {
      const response = await apiClient.get(`/api-usage/history?days=${days}`);
      return response.data;
    },
    staleTime: 300000, // Consider data stale after 5 min
  });
}
