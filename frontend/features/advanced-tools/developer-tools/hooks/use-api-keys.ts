/**
 * API Keys Management Hook
 * Custom hook for managing API keys with React Query
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type {
  APIKey,
  CreateAPIKeyRequest,
  UpdateAPIKeyRequest,
  RotateAPIKeyResponse,
  PaginationParams,
} from '../types';
import { developerAPIService } from '../services/developer-api.service';

// ============================================================================
// Query Keys
// ============================================================================

export const apiKeysKeys = {
  all: ['api-keys'] as const,
  lists: () => [...apiKeysKeys.all, 'list'] as const,
  list: (params?: PaginationParams) => [...apiKeysKeys.lists(), params] as const,
  details: () => [...apiKeysKeys.all, 'detail'] as const,
  detail: (id: string) => [...apiKeysKeys.details(), id] as const,
};

// ============================================================================
// Main Hook
// ============================================================================

export function useAPIKeys(params?: PaginationParams) {
  const queryClient = useQueryClient();

  // ============================================================================
  // Queries
  // ============================================================================

  /**
   * Fetch all API keys
   */
  const {
    data: apiKeysData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: apiKeysKeys.list(params),
    queryFn: () => developerAPIService.getAPIKeys(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // ============================================================================
  // Mutations
  // ============================================================================

  /**
   * Create API key mutation
   */
  const createAPIKey = useMutation({
    mutationFn: (data: CreateAPIKeyRequest) => developerAPIService.createAPIKey(data),
    onSuccess: (newKey) => {
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.lists() });
      toast.success('API Key Created', {
        description: `${newKey.name} has been created successfully.`,
      });
    },
    onError: (error: Error) => {
      toast.error('Failed to Create API Key', {
        description: error.message,
      });
    },
  });

  /**
   * Update API key mutation
   */
  const updateAPIKey = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAPIKeyRequest }) =>
      developerAPIService.updateAPIKey(id, data),
    onSuccess: (updatedKey) => {
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.lists() });
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.detail(updatedKey.id) });
      toast.success('API Key Updated', {
        description: `${updatedKey.name} has been updated successfully.`,
      });
    },
    onError: (error: Error) => {
      toast.error('Failed to Update API Key', {
        description: error.message,
      });
    },
  });

  /**
   * Rotate API key mutation
   */
  const rotateAPIKey = useMutation({
    mutationFn: (id: string) => developerAPIService.rotateAPIKey(id),
    onSuccess: (result: RotateAPIKeyResponse, id: string) => {
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.lists() });
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.detail(id) });
      toast.success('API Key Rotated', {
        description: 'Your API key has been rotated. The old key will expire soon.',
      });
    },
    onError: (error: Error) => {
      toast.error('Failed to Rotate API Key', {
        description: error.message,
      });
    },
  });

  /**
   * Revoke API key mutation
   */
  const revokeAPIKey = useMutation({
    mutationFn: (id: string) => developerAPIService.revokeAPIKey(id),
    onSuccess: (_, id: string) => {
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.lists() });
      queryClient.removeQueries({ queryKey: apiKeysKeys.detail(id) });
      toast.success('API Key Revoked', {
        description: 'The API key has been revoked and is no longer valid.',
      });
    },
    onError: (error: Error) => {
      toast.error('Failed to Revoke API Key', {
        description: error.message,
      });
    },
  });

  /**
   * Test API key mutation
   */
  const testAPIKey = useMutation({
    mutationFn: (key: string) => developerAPIService.testAPIKey(key),
    onSuccess: (result) => {
      if (result.valid) {
        toast.success('API Key Valid', {
          description: `Key is valid with ${result.scopes.length} scopes.`,
        });
      } else {
        toast.error('API Key Invalid', {
          description: 'This API key is not valid or has been revoked.',
        });
      }
    },
    onError: (error: Error) => {
      toast.error('Failed to Test API Key', {
        description: error.message,
      });
    },
  });

  return {
    // Data
    apiKeys: apiKeysData?.data || [],
    pagination: apiKeysData?.pagination,

    // Loading states
    isLoading,
    isCreating: createAPIKey.isPending,
    isUpdating: updateAPIKey.isPending,
    isRotating: rotateAPIKey.isPending,
    isRevoking: revokeAPIKey.isPending,
    isTesting: testAPIKey.isPending,

    // Error states
    isError,
    error,

    // Actions
    createAPIKey: createAPIKey.mutate,
    updateAPIKey: updateAPIKey.mutate,
    rotateAPIKey: rotateAPIKey.mutate,
    revokeAPIKey: revokeAPIKey.mutate,
    testAPIKey: testAPIKey.mutate,
    refetch,
  };
}

// ============================================================================
// Single API Key Hook
// ============================================================================

export function useAPIKey(id: string) {
  const queryClient = useQueryClient();

  const {
    data: apiKey,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: apiKeysKeys.detail(id),
    queryFn: () => developerAPIService.getAPIKey(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  return {
    apiKey,
    isLoading,
    isError,
    error,
    refetch,
  };
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook for copying API key to clipboard
 */
export function useCopyAPIKey() {
  const copyToClipboard = async (key: string, keyName?: string) => {
    try {
      await navigator.clipboard.writeText(key);
      toast.success('Copied to Clipboard', {
        description: keyName
          ? `${keyName} has been copied to your clipboard.`
          : 'API key has been copied to your clipboard.',
      });
      return true;
    } catch (error) {
      toast.error('Failed to Copy', {
        description: 'Could not copy to clipboard. Please copy manually.',
      });
      return false;
    }
  };

  return { copyToClipboard };
}

/**
 * Hook for API key validation
 */
export function useAPIKeyValidation() {
  const validateScopes = (scopes: string[]): boolean => {
    return scopes.length > 0;
  };

  const validateRateLimit = (rateLimit?: {
    requestsPerHour?: number;
    requestsPerDay?: number;
    requestsPerMonth?: number;
  }): boolean => {
    if (!rateLimit) return true;

    const { requestsPerHour, requestsPerDay, requestsPerMonth } = rateLimit;

    // Validate that daily is at least hourly * 24
    if (requestsPerHour && requestsPerDay && requestsPerDay < requestsPerHour * 24) {
      return false;
    }

    // Validate that monthly is at least daily * 30
    if (requestsPerDay && requestsPerMonth && requestsPerMonth < requestsPerDay * 30) {
      return false;
    }

    return true;
  };

  const validateExpirationDate = (expiresAt?: Date): boolean => {
    if (!expiresAt) return true;
    return new Date(expiresAt) > new Date();
  };

  return {
    validateScopes,
    validateRateLimit,
    validateExpirationDate,
  };
}

/**
 * Hook for formatting API key display
 */
export function useAPIKeyFormatting() {
  const maskAPIKey = (key: string, visibleChars: number = 8): string => {
    if (key.length <= visibleChars) return key;
    return `${key.substring(0, visibleChars)}${'*'.repeat(key.length - visibleChars)}`;
  };

  const formatKeyPrefix = (key: string): string => {
    return key.substring(0, 8);
  };

  const formatRateLimit = (limit: number): string => {
    if (limit >= 1000000) {
      return `${(limit / 1000000).toFixed(1)}M`;
    }
    if (limit >= 1000) {
      return `${(limit / 1000).toFixed(1)}K`;
    }
    return limit.toString();
  };

  const formatUsagePercentage = (used: number, limit: number): number => {
    if (limit === 0) return 0;
    return Math.round((used / limit) * 100);
  };

  return {
    maskAPIKey,
    formatKeyPrefix,
    formatRateLimit,
    formatUsagePercentage,
  };
}
