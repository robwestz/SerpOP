/**
 * API Usage Statistics Hook
 * Custom hook for fetching and analyzing API usage metrics
 */

import { useQuery, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useState, useMemo } from 'react';
import type {
  APIUsageMetrics,
  UsageFilter,
  UsagePeriod,
  CustomPeriod,
  APIError,
  RateLimitInfo,
  PaginationParams,
  EndpointUsage,
  TimeSeriesData,
} from '../types';
import { developerAPIService } from '../services/developer-api.service';

// ============================================================================
// Query Keys
// ============================================================================

export const usageKeys = {
  all: ['api-usage'] as const,
  metrics: (filter: UsageFilter) => [...usageKeys.all, 'metrics', filter] as const,
  errors: (params?: PaginationParams) => [...usageKeys.all, 'errors', params] as const,
  rateLimit: (apiKeyId?: string) => [...usageKeys.all, 'rate-limit', apiKeyId] as const,
};

// ============================================================================
// Main Hook
// ============================================================================

export function useAPIUsage(initialFilter?: Partial<UsageFilter>) {
  const [filter, setFilter] = useState<UsageFilter>({
    period: '24h',
    ...initialFilter,
  });

  // ============================================================================
  // Queries
  // ============================================================================

  /**
   * Fetch API usage metrics
   */
  const {
    data: metrics,
    isLoading: isLoadingMetrics,
    isError: isMetricsError,
    error: metricsError,
    refetch: refetchMetrics,
  } = useQuery({
    queryKey: usageKeys.metrics(filter),
    queryFn: () => developerAPIService.getUsageMetrics(filter),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  /**
   * Fetch recent errors
   */
  const {
    data: errorsData,
    isLoading: isLoadingErrors,
    refetch: refetchErrors,
  } = useQuery({
    queryKey: usageKeys.errors(),
    queryFn: () => developerAPIService.getRecentErrors({ page: 1, limit: 10 }),
    staleTime: 1 * 60 * 1000, // 1 minute
  });

  /**
   * Fetch rate limit status
   */
  const {
    data: rateLimit,
    isLoading: isLoadingRateLimit,
    refetch: refetchRateLimit,
  } = useQuery({
    queryKey: usageKeys.rateLimit(filter.apiKeyId),
    queryFn: () => developerAPIService.getRateLimitStatus(filter.apiKeyId),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 30 * 1000, // Auto-refetch every 30 seconds
  });

  // ============================================================================
  // Mutations
  // ============================================================================

  /**
   * Export usage data mutation
   */
  const exportUsageData = useMutation({
    mutationFn: (format: 'json' | 'csv' | 'xlsx') =>
      developerAPIService.exportUsageData(filter, format),
    onSuccess: (blob, format) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `api-usage-${filter.period}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('Export Complete', {
        description: `Usage data has been exported as ${format.toUpperCase()}.`,
      });
    },
    onError: (error: Error) => {
      toast.error('Export Failed', {
        description: error.message,
      });
    },
  });

  // ============================================================================
  // Computed Values
  // ============================================================================

  const topEndpoints = useMemo(() => {
    if (!metrics?.requestsByEndpoint) return [];
    return [...metrics.requestsByEndpoint]
      .sort((a, b) => b.requests - a.requests)
      .slice(0, 10);
  }, [metrics]);

  const recentErrors = useMemo(() => {
    return errorsData?.data || [];
  }, [errorsData]);

  const successRate = useMemo(() => {
    if (!metrics) return 0;
    return metrics.successRate;
  }, [metrics]);

  const errorRate = useMemo(() => {
    if (!metrics) return 0;
    return metrics.errorRate;
  }, [metrics]);

  const rateLimitStatus = useMemo(() => {
    if (!rateLimit) return null;

    const getStatus = (remaining: number, limit: number): 'healthy' | 'warning' | 'critical' => {
      const percentage = (remaining / limit) * 100;
      if (percentage > 50) return 'healthy';
      if (percentage > 20) return 'warning';
      return 'critical';
    };

    return {
      hourly: {
        ...rateLimit.hourly,
        status: getStatus(rateLimit.hourly.remaining, rateLimit.hourly.limit),
      },
      daily: {
        ...rateLimit.daily,
        status: getStatus(rateLimit.daily.remaining, rateLimit.daily.limit),
      },
      monthly: {
        ...rateLimit.monthly,
        status: getStatus(rateLimit.monthly.remaining, rateLimit.monthly.limit),
      },
    };
  }, [rateLimit]);

  // ============================================================================
  // Filter Actions
  // ============================================================================

  const updateFilter = (updates: Partial<UsageFilter>) => {
    setFilter((prev) => ({ ...prev, ...updates }));
  };

  const setPeriod = (period: UsagePeriod) => {
    setFilter((prev) => ({ ...prev, period, customPeriod: undefined }));
  };

  const setCustomPeriod = (customPeriod: CustomPeriod) => {
    setFilter((prev) => ({ ...prev, period: 'custom', customPeriod }));
  };

  const setAPIKey = (apiKeyId?: string) => {
    setFilter((prev) => ({ ...prev, apiKeyId }));
  };

  const resetFilter = () => {
    setFilter({ period: '24h' });
  };

  return {
    // Data
    metrics,
    topEndpoints,
    recentErrors,
    rateLimit: rateLimitStatus,

    // Loading states
    isLoading: isLoadingMetrics || isLoadingErrors || isLoadingRateLimit,
    isLoadingMetrics,
    isLoadingErrors,
    isLoadingRateLimit,

    // Error states
    isError: isMetricsError,
    error: metricsError,

    // Actions
    exportUsageData: exportUsageData.mutate,
    isExporting: exportUsageData.isPending,
    refetch: () => {
      refetchMetrics();
      refetchErrors();
      refetchRateLimit();
    },

    // Filter
    filter,
    updateFilter,
    setPeriod,
    setCustomPeriod,
    setAPIKey,
    resetFilter,

    // Computed metrics
    successRate,
    errorRate,
  };
}

// ============================================================================
// Usage by API Key Hook
// ============================================================================

export function useAPIKeyUsage(apiKeyId: string, initialFilter?: Partial<UsageFilter>) {
  const [filter, setFilter] = useState<UsageFilter>({
    period: '24h',
    ...initialFilter,
  });

  const {
    data: metrics,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['api-key-usage', apiKeyId, filter],
    queryFn: () => developerAPIService.getUsageByAPIKey(apiKeyId, filter),
    enabled: !!apiKeyId,
    staleTime: 2 * 60 * 1000,
  });

  const updateFilter = (updates: Partial<UsageFilter>) => {
    setFilter((prev) => ({ ...prev, ...updates }));
  };

  return {
    metrics,
    isLoading,
    isError,
    error,
    refetch,
    filter,
    updateFilter,
  };
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook for formatting usage statistics
 */
export function useUsageFormatting() {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(2)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(2)}K`;
    }
    return num.toLocaleString();
  };

  const formatLatency = (ms: number): string => {
    if (ms < 1) {
      return `${(ms * 1000).toFixed(0)}μs`;
    }
    if (ms < 1000) {
      return `${ms.toFixed(0)}ms`;
    }
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const formatPercentage = (value: number): string => {
    return `${value.toFixed(2)}%`;
  };

  return {
    formatNumber,
    formatLatency,
    formatBytes,
    formatPercentage,
  };
}

/**
 * Hook for analyzing usage trends
 */
export function useUsageTrends(timeSeriesData?: TimeSeriesData[]) {
  const trend = useMemo(() => {
    if (!timeSeriesData || timeSeriesData.length < 2) {
      return { direction: 'stable' as const, percentage: 0 };
    }

    const sortedData = [...timeSeriesData].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const recentValue = sortedData[sortedData.length - 1].value;
    const previousValue = sortedData[0].value;

    if (previousValue === 0) {
      return { direction: 'stable' as const, percentage: 0 };
    }

    const change = ((recentValue - previousValue) / previousValue) * 100;

    return {
      direction: change > 5 ? ('up' as const) : change < -5 ? ('down' as const) : ('stable' as const),
      percentage: Math.abs(change),
    };
  }, [timeSeriesData]);

  return { trend };
}
