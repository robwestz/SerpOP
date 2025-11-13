/**
 * Admin Tenants Hook
 * React Query hooks for tenant management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApiService } from '../../services/admin-api.service';
import { Tenant, TenantFilters, TenantStats } from '../../types';
import { toast } from 'sonner';

// Query keys
export const tenantKeys = {
  all: ['admin', 'tenants'] as const,
  lists: () => [...tenantKeys.all, 'list'] as const,
  list: (filters: TenantFilters) => [...tenantKeys.lists(), filters] as const,
  details: () => [...tenantKeys.all, 'detail'] as const,
  detail: (id: string) => [...tenantKeys.details(), id] as const,
  stats: () => [...tenantKeys.all, 'stats'] as const,
  usage: (id: string) => [...tenantKeys.all, 'usage', id] as const,
};

/**
 * Hook to fetch paginated tenants
 */
export function useAdminTenants(filters: TenantFilters) {
  return useQuery({
    queryKey: tenantKeys.list(filters),
    queryFn: () => adminApiService.getTenants(filters),
    staleTime: 30000, // 30 seconds
    placeholderData: (previousData) => previousData,
  });
}

/**
 * Hook to fetch single tenant
 */
export function useAdminTenant(tenantId: string) {
  return useQuery({
    queryKey: tenantKeys.detail(tenantId),
    queryFn: () => adminApiService.getTenant(tenantId),
    enabled: !!tenantId,
    staleTime: 30000,
  });
}

/**
 * Hook to fetch tenant statistics
 */
export function useTenantStats() {
  return useQuery({
    queryKey: tenantKeys.stats(),
    queryFn: () => adminApiService.getTenantStats(),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook to fetch tenant usage
 */
export function useTenantUsage(tenantId: string) {
  return useQuery({
    queryKey: tenantKeys.usage(tenantId),
    queryFn: () => adminApiService.getTenantUsage(tenantId),
    enabled: !!tenantId,
    staleTime: 30000,
  });
}

/**
 * Hook to create tenant
 */
export function useCreateTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<Tenant>) => adminApiService.createTenant(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.invalidateQueries({ queryKey: tenantKeys.stats() });
      toast.success('Tenant created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create tenant');
    },
  });
}

/**
 * Hook to update tenant
 */
export function useUpdateTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tenantId, data }: { tenantId: string; data: Partial<Tenant> }) =>
      adminApiService.updateTenant(tenantId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: tenantKeys.detail(variables.tenantId),
      });
      queryClient.invalidateQueries({ queryKey: tenantKeys.stats() });
      toast.success('Tenant updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update tenant');
    },
  });
}

/**
 * Hook to update tenant plan
 */
export function useUpdateTenantPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      plan,
      customLimits,
    }: {
      tenantId: string;
      plan: string;
      customLimits?: any;
    }) => adminApiService.updateTenantPlan(tenantId, plan, customLimits),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: tenantKeys.detail(variables.tenantId),
      });
      queryClient.invalidateQueries({ queryKey: tenantKeys.stats() });
      toast.success('Tenant plan updated successfully');
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to update tenant plan'
      );
    },
  });
}

/**
 * Hook to update tenant limits
 */
export function useUpdateTenantLimits() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tenantId, limits }: { tenantId: string; limits: any }) =>
      adminApiService.updateTenantLimits(tenantId, limits),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: tenantKeys.detail(variables.tenantId),
      });
      toast.success('Tenant limits updated successfully');
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to update tenant limits'
      );
    },
  });
}

/**
 * Hook to suspend tenant
 */
export function useSuspendTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tenantId, reason }: { tenantId: string; reason?: string }) =>
      adminApiService.suspendTenant(tenantId, reason),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: tenantKeys.detail(variables.tenantId),
      });
      queryClient.invalidateQueries({ queryKey: tenantKeys.stats() });
      toast.success('Tenant suspended successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to suspend tenant');
    },
  });
}

/**
 * Hook to activate tenant
 */
export function useActivateTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tenantId: string) => adminApiService.activateTenant(tenantId),
    onSuccess: (data, tenantId) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.invalidateQueries({ queryKey: tenantKeys.detail(tenantId) });
      queryClient.invalidateQueries({ queryKey: tenantKeys.stats() });
      toast.success('Tenant activated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to activate tenant');
    },
  });
}

/**
 * Hook to delete tenant
 */
export function useDeleteTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tenantId: string) => adminApiService.deleteTenant(tenantId),
    onSuccess: (data, tenantId) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
      queryClient.removeQueries({ queryKey: tenantKeys.detail(tenantId) });
      queryClient.invalidateQueries({ queryKey: tenantKeys.stats() });
      toast.success('Tenant deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete tenant');
    },
  });
}
