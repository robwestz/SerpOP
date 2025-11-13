/**
 * Admin Users Hook
 * React Query hooks for user management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApiService } from '../../services/admin-api.service';
import {
  AdminUser,
  UserFilters,
  UserStats,
  UserActivity,
} from '../../types';
import { toast } from 'sonner';

// Query keys
export const userKeys = {
  all: ['admin', 'users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (filters: UserFilters) => [...userKeys.lists(), filters] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
  stats: () => [...userKeys.all, 'stats'] as const,
  activity: (id: string) => [...userKeys.all, 'activity', id] as const,
};

/**
 * Hook to fetch paginated users
 */
export function useAdminUsers(filters: UserFilters) {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => adminApiService.getUsers(filters),
    staleTime: 30000, // 30 seconds
    placeholderData: (previousData) => previousData,
  });
}

/**
 * Hook to fetch single user
 */
export function useAdminUser(userId: string) {
  return useQuery({
    queryKey: userKeys.detail(userId),
    queryFn: () => adminApiService.getUser(userId),
    enabled: !!userId,
    staleTime: 30000,
  });
}

/**
 * Hook to fetch user statistics
 */
export function useUserStats() {
  return useQuery({
    queryKey: userKeys.stats(),
    queryFn: () => adminApiService.getUserStats(),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook to fetch user activity
 */
export function useUserActivity(userId: string, limit: number = 50) {
  return useQuery({
    queryKey: userKeys.activity(userId),
    queryFn: () => adminApiService.getUserActivity(userId, limit),
    enabled: !!userId,
    staleTime: 30000,
  });
}

/**
 * Hook to create user
 */
export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<AdminUser>) =>
      adminApiService.createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: userKeys.stats() });
      toast.success('User created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create user');
    },
  });
}

/**
 * Hook to update user
 */
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: Partial<AdminUser> }) =>
      adminApiService.updateUser(userId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: userKeys.detail(variables.userId),
      });
      queryClient.invalidateQueries({ queryKey: userKeys.stats() });
      toast.success('User updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update user');
    },
  });
}

/**
 * Hook to suspend user
 */
export function useSuspendUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason?: string }) =>
      adminApiService.suspendUser(userId, reason),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: userKeys.detail(variables.userId),
      });
      queryClient.invalidateQueries({ queryKey: userKeys.stats() });
      toast.success('User suspended successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to suspend user');
    },
  });
}

/**
 * Hook to activate user
 */
export function useActivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => adminApiService.activateUser(userId),
    onSuccess: (data, userId) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) });
      queryClient.invalidateQueries({ queryKey: userKeys.stats() });
      toast.success('User activated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to activate user');
    },
  });
}

/**
 * Hook to delete user
 */
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => adminApiService.deleteUser(userId),
    onSuccess: (data, userId) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.removeQueries({ queryKey: userKeys.detail(userId) });
      queryClient.invalidateQueries({ queryKey: userKeys.stats() });
      toast.success('User deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete user');
    },
  });
}

/**
 * Hook to reset user password
 */
export function useResetUserPassword() {
  return useMutation({
    mutationFn: ({ userId, sendEmail }: { userId: string; sendEmail: boolean }) =>
      adminApiService.resetUserPassword(userId, sendEmail),
    onSuccess: (data) => {
      if (data.temporaryPassword) {
        toast.success(`Temporary password: ${data.temporaryPassword}`);
      } else {
        toast.success('Password reset email sent successfully');
      }
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to reset user password'
      );
    },
  });
}

/**
 * Hook to impersonate user
 */
export function useImpersonateUser() {
  return useMutation({
    mutationFn: (userId: string) => adminApiService.impersonateUser(userId),
    onSuccess: (data) => {
      // Store impersonation token
      localStorage.setItem('impersonation_token', data.token);
      toast.success('Now impersonating user');
      // Redirect to user dashboard
      window.location.href = '/dashboard';
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to impersonate user'
      );
    },
  });
}

/**
 * Hook for bulk user operations
 */
export function useBulkUserOperation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      operation,
      userIds,
    }: {
      operation: 'suspend' | 'activate' | 'delete';
      userIds: string[];
    }) => adminApiService.bulkUserOperation(operation, userIds),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      queryClient.invalidateQueries({ queryKey: userKeys.stats() });
      toast.success(
        `Bulk ${variables.operation} operation started for ${variables.userIds.length} users`
      );
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to perform bulk operation'
      );
    },
  });
}
