import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { linkService } from '@services/link';
import type { Link, LinkFilters, LinkPayload } from '@types';

/**
 * Get paginated list of links
 * 
 * @param filters - Search, date range filters
 * @param page - Page number (1-indexed)
 * @param limit - Items per page
 * @returns React Query result with links list
 */
export const useLinks = (
  filters: LinkFilters = {},
  page: number = 1,
  limit: number = 50
) => {
  return useQuery({
    queryKey: ['links', 'list', filters, page, limit],
    queryFn: () => linkService.getLinks({ ...filters, page, limit }),
    staleTime: 2 * 60 * 1000, // 2 minutes
    keepPreviousData: true,
  });
};

/**
 * Get single link by ID
 * 
 * @param linkId - Link ID
 * @returns React Query result with link data
 */
export const useLink = (linkId: number | null) => {
  return useQuery({
    queryKey: ['links', 'detail', linkId],
    queryFn: () => linkService.getLink(linkId!),
    enabled: linkId !== null,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Create new link
 * 
 * @returns Mutation for creating link
 */
export const useCreateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LinkPayload) => linkService.createLink(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links', 'list'] });
    },
  });
};

/**
 * Update existing link
 * 
 * @returns Mutation for updating link
 */
export const useUpdateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<LinkPayload> }) =>
      linkService.updateLink(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['links', 'detail', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['links', 'list'] });
    },
  });
};

/**
 * Delete link
 * 
 * @returns Mutation for deleting link
 */
export const useDeleteLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (linkId: number) => linkService.deleteLink(linkId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links', 'list'] });
    },
  });
};

/**
 * Bulk delete links
 * 
 * @returns Mutation for bulk delete
 */
export const useBulkDeleteLinks = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (linkIds: number[]) => {
      await Promise.all(linkIds.map((id) => linkService.deleteLink(id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links', 'list'] });
    },
  });
};
