/**
 * GA4 Analytics Data Hook
 *
 * React Query hook for fetching and managing analytics data including:
 * - Metrics and reports
 * - Traffic sources
 * - Channel grouping
 * - Demographics
 * - Data export
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ga4ApiService } from '../services/ga4-api.service';
import type {
  GA4Metrics,
  GA4Report,
  GA4DateRange,
  GA4Filter,
  GA4ApiRequest,
  UseGA4AnalyticsReturn,
} from '../types';
import { useToast } from '@/components/ui/use-toast';

const GA4_ANALYTICS_KEYS = {
  all: ['ga4-analytics'] as const,
  metrics: (connectionId: string, dateRange: GA4DateRange) =>
    [...GA4_ANALYTICS_KEYS.all, 'metrics', connectionId, dateRange] as const,
  report: (connectionId: string, request: GA4ApiRequest) =>
    [...GA4_ANALYTICS_KEYS.all, 'report', connectionId, request] as const,
  trafficSources: (connectionId: string, dateRange: GA4DateRange) =>
    [...GA4_ANALYTICS_KEYS.all, 'traffic-sources', connectionId, dateRange] as const,
  demographics: (connectionId: string, dateRange: GA4DateRange) =>
    [...GA4_ANALYTICS_KEYS.all, 'demographics', connectionId, dateRange] as const,
};

export function useGA4Analytics(
  connectionId: string,
  initialDateRange?: GA4DateRange
): UseGA4AnalyticsReturn {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [dateRange, setDateRange] = useState<GA4DateRange>(
    initialDateRange || {
      startDate: '7daysAgo',
      endDate: 'today',
      name: 'Last 7 days',
    }
  );

  const [dimensions, setDimensions] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<string[]>([]);
  const [filters, setFilters] = useState<GA4Filter[]>([]);

  // Query: Get metrics
  const {
    data: metricsData,
    isLoading: isLoadingMetrics,
    error: metricsError,
  } = useQuery({
    queryKey: GA4_ANALYTICS_KEYS.metrics(connectionId, dateRange),
    queryFn: () => ga4ApiService.getMetrics(connectionId, dateRange),
    enabled: !!connectionId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Query: Get custom report
  const reportRequest: GA4ApiRequest = {
    propertyId: '',
    dateRanges: [dateRange],
    dimensions,
    metrics,
    dimensionFilter: filters.length > 0 ? { andGroup: { expressions: filters.map(f => ({ filter: f })) } } : undefined,
    limit: 1000,
  };

  const {
    data: reportData,
    isLoading: isLoadingReport,
    error: reportError,
  } = useQuery({
    queryKey: GA4_ANALYTICS_KEYS.report(connectionId, reportRequest),
    queryFn: () => ga4ApiService.runReport(connectionId, reportRequest),
    enabled: !!connectionId && (dimensions.length > 0 || metrics.length > 0),
    staleTime: 2 * 60 * 1000,
  });

  // Mutation: Export data
  const exportMutation = useMutation({
    mutationFn: (format: 'csv' | 'xlsx' | 'json') =>
      ga4ApiService.exportReport(connectionId, reportRequest, format),
    onSuccess: (blob, format) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ga4-report-${new Date().toISOString()}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: 'Export Successful',
        description: `Report exported as ${format.toUpperCase()}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Export Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const refetch = async () => {
    await queryClient.invalidateQueries({
      queryKey: GA4_ANALYTICS_KEYS.metrics(connectionId, dateRange),
    });
    if (dimensions.length > 0 || metrics.length > 0) {
      await queryClient.invalidateQueries({
        queryKey: GA4_ANALYTICS_KEYS.report(connectionId, reportRequest),
      });
    }
  };

  return {
    metrics: metricsData?.current || null,
    report: reportData || null,
    isLoading: isLoadingMetrics || isLoadingReport,
    error: (metricsError || reportError) as Error | null,
    refetch,
    setDateRange,
    setDimensions,
    setMetrics,
    setFilters,
    exportData: (format: 'csv' | 'xlsx' | 'json') => exportMutation.mutateAsync(format),
  };
}
