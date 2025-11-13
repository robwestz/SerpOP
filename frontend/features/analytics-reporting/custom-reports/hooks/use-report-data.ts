/**
 * useReportData Hook
 *
 * Handles data fetching, caching, and refresh logic for report widgets.
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tantml:function_calls>';
import { useCallback, useEffect, useState } from 'react';
import { reportAPIService } from '../services/report-api.service';
import type { WidgetData, Widget, ReportFilter, DateRange } from '../types';

// ============================================================================
// QUERY KEYS
// ============================================================================

export const widgetDataKeys = {
  all: ['widget-data'] as const,
  widget: (reportId: string, widgetId: string) =>
    [...widgetDataKeys.all, reportId, widgetId] as const,
  widgetWithFilters: (
    reportId: string,
    widgetId: string,
    filters?: Record<string, any>
  ) => [...widgetDataKeys.widget(reportId, widgetId), filters] as const,
};

// ============================================================================
// DATA FETCHING HOOKS
// ============================================================================

/**
 * Hook to fetch data for a specific widget
 */
export function useWidgetData(
  reportId: string | undefined,
  widgetId: string | undefined,
  filters?: Record<string, any>,
  options?: Omit<UseQueryOptions<WidgetData>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: widgetDataKeys.widgetWithFilters(
      reportId || '',
      widgetId || '',
      filters
    ),
    queryFn: () => reportAPIService.getWidgetData(reportId!, widgetId!),
    enabled: !!reportId && !!widgetId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    ...options,
  });
}

/**
 * Hook to refresh widget data
 */
export function useRefreshWidgetData(reportId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      widgetId,
      filters,
    }: {
      widgetId: string;
      filters?: Record<string, any>;
    }) => reportAPIService.refreshWidgetData(reportId, widgetId, filters),
    onSuccess: (data, { widgetId, filters }) => {
      // Update cache with fresh data
      queryClient.setQueryData(
        widgetDataKeys.widgetWithFilters(reportId, widgetId, filters),
        data
      );
    },
  });
}

/**
 * Hook to manage multiple widget data fetching
 */
export function useMultipleWidgetData(
  reportId: string | undefined,
  widgets: Widget[],
  filters?: Record<string, any>
) {
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, Error | null>>({});
  const [data, setData] = useState<Record<string, WidgetData>>({});

  useEffect(() => {
    if (!reportId || widgets.length === 0) return;

    const fetchAllWidgetData = async () => {
      const promises = widgets.map(async (widget) => {
        setLoadingStates((prev) => ({ ...prev, [widget.id]: true }));

        try {
          const widgetData = await reportAPIService.getWidgetData(reportId, widget.id);
          setData((prev) => ({ ...prev, [widget.id]: widgetData }));
          setErrors((prev) => ({ ...prev, [widget.id]: null }));
        } catch (error) {
          setErrors((prev) => ({
            ...prev,
            [widget.id]: error as Error,
          }));
        } finally {
          setLoadingStates((prev) => ({ ...prev, [widget.id]: false }));
        }
      });

      await Promise.all(promises);
    };

    fetchAllWidgetData();
  }, [reportId, widgets, filters]);

  const isLoading = Object.values(loadingStates).some((loading) => loading);
  const hasErrors = Object.values(errors).some((error) => error !== null);

  return {
    data,
    loadingStates,
    errors,
    isLoading,
    hasErrors,
  };
}

// ============================================================================
// AUTO-REFRESH FUNCTIONALITY
// ============================================================================

/**
 * Hook for auto-refreshing widget data at intervals
 */
export function useAutoRefreshWidgetData(
  reportId: string,
  widgetId: string,
  refreshInterval?: number, // in seconds
  filters?: Record<string, any>
) {
  const queryClient = useQueryClient();
  const [isEnabled, setIsEnabled] = useState(true);

  const widgetData = useWidgetData(reportId, widgetId, filters, {
    refetchInterval: isEnabled && refreshInterval ? refreshInterval * 1000 : false,
    refetchIntervalInBackground: false,
  });

  const toggleAutoRefresh = useCallback(() => {
    setIsEnabled((prev) => !prev);
  }, []);

  const manualRefresh = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: widgetDataKeys.widgetWithFilters(reportId, widgetId, filters),
    });
  }, [queryClient, reportId, widgetId, filters]);

  return {
    ...widgetData,
    isAutoRefreshEnabled: isEnabled,
    toggleAutoRefresh,
    manualRefresh,
  };
}

// ============================================================================
// DATA TRANSFORMATION HOOKS
// ============================================================================

/**
 * Hook to transform widget data based on configuration
 */
export function useTransformedWidgetData(
  rawData: WidgetData | undefined,
  widget: Widget
) {
  const transformedData = useCallback(() => {
    if (!rawData?.data) return null;

    // Apply widget-specific transformations
    const { config, type } = widget;

    let transformed = [...rawData.data];

    // Apply filters
    if (widget.filters && widget.filters.length > 0) {
      transformed = applyFilters(transformed, widget.filters);
    }

    // Apply sorting
    if (config.columns && config.sortable) {
      // Implement sorting logic
    }

    // Apply aggregations
    if (config.series) {
      config.series.forEach((series) => {
        if (series.aggregation) {
          transformed = applyAggregation(
            transformed,
            series.field,
            series.aggregation
          );
        }
      });
    }

    // Apply data limits for tables
    if (config.rowsPerPage && type?.includes('table')) {
      transformed = transformed.slice(0, config.rowsPerPage);
    }

    // Execute custom transform function if provided
    if (widget.dataSource?.transform) {
      try {
        const transformFn = new Function(
          'data',
          `return (${widget.dataSource.transform})(data);`
        );
        transformed = transformFn(transformed);
      } catch (error) {
        console.error('Error executing custom transform:', error);
      }
    }

    return transformed;
  }, [rawData, widget]);

  return transformedData();
}

// Helper functions
function applyFilters(data: any[], filters: any[]): any[] {
  return data.filter((row) => {
    return filters.every((filter) => {
      const value = row[filter.field];
      switch (filter.operator) {
        case 'equals':
          return value === filter.value;
        case 'not_equals':
          return value !== filter.value;
        case 'contains':
          return String(value).includes(String(filter.value));
        case 'not_contains':
          return !String(value).includes(String(filter.value));
        case 'greater_than':
          return Number(value) > Number(filter.value);
        case 'less_than':
          return Number(value) < Number(filter.value);
        case 'in':
          return Array.isArray(filter.value) && filter.value.includes(value);
        case 'is_null':
          return value === null || value === undefined;
        case 'is_not_null':
          return value !== null && value !== undefined;
        default:
          return true;
      }
    });
  });
}

function applyAggregation(data: any[], field: string, aggregation: string): any[] {
  // Simplified aggregation - in real implementation, this would be more sophisticated
  const values = data.map((row) => Number(row[field])).filter((v) => !isNaN(v));

  let result: number;
  switch (aggregation) {
    case 'sum':
      result = values.reduce((acc, val) => acc + val, 0);
      break;
    case 'avg':
      result = values.reduce((acc, val) => acc + val, 0) / values.length;
      break;
    case 'min':
      result = Math.min(...values);
      break;
    case 'max':
      result = Math.max(...values);
      break;
    case 'count':
      result = values.length;
      break;
    default:
      return data;
  }

  return [{ [field]: result, aggregation }];
}

// ============================================================================
// DATA EXPORT HOOKS
// ============================================================================

/**
 * Hook to export widget data
 */
export function useExportWidgetData() {
  const exportToCSV = useCallback((data: any[], filename: string) => {
    if (!data || data.length === 0) return;

    // Convert data to CSV
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((header) => JSON.stringify(row[header] ?? '')).join(',')
      ),
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  const exportToJSON = useCallback((data: any[], filename: string) => {
    if (!data || data.length === 0) return;

    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  return {
    exportToCSV,
    exportToJSON,
  };
}

// ============================================================================
// DATA CACHING UTILITIES
// ============================================================================

/**
 * Hook to manage widget data cache
 */
export function useWidgetDataCache(reportId: string) {
  const queryClient = useQueryClient();

  const prefetchWidgetData = useCallback(
    async (widgetId: string, filters?: Record<string, any>) => {
      await queryClient.prefetchQuery({
        queryKey: widgetDataKeys.widgetWithFilters(reportId, widgetId, filters),
        queryFn: () => reportAPIService.getWidgetData(reportId, widgetId),
        staleTime: 2 * 60 * 1000,
      });
    },
    [queryClient, reportId]
  );

  const invalidateWidgetData = useCallback(
    (widgetId: string) => {
      queryClient.invalidateQueries({
        queryKey: widgetDataKeys.widget(reportId, widgetId),
      });
    },
    [queryClient, reportId]
  );

  const clearWidgetData = useCallback(
    (widgetId: string) => {
      queryClient.removeQueries({
        queryKey: widgetDataKeys.widget(reportId, widgetId),
      });
    },
    [queryClient, reportId]
  );

  const clearAllWidgetData = useCallback(() => {
    queryClient.removeQueries({
      queryKey: widgetDataKeys.all,
    });
  }, [queryClient]);

  return {
    prefetchWidgetData,
    invalidateWidgetData,
    clearWidgetData,
    clearAllWidgetData,
  };
}

// ============================================================================
// DATA POLLING
// ============================================================================

/**
 * Hook for polling widget data at intervals
 */
export function useWidgetDataPolling(
  reportId: string,
  widgetId: string,
  interval: number = 30000, // 30 seconds default
  filters?: Record<string, any>
) {
  const [isPolling, setIsPolling] = useState(false);
  const refreshWidgetData = useRefreshWidgetData(reportId);

  useEffect(() => {
    if (!isPolling) return;

    const pollInterval = setInterval(() => {
      refreshWidgetData.mutate({ widgetId, filters });
    }, interval);

    return () => clearInterval(pollInterval);
  }, [isPolling, interval, widgetId, filters, refreshWidgetData]);

  const startPolling = useCallback(() => setIsPolling(true), []);
  const stopPolling = useCallback(() => setIsPolling(false), []);
  const togglePolling = useCallback(() => setIsPolling((prev) => !prev), []);

  return {
    isPolling,
    startPolling,
    stopPolling,
    togglePolling,
  };
}
