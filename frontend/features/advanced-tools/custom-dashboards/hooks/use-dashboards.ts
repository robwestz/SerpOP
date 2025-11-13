/**
 * use-dashboards Hook
 * React Query hooks for dashboard data management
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
  Dashboard,
  DashboardCreateInput,
  DashboardUpdateInput,
  DashboardListResponse,
  DashboardResponse,
  ExportDashboardInput,
  ExportResponse,
} from '../types';
import { useToast } from '@/hooks/use-toast';

// ============================================================================
// Query Keys
// ============================================================================

export const dashboardKeys = {
  all: ['dashboards'] as const,
  lists: () => [...dashboardKeys.all, 'list'] as const,
  list: (filters: any) => [...dashboardKeys.lists(), filters] as const,
  details: () => [...dashboardKeys.all, 'detail'] as const,
  detail: (id: string) => [...dashboardKeys.details(), id] as const,
  recent: () => [...dashboardKeys.all, 'recent'] as const,
  favorites: () => [...dashboardKeys.all, 'favorites'] as const,
  analytics: (id: string) => [...dashboardKeys.detail(id), 'analytics'] as const,
};

// ============================================================================
// Hooks: Query
// ============================================================================

/**
 * Get all dashboards with optional filtering
 */
export function useDashboards(
  params?: {
    page?: number;
    pageSize?: number;
    projectId?: string;
    isPublic?: boolean;
    isTemplate?: boolean;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  },
  options?: UseQueryOptions<DashboardListResponse>
) {
  return useQuery({
    queryKey: dashboardKeys.list(params || {}),
    queryFn: () => dashboardAPI.getDashboards(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
    ...options,
  });
}

/**
 * Get single dashboard by ID
 */
export function useDashboard(
  dashboardId: string | undefined,
  options?: UseQueryOptions<DashboardResponse>
) {
  return useQuery({
    queryKey: dashboardKeys.detail(dashboardId || ''),
    queryFn: () => dashboardAPI.getDashboard(dashboardId!),
    enabled: !!dashboardId,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

/**
 * Get dashboard by share token
 */
export function useDashboardByToken(
  token: string | undefined,
  options?: UseQueryOptions<DashboardResponse>
) {
  return useQuery({
    queryKey: ['dashboards', 'shared', token],
    queryFn: () => dashboardAPI.getDashboardByToken(token!),
    enabled: !!token,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

/**
 * Get recent dashboards
 */
export function useRecentDashboards(
  limit: number = 10,
  options?: UseQueryOptions<{ dashboards: Dashboard[] }>
) {
  return useQuery({
    queryKey: dashboardKeys.recent(),
    queryFn: () => dashboardAPI.getRecentDashboards(limit),
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

/**
 * Get favorite dashboards
 */
export function useFavoriteDashboards(
  options?: UseQueryOptions<{ dashboards: Dashboard[] }>
) {
  return useQuery({
    queryKey: dashboardKeys.favorites(),
    queryFn: () => dashboardAPI.getFavoriteDashboards(),
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

/**
 * Get dashboard analytics
 */
export function useDashboardAnalytics(
  dashboardId: string | undefined,
  options?: UseQueryOptions<any>
) {
  return useQuery({
    queryKey: dashboardKeys.analytics(dashboardId || ''),
    queryFn: () => dashboardAPI.getDashboardAnalytics(dashboardId!),
    enabled: !!dashboardId,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
}

// ============================================================================
// Hooks: Mutations
// ============================================================================

/**
 * Create new dashboard
 */
export function useCreateDashboard(
  options?: UseMutationOptions<DashboardResponse, Error, DashboardCreateInput>
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (input: DashboardCreateInput) =>
      dashboardAPI.createDashboard(input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: dashboardKeys.lists() });
      toast({
        title: 'Dashboard created',
        description: 'Your dashboard has been created successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create dashboard.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Update dashboard
 */
export function useUpdateDashboard(
  options?: UseMutationOptions<
    DashboardResponse,
    Error,
    { dashboardId: string; input: DashboardUpdateInput }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, input }) =>
      dashboardAPI.updateDashboard(dashboardId, input),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: dashboardKeys.detail(variables.dashboardId),
      });
      queryClient.invalidateQueries({ queryKey: dashboardKeys.lists() });
      toast({
        title: 'Dashboard updated',
        description: 'Your dashboard has been updated successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update dashboard.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Delete dashboard
 */
export function useDeleteDashboard(
  options?: UseMutationOptions<{ message: string }, Error, string>
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (dashboardId: string) =>
      dashboardAPI.deleteDashboard(dashboardId),
    onSuccess: (data, dashboardId) => {
      queryClient.invalidateQueries({ queryKey: dashboardKeys.lists() });
      queryClient.removeQueries({ queryKey: dashboardKeys.detail(dashboardId) });
      toast({
        title: 'Dashboard deleted',
        description: 'Your dashboard has been deleted successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete dashboard.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Duplicate dashboard
 */
export function useDuplicateDashboard(
  options?: UseMutationOptions<
    DashboardResponse,
    Error,
    { dashboardId: string; name?: string }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ dashboardId, name }) =>
      dashboardAPI.duplicateDashboard(dashboardId, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dashboardKeys.lists() });
      toast({
        title: 'Dashboard duplicated',
        description: 'Your dashboard has been duplicated successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to duplicate dashboard.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Save dashboard layout
 */
export function useSaveDashboardLayout(
  options?: UseMutationOptions<
    DashboardResponse,
    Error,
    { dashboardId: string; layout: any }
  >
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ dashboardId, layout }) =>
      dashboardAPI.saveDashboardLayout(dashboardId, layout),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(
        dashboardKeys.detail(variables.dashboardId),
        data
      );
    },
    ...options,
  });
}

/**
 * Toggle favorite dashboard
 */
export function useToggleFavorite(
  options?: UseMutationOptions<{ isFavorite: boolean }, Error, string>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dashboardId: string) =>
      dashboardAPI.toggleFavorite(dashboardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dashboardKeys.favorites() });
      queryClient.invalidateQueries({ queryKey: dashboardKeys.lists() });
    },
    ...options,
  });
}

/**
 * Export dashboard
 */
export function useExportDashboard(
  options?: UseMutationOptions<ExportResponse, Error, ExportDashboardInput>
) {
  const { toast } = useToast();

  return useMutation({
    mutationFn: (input: ExportDashboardInput) =>
      dashboardAPI.exportDashboard(input),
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
        description: 'Your dashboard has been exported successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to export dashboard.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Import dashboard
 */
export function useImportDashboard(
  options?: UseMutationOptions<
    DashboardResponse,
    Error,
    { data: any; name?: string }
  >
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ data, name }) => dashboardAPI.importDashboard(data, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dashboardKeys.lists() });
      toast({
        title: 'Import successful',
        description: 'Your dashboard has been imported successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to import dashboard.',
        variant: 'destructive',
      });
    },
    ...options,
  });
}

/**
 * Track dashboard view
 */
export function useTrackDashboardView(dashboardId: string | undefined) {
  return useMutation({
    mutationFn: () => dashboardAPI.trackView(dashboardId!),
    // Silent tracking - no toast notifications
  });
}
