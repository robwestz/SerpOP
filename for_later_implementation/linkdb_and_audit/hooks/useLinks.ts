/**
 * useLinks Hook
 * 
 * React Query hooks for fetching and managing link data.
 * Provides pagination, filtering, and CRUD operations.
 * 
 * @hook
 * @example
 * ```tsx
 * const { data, isLoading } = useLinks({ customer_id: 'abc' });
 * const createLink = useCreateLink();
 * const deleteLink = useDeleteLink();
 * ```
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api/endpoints';
import { useToast } from '../contexts/ToastContext';
import type { Link, ListLinksParams } from '../lib/api/endpoints';

/**
 * Query key factory for links
 */
export const linkKeys = {
  all: ['links'] as const,
  lists: () => [...linkKeys.all, 'list'] as const,
  list: (params?: ListLinksParams) => [...linkKeys.lists(), params] as const,
  details: () => [...linkKeys.all, 'detail'] as const,
  detail: (id: number) => [...linkKeys.details(), id] as const,
};

/**
 * Fetch links with filters and pagination
 */
export function useLinks(params?: ListLinksParams) {
  return useQuery({
    queryKey: linkKeys.list(params),
    queryFn: () => api.links.list(params),
    staleTime: 2 * 60 * 1000, // 2 minutes (links change more frequently)
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Fetch single link
 */
export function useLink(linkId: number | undefined) {
  return useQuery({
    queryKey: linkKeys.detail(linkId || 0),
    queryFn: () => api.links.get(linkId!),
    enabled: !!linkId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Create new link
 */
export function useCreateLink() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (data: Partial<Link>) => api.links.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: linkKeys.lists() });
      showToast('Link created successfully', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to create link', 'error');
    },
  });
}

/**
 * Update link
 */
export function useUpdateLink() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: ({ linkId, data }: { linkId: number; data: Partial<Link> }) =>
      api.links.update(linkId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: linkKeys.lists() });
      queryClient.invalidateQueries({ queryKey: linkKeys.detail(variables.linkId) });
      showToast('Link updated successfully', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to update link', 'error');
    },
  });
}

/**
 * Delete link
 */
export function useDeleteLink() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (linkId: number) => api.links.delete(linkId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: linkKeys.lists() });
      showToast('Link deleted successfully', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to delete link', 'error');
    },
  });
}

/**
 * Bulk delete links
 */
export function useBulkDeleteLinks() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (linkIds: number[]) => api.links.bulkDelete(linkIds),
    onSuccess: (_, linkIds) => {
      queryClient.invalidateQueries({ queryKey: linkKeys.lists() });
      showToast(`${linkIds.length} links deleted successfully`, 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to delete links', 'error');
    },
  });
}

/**
 * Prefetch links for faster navigation
 */
export function usePrefetchLinks() {
  const queryClient = useQueryClient();

  return (params: ListLinksParams) => {
    queryClient.prefetchQuery({
      queryKey: linkKeys.list(params),
      queryFn: () => api.links.list(params),
      staleTime: 2 * 60 * 1000,
    });
  };
}
