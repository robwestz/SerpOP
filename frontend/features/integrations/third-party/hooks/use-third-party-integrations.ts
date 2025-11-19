/**
 * useThirdPartyIntegrations Hook
 *
 * Main hook for managing third-party SEO tool connections
 * Handles all providers: Ahrefs, SEMrush, Moz
 */

import { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tantml:react-query';
import { thirdPartyApiService } from '../services/third-party-api.service';
import type {
  ThirdPartyConnection,
  ThirdPartyConnectionConfig,
  UseThirdPartyIntegrationsReturn,
  FailoverConfig,
  FailoverEvent,
} from '../types';

const QUERY_KEYS = {
  connections: ['third-party', 'connections'] as const,
  connection: (id: string) => ['third-party', 'connections', id] as const,
  failoverConfig: ['third-party', 'failover', 'config'] as const,
  failoverEvents: ['third-party', 'failover', 'events'] as const,
};

export function useThirdPartyIntegrations(): UseThirdPartyIntegrationsReturn {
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
    queryFn: () => thirdPartyApiService.getConnections(),
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });

  // Add connection mutation
  const addConnectionMutation = useMutation({
    mutationFn: async (config: ThirdPartyConnectionConfig) => {
      return thirdPartyApiService.createConnection(config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connections });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Remove connection mutation
  const removeConnectionMutation = useMutation({
    mutationFn: async (connectionId: string) => {
      return thirdPartyApiService.deleteConnection(connectionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connections });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Update connection mutation
  const updateConnectionMutation = useMutation({
    mutationFn: async ({
      connectionId,
      updates,
    }: {
      connectionId: string;
      updates: Partial<ThirdPartyConnectionConfig>;
    }) => {
      return thirdPartyApiService.updateConnection(connectionId, updates);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connection(data.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connections });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async (connectionId: string) => {
      return thirdPartyApiService.testConnection(connectionId);
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Hook methods
  const addConnection = useCallback(
    async (config: ThirdPartyConnectionConfig): Promise<ThirdPartyConnection> => {
      return addConnectionMutation.mutateAsync(config);
    },
    [addConnectionMutation]
  );

  const removeConnection = useCallback(
    async (connectionId: string): Promise<void> => {
      await removeConnectionMutation.mutateAsync(connectionId);
    },
    [removeConnectionMutation]
  );

  const updateConnection = useCallback(
    async (
      connectionId: string,
      updates: Partial<ThirdPartyConnectionConfig>
    ): Promise<ThirdPartyConnection> => {
      return updateConnectionMutation.mutateAsync({ connectionId, updates });
    },
    [updateConnectionMutation]
  );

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
    isLoading:
      isLoading ||
      addConnectionMutation.isPending ||
      removeConnectionMutation.isPending ||
      updateConnectionMutation.isPending,
    error,
    addConnection,
    removeConnection,
    updateConnection,
    testConnection,
    refetch,
  };
}

/**
 * useFailoverConfig Hook
 *
 * Manage failover configuration for third-party providers
 */
export function useFailoverConfig() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  // Fetch failover config
  const {
    data: config,
    isLoading,
    error: queryError,
  } = useQuery({
    queryKey: QUERY_KEYS.failoverConfig,
    queryFn: () => thirdPartyApiService.getFailoverConfig(),
    staleTime: 10 * 60 * 1000,
  });

  // Update failover config mutation
  const updateConfigMutation = useMutation({
    mutationFn: async (updates: Partial<FailoverConfig>) => {
      return thirdPartyApiService.updateFailoverConfig(updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.failoverConfig });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  const updateConfig = useCallback(
    async (updates: Partial<FailoverConfig>) => {
      return updateConfigMutation.mutateAsync(updates);
    },
    [updateConfigMutation]
  );

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    config: config || null,
    isLoading: isLoading || updateConfigMutation.isPending,
    error,
    updateConfig,
  };
}

/**
 * useFailoverEvents Hook
 *
 * Track failover events between providers
 */
export function useFailoverEvents(limit: number = 50) {
  const [error, setError] = useState<Error | null>(null);

  const {
    data: events,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [...QUERY_KEYS.failoverEvents, limit],
    queryFn: () => thirdPartyApiService.getFailoverEvents(limit),
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    events: events || [],
    isLoading,
    error,
    refetch,
  };
}

export default useThirdPartyIntegrations;
