/**
 * use-widgets Hook
 * React Query hooks for widget data management
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions,
} from '@tanstack/react-query';
import { dashboardAPI } from '../services/dashboard-api.service';
import {
  DashboardWidget,
  WidgetCreateInput,
  WidgetUpdateInput,
} from '../types';
import { useToast } from '@/hooks/use-toast';

// ============================================================================
// Query Keys
// ============================================================================

export const widgetKeys = {
  all: ['widgets'] as const,
  lists: () => [...widgetKeys.all, 'list'] as const,
  list: (dashboardId: string) => [...widgetKeys.lists(), dashboardId] as const,
  details: () => [...widgetKeys.all, 'detail'] as const,
  detail: (dashboardId: string, widgetId: string) =>
    [...widgetKeys.details(), dashboardId, widgetId] as const,
  data: (dashboardId: string, widgetId: string, params?: any) =>
    [...widgetKeys.detail(dashboardId, widgetId), 'data', params] as const,
};

// ============================================================================
// Hooks: Query
// ============================================================================

/**
 * Get all widgets for a dashboard
 */
export function useWidgets(
  dashboardId: string | undefined,
  options?: UseQueryOptions<{ widgets: DashboardWidget[] }>
) {
  return useQuery({
    queryKey: widgetKeys.list(dashboardId || ''),
    queryFn: () => dashboardAPI.getWidgets(dashboardId!),
    enabled: !!dashboardId,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

/**
 * Get single widget
 */
export function useWidget(
  dashboardId: string | undefined,
  widgetId: string | undefined,
  options?: UseQueryOptions<{ widget: DashboardWidget }>
) {
  return useQuery({
    queryKey: widgetKeys.detail(dashboardId || '', widgetId || ''),
    queryFn: () => dashboardAPI.getWidget(dashboardId!, widgetId!),
    enabled: !!dashboardId && !!widgetId,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

/**
 * Get widget data
 */
export function useWidgetData(
  dashboardId: string | undefined,
  widgetId: string | undefined,
  params?: {
    startDate?: string;
    endDate?: string;
    filters?: Record<string, any>;
  },
  options?: UseQueryOptions<{ data: any }>
) {
  return useQuery({
    queryKey: widgetKeys.data(dashboardId || '', widgetId || '', params),
    queryFn: () => dashboardAPI.getWidgetData(dashboardId!, widgetId!, params),
    enabled: !!dashboardId && !!widgetId,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    ...options,
  });
}

// ============================================================================
// Hooks: Mutations
// ============================================================================

/**
 * Create widget
 */
export function useCreateWidget(
  options?: UseMutationOptions<
    { widget: DashboardWidget },
    Error,
    { dashboardId: string; input: WidgetCreateInput }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, input }) =>
      dashboardAPI.createWidget(dashboardId, input),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: widgetKeys.list(variables.dashboardId),
      });
      toast({
        title: 'Widget created',
        description: 'Your widget has been created successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create widget.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Update widget
 */
export function useUpdateWidget(
  options?: UseMutationOptions<
    { widget: DashboardWidget },
    Error,
    { dashboardId: string; widgetId: string; input: WidgetUpdateInput }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, widgetId, input }) =>
      dashboardAPI.updateWidget(dashboardId, widgetId, input),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: widgetKeys.detail(variables.dashboardId, variables.widgetId),
      });
      queryClient.invalidateQueries({
        queryKey: widgetKeys.list(variables.dashboardId),
      });
      toast({
        title: 'Widget updated',
        description: 'Your widget has been updated successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update widget.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Delete widget
 */
export function useDeleteWidget(
  options?: UseMutationOptions<
    { message: string },
    Error,
    { dashboardId: string; widgetId: string }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, widgetId }) =>
      dashboardAPI.deleteWidget(dashboardId, widgetId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: widgetKeys.list(variables.dashboardId),
      });
      queryClient.removeQueries({
        queryKey: widgetKeys.detail(variables.dashboardId, variables.widgetId),
      });
      toast({
        title: 'Widget deleted',
        description: 'Your widget has been deleted successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete widget.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Duplicate widget
 */
export function useDuplicateWidget(
  options?: UseMutationOptions<
    { widget: DashboardWidget },
    Error,
    { dashboardId: string; widgetId: string }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, widgetId }) =>
      dashboardAPI.duplicateWidget(dashboardId, widgetId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: widgetKeys.list(variables.dashboardId),
      });
      toast({
        title: 'Widget duplicated',
        description: 'Your widget has been duplicated successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to duplicate widget.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Update widget positions (bulk)
 */
export function useUpdateWidgetPositions(
  options?: UseMutationOptions<
    { message: string },
    Error,
    { dashboardId: string; positions: Array<{ widgetId: string; position: any }> }
  >
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ dashboardId, positions }) =>
      dashboardAPI.updateWidgetPositions(dashboardId, positions),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: widgetKeys.list(variables.dashboardId),
      });
    },
    ...options,
  });
}

/**
 * Refresh widget data
 */
export function useRefreshWidgetData(
  options?: UseMutationOptions<
    { data: any },
    Error,
    { dashboardId: string; widgetId: string }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, widgetId }) =>
      dashboardAPI.refreshWidgetData(dashboardId, widgetId),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(
        widgetKeys.data(variables.dashboardId, variables.widgetId),
        data
      );
      toast({
        title: 'Data refreshed',
        description: 'Widget data has been refreshed successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to refresh widget data.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Export widget to CSV
 */
export function useExportWidgetToCSV(
  options?: UseMutationOptions<
    any,
    Error,
    {
      dashboardId: string;
      widgetId: string;
      options?: {
        dateRange?: { start: string; end: string };
        filters?: Record<string, any>;
      };
    }
  >
) {
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, widgetId, options: exportOptions }) =>
      dashboardAPI.exportWidgetToCSV(dashboardId, widgetId, exportOptions),
    onSuccess: (data) => {
      // Automatically download the file
      if (typeof window !== 'undefined') {
        const link = document.createElement('a');
        link.href = data.url;
        link.download = data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      toast({
        title: 'Export successful',
        description: 'Widget data has been exported successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to export widget data.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}
