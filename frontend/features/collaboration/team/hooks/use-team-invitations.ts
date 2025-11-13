/**
 * Team Invitations Hook
 * React Query hooks for managing team invitations
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { getTeamAPIService } from '../services/team-api.service';
import type {
  TeamInvitation,
  InvitationFilters,
  CreateInvitationRequest,
  AcceptInvitationRequest,
  ResendInvitationRequest,
  RevokeInvitationRequest,
  TeamInvitationsResponse,
} from '../types';
import { useCallback } from 'react';

const teamAPI = getTeamAPIService();

// ============================================================================
// QUERY KEYS
// ============================================================================

export const invitationKeys = {
  all: ['team', 'invitations'] as const,
  lists: () => [...invitationKeys.all, 'list'] as const,
  list: (teamId: string, filters?: InvitationFilters) =>
    [...invitationKeys.lists(), teamId, filters] as const,
  details: () => [...invitationKeys.all, 'detail'] as const,
  detail: (token: string) => [...invitationKeys.details(), token] as const,
  link: (teamId: string, invitationId: string) =>
    [...invitationKeys.all, 'link', teamId, invitationId] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to fetch team invitations
 */
export const useTeamInvitations = (
  teamId: string,
  filters?: InvitationFilters,
  options?: Omit<UseQueryOptions<TeamInvitationsResponse>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<TeamInvitationsResponse>({
    queryKey: invitationKeys.list(teamId, filters),
    queryFn: () => teamAPI.getInvitations(teamId, filters),
    staleTime: 30000, // 30 seconds
    ...options,
  });
};

/**
 * Hook to fetch invitation by token (public)
 */
export const useInvitationByToken = (
  token: string,
  options?: Omit<UseQueryOptions<TeamInvitation>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<TeamInvitation>({
    queryKey: invitationKeys.detail(token),
    queryFn: () => teamAPI.getInvitationByToken(token),
    staleTime: 0, // Always fresh
    retry: 1,
    ...options,
  });
};

/**
 * Hook to create invitation
 */
export const useCreateInvitation = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateInvitationRequest) =>
      teamAPI.createInvitation(teamId, request),
    onSuccess: () => {
      // Invalidate invitation lists
      queryClient.invalidateQueries({ queryKey: invitationKeys.lists() });

      // Invalidate team stats
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook to create multiple invitations (bulk)
 */
export const useBulkCreateInvitations = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (requests: CreateInvitationRequest[]) =>
      teamAPI.bulkCreateInvitations(teamId, requests),
    onSuccess: () => {
      // Invalidate invitation lists
      queryClient.invalidateQueries({ queryKey: invitationKeys.lists() });

      // Invalidate team stats
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook to accept invitation
 */
export const useAcceptInvitation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: AcceptInvitationRequest) =>
      teamAPI.acceptInvitation(request),
    onSuccess: (_, variables) => {
      // Remove invitation from cache
      queryClient.removeQueries({
        queryKey: invitationKeys.detail(variables.token),
      });

      // Invalidate auth state
      queryClient.invalidateQueries({ queryKey: ['auth', 'user'] });
    },
  });
};

/**
 * Hook to decline invitation
 */
export const useDeclineInvitation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => teamAPI.declineInvitation(token),
    onSuccess: (_, token) => {
      // Remove invitation from cache
      queryClient.removeQueries({ queryKey: invitationKeys.detail(token) });
    },
  });
};

/**
 * Hook to resend invitation
 */
export const useResendInvitation = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ResendInvitationRequest) =>
      teamAPI.resendInvitation(teamId, request),
    onSuccess: () => {
      // Invalidate invitation lists
      queryClient.invalidateQueries({ queryKey: invitationKeys.lists() });
    },
  });
};

/**
 * Hook to revoke invitation
 */
export const useRevokeInvitation = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: RevokeInvitationRequest) =>
      teamAPI.revokeInvitation(teamId, request),
    onSuccess: () => {
      // Invalidate invitation lists
      queryClient.invalidateQueries({ queryKey: invitationKeys.lists() });

      // Invalidate team stats
      queryClient.invalidateQueries({ queryKey: ['team', 'stats', teamId] });
    },
  });
};

/**
 * Hook to get invitation link
 */
export const useInvitationLink = (teamId: string, invitationId: string) => {
  return useQuery<string>({
    queryKey: invitationKeys.link(teamId, invitationId),
    queryFn: () => teamAPI.getInvitationLink(teamId, invitationId),
    staleTime: 300000, // 5 minutes
    enabled: !!invitationId,
  });
};

/**
 * Hook to validate invitation token
 */
export const useValidateInvitationToken = (token: string) => {
  return useQuery<boolean>({
    queryKey: ['invitation', 'validate', token],
    queryFn: () => teamAPI.validateInvitationToken(token),
    staleTime: 0, // Always fresh
    retry: false,
    enabled: !!token,
  });
};

// ============================================================================
// UTILITY HOOKS
// ============================================================================

/**
 * Hook to copy invitation link to clipboard
 */
export const useCopyInvitationLink = () => {
  return useCallback(async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      return true;
    } catch (error) {
      console.error('Failed to copy link:', error);
      return false;
    }
  }, []);
};

/**
 * Hook to get pending invitations count
 */
export const usePendingInvitationsCount = (teamId: string) => {
  const { data } = useTeamInvitations(teamId, { status: ['pending'] });
  return data?.pending || 0;
};

/**
 * Hook to check invitation expiration
 */
export const useIsInvitationExpired = (invitation: TeamInvitation) => {
  return useCallback(() => {
    const now = new Date();
    const expiresAt = new Date(invitation.expiresAt);
    return now > expiresAt;
  }, [invitation.expiresAt]);
};

/**
 * Hook to check invitation expiration status
 */
export const useInvitationExpirationStatus = (invitation: TeamInvitation) => {
  return useCallback(() => {
    const now = new Date();
    const expiresAt = new Date(invitation.expiresAt);
    const hoursUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilExpiry <= 0) {
      return { status: 'expired', message: 'Invitation has expired', color: 'red' };
    } else if (hoursUntilExpiry <= 24) {
      return {
        status: 'expiring-soon',
        message: `Expires in ${Math.floor(hoursUntilExpiry)} hours`,
        color: 'orange',
      };
    } else if (hoursUntilExpiry <= 72) {
      return {
        status: 'active',
        message: `Expires in ${Math.floor(hoursUntilExpiry / 24)} days`,
        color: 'yellow',
      };
    }
    return {
      status: 'active',
      message: 'Active invitation',
      color: 'green',
    };
  }, [invitation.expiresAt]);
};

/**
 * Hook for batch invitation operations
 */
export const useBatchInvitationOperations = (teamId: string) => {
  const resendMutation = useResendInvitation(teamId);
  const revokeMutation = useRevokeInvitation(teamId);

  const resendMultiple = useCallback(
    async (invitationIds: string[]) => {
      const results = await Promise.allSettled(
        invitationIds.map((id) =>
          resendMutation.mutateAsync({ invitationId: id })
        )
      );

      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      return { succeeded, failed, total: invitationIds.length };
    },
    [resendMutation]
  );

  const revokeMultiple = useCallback(
    async (invitationIds: string[], reason?: string) => {
      const results = await Promise.allSettled(
        invitationIds.map((id) =>
          revokeMutation.mutateAsync({ invitationId: id, reason })
        )
      );

      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      return { succeeded, failed, total: invitationIds.length };
    },
    [revokeMutation]
  );

  return {
    resendMultiple,
    revokeMultiple,
    isLoading: resendMutation.isPending || revokeMutation.isPending,
  };
};

export default {
  useTeamInvitations,
  useInvitationByToken,
  useCreateInvitation,
  useBulkCreateInvitations,
  useAcceptInvitation,
  useDeclineInvitation,
  useResendInvitation,
  useRevokeInvitation,
  useInvitationLink,
  useValidateInvitationToken,
  useCopyInvitationLink,
  usePendingInvitationsCount,
  useIsInvitationExpired,
  useInvitationExpirationStatus,
  useBatchInvitationOperations,
};
