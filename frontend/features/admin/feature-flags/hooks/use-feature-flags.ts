/**
 * Feature Flags Hook
 * React Query hooks for feature flag management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApiService } from '../../services/admin-api.service';
import { FeatureFlag, FlagFilters } from '../../types';
import { toast } from 'sonner';

// Query keys
export const flagKeys = {
  all: ['admin', 'feature-flags'] as const,
  lists: () => [...flagKeys.all, 'list'] as const,
  list: (filters: FlagFilters) => [...flagKeys.lists(), filters] as const,
  details: () => [...flagKeys.all, 'detail'] as const,
  detail: (id: string) => [...flagKeys.details(), id] as const,
  stats: (id: string) => [...flagKeys.all, 'stats', id] as const,
};

/**
 * Hook to fetch feature flags
 */
export function useFeatureFlags(filters: FlagFilters) {
  return useQuery({
    queryKey: flagKeys.list(filters),
    queryFn: () => adminApiService.getFeatureFlags(filters),
    staleTime: 30000,
  });
}

/**
 * Hook to fetch single feature flag
 */
export function useFeatureFlag(flagId: string) {
  return useQuery({
    queryKey: flagKeys.detail(flagId),
    queryFn: () => adminApiService.getFeatureFlag(flagId),
    enabled: !!flagId,
    staleTime: 30000,
  });
}

/**
 * Hook to fetch feature flag stats
 */
export function useFeatureFlagStats(flagId: string) {
  return useQuery({
    queryKey: flagKeys.stats(flagId),
    queryFn: () => adminApiService.getFeatureFlagStats(flagId),
    enabled: !!flagId,
    staleTime: 60000,
  });
}

/**
 * Hook to create feature flag
 */
export function useCreateFeatureFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<FeatureFlag>) =>
      adminApiService.createFeatureFlag(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flagKeys.lists() });
      toast.success('Feature flag created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create feature flag');
    },
  });
}

/**
 * Hook to update feature flag
 */
export function useUpdateFeatureFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ flagId, data }: { flagId: string; data: Partial<FeatureFlag> }) =>
      adminApiService.updateFeatureFlag(flagId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: flagKeys.lists() });
      queryClient.invalidateQueries({ queryKey: flagKeys.detail(variables.flagId) });
      toast.success('Feature flag updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update feature flag');
    },
  });
}

/**
 * Hook to delete feature flag
 */
export function useDeleteFeatureFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (flagId: string) => adminApiService.deleteFeatureFlag(flagId),
    onSuccess: (data, flagId) => {
      queryClient.invalidateQueries({ queryKey: flagKeys.lists() });
      queryClient.removeQueries({ queryKey: flagKeys.detail(flagId) });
      toast.success('Feature flag deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete feature flag');
    },
  });
}

/**
 * Hook to toggle feature flag
 */
export function useToggleFeatureFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ flagId, enabled }: { flagId: string; enabled: boolean }) =>
      adminApiService.toggleFeatureFlag(flagId, enabled),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: flagKeys.lists() });
      queryClient.invalidateQueries({ queryKey: flagKeys.detail(variables.flagId) });
      toast.success(
        `Feature flag ${variables.enabled ? 'enabled' : 'disabled'} successfully`
      );
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to toggle feature flag');
    },
  });
}

/**
 * Hook for bulk update feature flags
 */
export function useBulkUpdateFeatureFlags() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (updates: Array<{ id: string; enabled: boolean }>) =>
      adminApiService.bulkUpdateFeatureFlags(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flagKeys.lists() });
      toast.success('Feature flags updated successfully');
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to update feature flags'
      );
    },
  });
}
