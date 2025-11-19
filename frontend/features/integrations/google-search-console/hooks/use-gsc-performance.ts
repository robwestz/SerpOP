/**
 * Google Search Console Performance Hooks
 *
 * React Query hooks for fetching and managing GSC performance data.
 * Includes hooks for metrics, queries, pages, devices, countries, and comparisons.
 *
 * Features:
 * - Automatic caching with React Query
 * - Configurable refetch intervals
 * - Date range management
 * - Filter support
 * - Export functionality
 * - Performance comparison
 */

import { useQuery, useMutation, type UseQueryResult } from '@tanstack/react-query';
import { gscApiService } from '../services/gsc-api.service';
import type {
  GSCPerformanceMetrics,
  GSCPerformanceData,
  GSCTopQuery,
  GSCTopPage,
  GSCDeviceBreakdown,
  GSCCountryBreakdown,
  GSCApiRequest,
  GSCFilter,
  GSCDimension,
  UseGSCPerformanceReturn,
} from '../types';
import { gscKeys } from './use-gsc-connection';
import { toast } from '@/components/ui/use-toast';
import { useState, useCallback } from 'react';

// ============================================================================
// Performance Metrics Hook
// ============================================================================

/**
 * Hook to fetch overall performance metrics
 * Returns aggregated metrics with comparison to previous period
 */
export function useGSCPerformanceMetrics(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  filters?: GSCFilter[],
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
): UseQueryResult<GSCPerformanceMetrics, Error> {
  return useQuery({
    queryKey: [...gscKeys.performance(connectionId || ''), 'metrics', dateRange, filters],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');

      const request: GSCApiRequest = {
        siteUrl: '',
        startDate: dateRange.start,
        endDate: dateRange.end,
        filters,
        dimensionFilterGroups: filters ? [{ groupType: 'and', filters }] : undefined,
      };

      return gscApiService.getPerformanceMetrics(connectionId, request);
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: options?.refetchInterval,
  });
}

// ============================================================================
// Top Queries Hook
// ============================================================================

/**
 * Hook to fetch top performing queries
 * Returns list of queries sorted by clicks
 */
export function useGSCTopQueries(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  options?: {
    limit?: number;
    filters?: GSCFilter[];
    enabled?: boolean;
    sortBy?: 'clicks' | 'impressions' | 'ctr' | 'position';
  }
): UseQueryResult<GSCPerformanceData[], Error> {
  const limit = options?.limit || 100;
  const sortBy = options?.sortBy || 'clicks';

  return useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'top-queries',
      dateRange,
      limit,
      sortBy,
      options?.filters,
    ],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');
      const data = await gscApiService.getTopQueries(
        connectionId,
        dateRange,
        limit,
        options?.filters
      );

      // Sort by the specified metric
      return data.sort((a, b) => {
        const aValue = a[sortBy];
        const bValue = b[sortBy];
        // For position, lower is better
        if (sortBy === 'position') {
          return aValue - bValue;
        }
        return bValue - aValue;
      });
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================================================
// Top Pages Hook
// ============================================================================

/**
 * Hook to fetch top performing pages
 * Returns list of pages sorted by clicks
 */
export function useGSCTopPages(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  options?: {
    limit?: number;
    filters?: GSCFilter[];
    enabled?: boolean;
    sortBy?: 'clicks' | 'impressions' | 'ctr' | 'position';
  }
): UseQueryResult<GSCPerformanceData[], Error> {
  const limit = options?.limit || 100;
  const sortBy = options?.sortBy || 'clicks';

  return useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'top-pages',
      dateRange,
      limit,
      sortBy,
      options?.filters,
    ],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');
      const data = await gscApiService.getTopPages(
        connectionId,
        dateRange,
        limit,
        options?.filters
      );

      // Sort by the specified metric
      return data.sort((a, b) => {
        const aValue = a[sortBy];
        const bValue = b[sortBy];
        if (sortBy === 'position') {
          return aValue - bValue;
        }
        return bValue - aValue;
      });
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================================================
// Device Breakdown Hook
// ============================================================================

/**
 * Hook to fetch device breakdown metrics
 * Returns performance data segmented by device type (desktop, mobile, tablet)
 */
export function useGSCDeviceBreakdown(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  options?: {
    enabled?: boolean;
  }
): UseQueryResult<GSCPerformanceData[], Error> {
  return useQuery({
    queryKey: [...gscKeys.performance(connectionId || ''), 'device-breakdown', dateRange],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');
      return gscApiService.getDeviceBreakdown(connectionId, dateRange);
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

// ============================================================================
// Country Breakdown Hook
// ============================================================================

/**
 * Hook to fetch country breakdown metrics
 * Returns performance data segmented by country
 */
export function useGSCCountryBreakdown(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  options?: {
    limit?: number;
    enabled?: boolean;
  }
): UseQueryResult<GSCPerformanceData[], Error> {
  const limit = options?.limit || 50;

  return useQuery({
    queryKey: [...gscKeys.performance(connectionId || ''), 'country-breakdown', dateRange, limit],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');
      const data = await gscApiService.getCountryBreakdown(connectionId, dateRange, limit);

      // Sort by clicks descending
      return data.sort((a, b) => b.clicks - a.clicks);
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 10 * 60 * 1000,
  });
}

// ============================================================================
// Performance Comparison Hook
// ============================================================================

/**
 * Hook to compare performance between two date ranges
 * Useful for period-over-period analysis
 */
export function useGSCPerformanceComparison(
  connectionId: string | undefined,
  currentRange: { start: string; end: string },
  previousRange: { start: string; end: string },
  dimensions?: GSCDimension[],
  options?: {
    enabled?: boolean;
  }
) {
  return useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'comparison',
      currentRange,
      previousRange,
      dimensions,
    ],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');
      return gscApiService.getPerformanceComparison(
        connectionId,
        currentRange,
        previousRange,
        dimensions
      );
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================================================
// Performance Trend Hook
// ============================================================================

/**
 * Hook to fetch performance trends over time
 * Returns daily performance data for charting
 */
export function useGSCPerformanceTrend(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  dimensions: GSCDimension[] = ['date'],
  filters?: GSCFilter[],
  options?: {
    enabled?: boolean;
  }
): UseQueryResult<GSCPerformanceData[], Error> {
  return useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'trend',
      dateRange,
      dimensions,
      filters,
    ],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');

      const request: GSCApiRequest = {
        siteUrl: '',
        startDate: dateRange.start,
        endDate: dateRange.end,
        dimensions,
        filters,
        dimensionFilterGroups: filters ? [{ groupType: 'and', filters }] : undefined,
      };

      const data = await gscApiService.getPerformanceData(connectionId, request);

      // Sort by date ascending for trend charts
      return data.sort((a, b) => {
        if (a.date && b.date) {
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        }
        return 0;
      });
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================================================
// Export Functionality Hook
// ============================================================================

/**
 * Hook to export performance data to various formats
 * Supports CSV, XLSX, and JSON exports
 */
export function useGSCExportPerformance(connectionId: string) {
  return useMutation({
    mutationFn: async ({
      dateRange,
      dimensions,
      filters,
      format,
      filename,
    }: {
      dateRange: { start: string; end: string };
      dimensions?: GSCDimension[];
      filters?: GSCFilter[];
      format?: 'csv' | 'xlsx' | 'json';
      filename?: string;
    }) => {
      const request: GSCApiRequest = {
        siteUrl: '',
        startDate: dateRange.start,
        endDate: dateRange.end,
        dimensions,
        filters,
        dimensionFilterGroups: filters ? [{ groupType: 'and', filters }] : undefined,
      };

      const blob = await gscApiService.exportPerformanceData(
        connectionId,
        request,
        format || 'csv'
      );

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || `gsc-performance-${dateRange.start}-to-${dateRange.end}.${format || 'csv'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      return { success: true };
    },
    onSuccess: () => {
      toast({
        title: 'Export successful',
        description: 'Performance data has been exported successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Export failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

// ============================================================================
// Composite Performance Hook
// ============================================================================

/**
 * Comprehensive hook that combines all performance data
 * Provides a complete interface for performance analytics
 */
export function useGSCPerformance(
  connectionId: string | undefined,
  initialDateRange?: { start: string; end: string }
): UseGSCPerformanceReturn {
  // State management for date range and filters
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>(
    initialDateRange || {
      start: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0],
    }
  );
  const [filters, setFilters] = useState<GSCFilter[]>([]);

  // Fetch all performance data
  const metricsQuery = useGSCPerformanceMetrics(connectionId, dateRange, filters);
  const exportMutation = useGSCExportPerformance(connectionId || '');

  // Refetch function
  const refetch = useCallback(async () => {
    await metricsQuery.refetch();
  }, [metricsQuery]);

  // Update date range
  const updateDateRange = useCallback((range: { start: string; end: string }) => {
    setDateRange(range);
  }, []);

  // Update filters
  const updateFilters = useCallback((newFilters: GSCFilter[]) => {
    setFilters(newFilters);
  }, []);

  return {
    data: metricsQuery.data || null,
    isLoading: metricsQuery.isLoading,
    error: metricsQuery.error,
    refetch,
    setDateRange: updateDateRange,
    setFilters: updateFilters,
  };
}

// ============================================================================
// Performance Aggregation Utilities
// ============================================================================

/**
 * Hook to aggregate performance data by custom dimensions
 */
export function useGSCPerformanceAggregation(
  connectionId: string | undefined,
  dateRange: { start: string; end: string },
  dimensions: GSCDimension[],
  filters?: GSCFilter[],
  options?: {
    limit?: number;
    enabled?: boolean;
  }
): UseQueryResult<GSCPerformanceData[], Error> {
  const limit = options?.limit || 1000;

  return useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'aggregation',
      dateRange,
      dimensions,
      filters,
      limit,
    ],
    queryFn: async () => {
      if (!connectionId) throw new Error('Connection ID is required');

      const request: GSCApiRequest = {
        siteUrl: '',
        startDate: dateRange.start,
        endDate: dateRange.end,
        dimensions,
        filters,
        dimensionFilterGroups: filters ? [{ groupType: 'and', filters }] : undefined,
        rowLimit: limit,
      };

      return gscApiService.getPerformanceData(connectionId, request);
    },
    enabled: !!connectionId && options?.enabled !== false,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================================================
// Real-time Performance Monitoring
// ============================================================================

/**
 * Hook for real-time performance monitoring with auto-refresh
 * Useful for live dashboards
 */
export function useGSCRealtimePerformance(
  connectionId: string | undefined,
  options?: {
    refreshInterval?: number; // in milliseconds
    enabled?: boolean;
  }
) {
  // Get today's date range
  const today = new Date().toISOString().split('T')[0];
  const dateRange = { start: today, end: today };

  const refreshInterval = options?.refreshInterval || 60000; // Default: 1 minute

  return useGSCPerformanceMetrics(connectionId, dateRange, undefined, {
    enabled: options?.enabled,
    refetchInterval: refreshInterval,
  });
}

// ============================================================================
// Performance Insights Hook
// ============================================================================

/**
 * Hook to calculate performance insights and trends
 * Returns actionable insights based on performance data
 */
export function useGSCPerformanceInsights(
  connectionId: string | undefined,
  dateRange: { start: string; end: string }
) {
  const metricsQuery = useGSCPerformanceMetrics(connectionId, dateRange);
  const queriesQuery = useGSCTopQueries(connectionId, dateRange, { limit: 10 });
  const pagesQuery = useGSCTopPages(connectionId, dateRange, { limit: 10 });

  return useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'insights',
      dateRange,
    ],
    queryFn: async () => {
      const metrics = metricsQuery.data;
      const topQueries = queriesQuery.data || [];
      const topPages = pagesQuery.data || [];

      if (!metrics) {
        return null;
      }

      // Calculate insights
      const insights = {
        // Overall health
        overallHealth: calculateOverallHealth(metrics),

        // CTR opportunities
        lowCTRQueries: topQueries.filter(q => q.ctr < 0.02 && q.impressions > 100),

        // Position improvements
        improvingQueries: topQueries.filter(q => q.position < 10),
        decliningQueries: topQueries.filter(q => q.position > 20),

        // Page performance
        topPerformers: topPages.slice(0, 5),
        underperformers: topPages.filter(p => p.ctr < 0.01 && p.impressions > 1000),

        // Change trends
        trendAnalysis: {
          clicksGrowth: metrics.changeFromPrevious.clicks,
          impressionsGrowth: metrics.changeFromPrevious.impressions,
          ctrChange: metrics.changeFromPrevious.ctr,
          positionChange: metrics.changeFromPrevious.position,
        },
      };

      return insights;
    },
    enabled: !!connectionId && !!metricsQuery.data,
    staleTime: 10 * 60 * 1000,
  });
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculate overall health score based on metrics
 */
function calculateOverallHealth(metrics: GSCPerformanceMetrics): {
  score: number;
  status: 'excellent' | 'good' | 'fair' | 'poor';
  factors: string[];
} {
  let score = 0;
  const factors: string[] = [];

  // CTR factor (0-30 points)
  if (metrics.averageCTR > 0.05) {
    score += 30;
    factors.push('Excellent CTR');
  } else if (metrics.averageCTR > 0.03) {
    score += 20;
    factors.push('Good CTR');
  } else if (metrics.averageCTR > 0.01) {
    score += 10;
    factors.push('Average CTR');
  } else {
    factors.push('Low CTR - needs improvement');
  }

  // Position factor (0-30 points)
  if (metrics.averagePosition < 5) {
    score += 30;
    factors.push('Top 5 average position');
  } else if (metrics.averagePosition < 10) {
    score += 20;
    factors.push('Top 10 average position');
  } else if (metrics.averagePosition < 20) {
    score += 10;
    factors.push('Top 20 average position');
  } else {
    factors.push('Position needs improvement');
  }

  // Growth factor (0-40 points)
  const clicksGrowth = metrics.changeFromPrevious.clicks;
  if (clicksGrowth > 20) {
    score += 40;
    factors.push('Strong growth');
  } else if (clicksGrowth > 5) {
    score += 25;
    factors.push('Moderate growth');
  } else if (clicksGrowth > -5) {
    score += 15;
    factors.push('Stable performance');
  } else {
    factors.push('Declining traffic');
  }

  // Determine status
  let status: 'excellent' | 'good' | 'fair' | 'poor';
  if (score >= 80) {
    status = 'excellent';
  } else if (score >= 60) {
    status = 'good';
  } else if (score >= 40) {
    status = 'fair';
  } else {
    status = 'poor';
  }

  return { score, status, factors };
}
