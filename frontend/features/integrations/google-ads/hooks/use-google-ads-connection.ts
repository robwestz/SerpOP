/**
 * useGoogleAdsConnection Hook
 *
 * Custom hook for managing Google Ads connection state
 * Handles OAuth flow, connection lifecycle, and configuration updates
 */

import { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { googleAdsApiService } from '../services/google-ads-api.service';
import type {
  GoogleAdsConnection,
  GoogleAdsConnectionConfig,
  UseGoogleAdsConnectionReturn,
} from '../types';

const QUERY_KEYS = {
  connections: ['google-ads', 'connections'] as const,
  connection: (id: string) => ['google-ads', 'connections', id] as const,
};

export function useGoogleAdsConnection(connectionId?: string): UseGoogleAdsConnectionReturn {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  // Fetch single connection
  const {
    data: connection,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: connectionId ? QUERY_KEYS.connection(connectionId) : QUERY_KEYS.connections,
    queryFn: async () => {
      if (connectionId) {
        return googleAdsApiService.getConnection(connectionId);
      }
      const connections = await googleAdsApiService.getConnections();
      return connections[0] || null;
    },
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });

  // OAuth initiation mutation
  const initiateOAuthMutation = useMutation({
    mutationFn: async (redirectUri?: string) => {
      return googleAdsApiService.initiateOAuth(redirectUri);
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Connection creation mutation
  const createConnectionMutation = useMutation({
    mutationFn: async (config: GoogleAdsConnectionConfig) => {
      return googleAdsApiService.createConnection(config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connections });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Connection update mutation
  const updateConnectionMutation = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<GoogleAdsConnectionConfig>;
    }) => {
      return googleAdsApiService.updateConnection(id, updates);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connection(data.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connections });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Connection deletion mutation
  const deleteConnectionMutation = useMutation({
    mutationFn: async (id: string) => {
      return googleAdsApiService.deleteConnection(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connections });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Refresh connection mutation
  const refreshConnectionMutation = useMutation({
    mutationFn: async (id: string) => {
      return googleAdsApiService.refreshConnection(id);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connection(data.id) });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Initiate OAuth flow
  const initiateOAuth = useCallback(
    async (redirectUri?: string): Promise<string> => {
      const authUrl = await initiateOAuthMutation.mutateAsync(redirectUri);
      return authUrl;
    },
    [initiateOAuthMutation]
  );

  // Connect (create new connection)
  const connect = useCallback(
    async (config: GoogleAdsConnectionConfig): Promise<void> => {
      await createConnectionMutation.mutateAsync(config);
    },
    [createConnectionMutation]
  );

  // Disconnect (delete connection)
  const disconnect = useCallback(async (): Promise<void> => {
    if (connection) {
      await deleteConnectionMutation.mutateAsync(connection.id);
    }
  }, [connection, deleteConnectionMutation]);

  // Refresh connection
  const refresh = useCallback(async (): Promise<void> => {
    if (connection) {
      await refreshConnectionMutation.mutateAsync(connection.id);
    } else {
      await refetch();
    }
  }, [connection, refreshConnectionMutation, refetch]);

  // Update connection config
  const updateConfig = useCallback(
    async (updates: Partial<GoogleAdsConnectionConfig>): Promise<void> => {
      if (connection) {
        await updateConnectionMutation.mutateAsync({
          id: connection.id,
          updates,
        });
      }
    },
    [connection, updateConnectionMutation]
  );

  // Combine errors
  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    connection: connection || null,
    isLoading:
      isLoading ||
      createConnectionMutation.isPending ||
      deleteConnectionMutation.isPending ||
      refreshConnectionMutation.isPending ||
      updateConnectionMutation.isPending,
    error,
    connect,
    disconnect,
    refresh,
    updateConfig,
    initiateOAuth,
  };
}

/**
 * useGoogleAdsConnections Hook
 *
 * Hook for managing multiple Google Ads connections
 */
export function useGoogleAdsConnections() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  // Fetch all connections
  const {
    data: connections,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.connections,
    queryFn: () => googleAdsApiService.getConnections(),
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async (connectionId: string) => {
      return googleAdsApiService.testConnection(connectionId);
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  const testConnection = useCallback(
    async (connectionId: string) => {
      return testConnectionMutation.mutateAsync(connectionId);
    },
    [testConnectionMutation]
  );

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    connections: connections || [],
    isLoading,
    error,
    refetch,
    testConnection,
  };
}

export default useGoogleAdsConnection;
