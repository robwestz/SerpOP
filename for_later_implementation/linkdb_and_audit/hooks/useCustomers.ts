/**
 * useCustomers Hook
 * 
 * React Query hook for fetching and managing customer data.
 * Provides automatic caching, refetching, and loading states.
 * 
 * @hook
 * @example
 * ```tsx
 * const { data, isLoading, error, refetch } = useCustomers();
 * const { data: customer } = useCustomer(customerId);
 * ```
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api/endpoints';
import { useToast } from '../contexts/ToastContext';
import type { Customer } from '../lib/api/endpoints';

/**
 * Query key factory for customers
 */
export const customerKeys = {
  all: ['customers'] as const,
  lists: () => [...customerKeys.all, 'list'] as const,
  list: (filters?: string) => [...customerKeys.lists(), filters] as const,
  details: () => [...customerKeys.all, 'detail'] as const,
  detail: (id: string) => [...customerKeys.details(), id] as const,
};

/**
 * Fetch all customers
 */
export function useCustomers(filters?: { search?: string; status?: string }) {
  return useQuery({
    queryKey: customerKeys.list(JSON.stringify(filters)),
    queryFn: () => api.customers.list(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  });
}

/**
 * Fetch single customer
 */
export function useCustomer(customerId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.detail(customerId || ''),
    queryFn: () => api.customers.get(customerId!),
    enabled: !!customerId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Create new customer
 */
export function useCreateCustomer() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (data: Partial<Customer>) => api.customers.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
      showToast('Customer created successfully', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to create customer', 'error');
    },
  });
}

/**
 * Update customer
 */
export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: ({ customerId, data }: { customerId: string; data: Partial<Customer> }) =>
      api.customers.update(customerId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
      queryClient.invalidateQueries({ queryKey: customerKeys.detail(variables.customerId) });
      showToast('Customer updated successfully', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to update customer', 'error');
    },
  });
}

/**
 * Delete customer
 */
export function useDeleteCustomer() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (customerId: string) => api.customers.delete(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
      showToast('Customer deleted successfully', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to delete customer', 'error');
    },
  });
}
