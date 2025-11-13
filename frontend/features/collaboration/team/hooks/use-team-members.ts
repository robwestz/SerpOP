/**
 * Team Members Hook
 * React Query hooks for team member management
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { getTeamAPIService } from '../services/team-api.service';
import type {
  TeamMember,
  MemberFilters,
  TeamMembersResponse,
  UpdateMemberRoleRequest,
  UpdateMemberPermissionsRequest,
  RemoveMemberRequest,
  BulkOperationRequest,
} from '../types';
import { useCallback } from 'react';

const teamAPI = getTeamAPIService();

// ============================================================================
// QUERY KEYS
// ============================================================================

export const teamMemberKeys = {
  all: ['team', 'members'] as const,
  lists: () => [...teamMemberKeys.all, 'list'] as const,
  list: (teamId: string, filters?: MemberFilters) =>
    [...teamMemberKeys.lists(), teamId, filters] as const,
  details: () => [...teamMemberKeys.all, 'detail'] as const,
  detail: (teamId: string, memberId: string) =>
    [...teamMemberKeys.details(), teamId, memberId] as const,
  search: (teamId: string, query: string) =>
    [...teamMemberKeys.all, 'search', teamId, query] as const,
  activity: (teamId: string, memberId: string, period?: string) =>
    [...teamMemberKeys.all, 'activity', teamId, memberId, period] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to fetch team members with filtering and pagination
 */
export const useTeamMembers = (
  teamId: string,
  filters?: MemberFilters,
  options?: Omit<UseQueryOptions<TeamMembersResponse>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<TeamMembersResponse>({
    queryKey: teamMemberKeys.list(teamId, filters),
    queryFn: () => teamAPI.getTeamMembers(teamId, filters),
    staleTime: 30000, // 30 seconds
    ...options,
  });
};

/**
 * Hook to fetch a single team member
 */
export const useTeamMember = (
  teamId: string,
  memberId: string,
  options?: Omit<UseQueryOptions<TeamMember>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<TeamMember>({
    queryKey: teamMemberKeys.detail(teamId, memberId),
    queryFn: () => teamAPI.getTeamMember(teamId, memberId),
    staleTime: 60000, // 1 minute
    ...options,
  });
};

/**
 * Hook to search team members
 */
export const useSearchMembers = (teamId: string, query: string, enabled = true) => {
  return useQuery<TeamMember[]>({
    queryKey: teamMemberKeys.search(teamId, query),
    queryFn: () => teamAPI.searchMembers(teamId, query),
    enabled: enabled && query.length > 0,
    staleTime: 10000, // 10 seconds
  });
};

/**
 * Hook to update member role
 */
export const useUpdateMemberRole = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: UpdateMemberRoleRequest) =>
      teamAPI.updateMemberRole(teamId, request),
    onSuccess: (data, variables) => {
      // Invalidate member lists
      queryClient.invalidateQueries({ queryKey: teamMemberKeys.lists() });

      // Update specific member cache
      queryClient.setQueryData(
        teamMemberKeys.detail(teamId, variables.memberId),
        data
      );

      // Invalidate team stats
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook to update member permissions
 */
export const useUpdateMemberPermissions = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: UpdateMemberPermissionsRequest) =>
      teamAPI.updateMemberPermissions(teamId, request),
    onSuccess: (data, variables) => {
      // Update specific member cache
      queryClient.setQueryData(
        teamMemberKeys.detail(teamId, variables.memberId),
        data
      );

      // Invalidate member lists
      queryClient.invalidateQueries({ queryKey: teamMemberKeys.lists() });
    },
  });
};

/**
 * Hook to remove team member
 */
export const useRemoveMember = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: RemoveMemberRequest) =>
      teamAPI.removeMember(teamId, request),
    onSuccess: (_, variables) => {
      // Remove from cache
      queryClient.removeQueries({
        queryKey: teamMemberKeys.detail(teamId, variables.memberId),
      });

      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: teamMemberKeys.lists() });

      // Invalidate team stats
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook for bulk member operations
 */
export const useBulkMemberOperations = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: BulkOperationRequest) =>
      teamAPI.bulkMemberOperations(teamId, request),
    onSuccess: () => {
      // Invalidate all member queries
      queryClient.invalidateQueries({ queryKey: teamMemberKeys.all });
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook to get member activity
 */
export const useMemberActivity = (
  teamId: string,
  memberId: string,
  period?: '24h' | '7d' | '30d'
) => {
  return useQuery({
    queryKey: teamMemberKeys.activity(teamId, memberId, period),
    queryFn: () => teamAPI.getMemberActivity(teamId, memberId, period),
    staleTime: 60000, // 1 minute
  });
};

/**
 * Hook to export members to CSV
 */
export const useExportMembers = (teamId: string) => {
  return useMutation({
    mutationFn: () => teamAPI.exportMembers(teamId),
    onSuccess: (blob) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `team-members-${teamId}-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
  });
};

/**
 * Hook to import members from CSV
 */
export const useImportMembers = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => teamAPI.importMembers(teamId, file),
    onSuccess: () => {
      // Invalidate all member queries
      queryClient.invalidateQueries({ queryKey: teamMemberKeys.all });
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook to transfer ownership
 */
export const useTransferOwnership = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ newOwnerId, reason }: { newOwnerId: string; reason?: string }) =>
      teamAPI.transferOwnership(teamId, newOwnerId, reason),
    onSuccess: () => {
      // Invalidate all member queries
      queryClient.invalidateQueries({ queryKey: teamMemberKeys.all });
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

// ============================================================================
// UTILITY HOOKS
// ============================================================================

/**
 * Hook to check if current user can manage a member
 */
export const useCanManageMember = (
  currentUserRole: string,
  targetMemberRole: string
) => {
  const roleHierarchy: Record<string, number> = {
    owner: 0,
    admin: 1,
    member: 2,
    viewer: 3,
  };

  return useCallback(() => {
    const currentLevel = roleHierarchy[currentUserRole] ?? 999;
    const targetLevel = roleHierarchy[targetMemberRole] ?? 999;
    return currentLevel < targetLevel;
  }, [currentUserRole, targetMemberRole]);
};

/**
 * Hook for optimistic member updates
 */
export const useOptimisticMemberUpdate = (teamId: string) => {
  const queryClient = useQueryClient();

  return useCallback(
    (memberId: string, updates: Partial<TeamMember>) => {
      const queryKey = teamMemberKeys.detail(teamId, memberId);

      queryClient.setQueryData<TeamMember>(queryKey, (old) => {
        if (!old) return old;
        return { ...old, ...updates };
      });
    },
    [queryClient, teamId]
  );
};

export default {
  useTeamMembers,
  useTeamMember,
  useSearchMembers,
  useUpdateMemberRole,
  useUpdateMemberPermissions,
  useRemoveMember,
  useBulkMemberOperations,
  useMemberActivity,
  useExportMembers,
  useImportMembers,
  useTransferOwnership,
  useCanManageMember,
  useOptimisticMemberUpdate,
};
