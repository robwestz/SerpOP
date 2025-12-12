import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '@services/customer';
import type { Customer, CustomerFilters, CustomerStats } from '@types';

/**
 * Get paginated list of customers
 * 
 * @param filters - Search, status, date range filters
 * @param page - Page number (1-indexed)
 * @param limit - Items per page
 * @returns React Query result with customers list
 */
export const useCustomers = (
  filters: CustomerFilters = {},
  page: number = 1,
  limit: number = 20
) => {
  return useQuery({
    queryKey: ['customers', 'list', filters, page, limit],
    queryFn: () => customerService.getCustomers({ ...filters, page, limit }),
    staleTime: 2 * 60 * 1000, // 2 minutes
    keepPreviousData: true, // Keep previous data while fetching new page
  });
};

/**
 * Get single customer by ID
 * 
 * @param customerId - Customer ID
 * @returns React Query result with customer data
 */
export const useCustomer = (customerId: number | null) => {
  return useQuery({
    queryKey: ['customers', 'detail', customerId],
    queryFn: () => customerService.getCustomer(customerId!),
    enabled: customerId !== null, // Only fetch if ID is provided
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Get customer statistics
 * 
 * @param customerId - Customer ID
 * @returns React Query result with stats
 */
export const useCustomerStats = (customerId: number | null) => {
  return useQuery({
    queryKey: ['customers', 'stats', customerId],
    queryFn: async () => {
      if (!customerId) return null;
      
      // Mock stats for now - will be replaced with real API
      return {
        total_links: 1245,
        total_publishers: 156,
        total_domains: 89,
        avg_quality: 78.5,
        growth_rate: 15.3,
        last_link_date: '2024-01-15',
      } as CustomerStats;
    },
    enabled: customerId !== null,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Get customer links
 * 
 * @param customerId - Customer ID
 * @param page - Page number
 * @param limit - Items per page
 * @returns React Query result with links
 */
export const useCustomerLinks = (
  customerId: number | null,
  page: number = 1,
  limit: number = 50
) => {
  return useQuery({
    queryKey: ['customers', 'links', customerId, page, limit],
    queryFn: async () => {
      if (!customerId) return { links: [], total: 0 };
      
      // This will use the existing linkService
      // For now, return empty - will be implemented properly
      return { links: [], total: 0 };
    },
    enabled: customerId !== null,
    staleTime: 2 * 60 * 1000,
    keepPreviousData: true,
  });
};

/**
 * Create new customer
 * 
 * @returns Mutation for creating customer
 */
export const useCreateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<Customer>) => customerService.createCustomer(data),
    onSuccess: () => {
      // Invalidate customers list to refetch
      queryClient.invalidateQueries({ queryKey: ['customers', 'list'] });
    },
  });
};

/**
 * Update existing customer
 * 
 * @returns Mutation for updating customer
 */
export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Customer> }) =>
      customerService.updateCustomer(id, data),
    onSuccess: (_, variables) => {
      // Invalidate specific customer and list
      queryClient.invalidateQueries({ queryKey: ['customers', 'detail', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customers', 'list'] });
    },
  });
};

/**
 * Delete customer
 * 
 * @returns Mutation for deleting customer
 */
export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (customerId: number) => customerService.deleteCustomer(customerId),
    onSuccess: () => {
      // Invalidate customers list
      queryClient.invalidateQueries({ queryKey: ['customers', 'list'] });
    },
  });
};

/**
 * Bulk delete customers
 * 
 * @returns Mutation for bulk delete
 */
export const useBulkDeleteCustomers = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (customerIds: number[]) => {
      // Delete each customer
      await Promise.all(
        customerIds.map((id) => customerService.deleteCustomer(id))
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers', 'list'] });
    },
  });
};

/**
 * Search customers (debounced)
 * 
 * @param searchTerm - Search query
 * @returns React Query result with search results
 */
export const useSearchCustomers = (searchTerm: string) => {
  return useQuery({
    queryKey: ['customers', 'search', searchTerm],
    queryFn: () => customerService.getCustomers({ search: searchTerm }),
    enabled: searchTerm.length >= 2, // Only search if 2+ characters
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};
