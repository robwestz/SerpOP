/**
 * Google Search Console Connection Hooks
 *
 * React Query hooks for managing GSC connections with:
 * - Automatic caching
 * - Background refetching
 * - Optimistic updates
 * - Error handling
 * - Real-time sync status
 */

import { useQuery, useMutation, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { gscApiService } from '../services/gsc-api.service';
import type {
  GSCConnection,
  GSCConnectionConfig,
  GSCSyncJob,
  UseGSCConnectionReturn,
} from '../types';
import { toast } from '@/components/ui/toast';

// ============================================================================
// Query Keys
// ============================================================================

export const gscKeys = {
  all: ['gsc'] as const,
  connections: () => [...gscKeys.all, 'connections'] as const,
  connection: (id: string) => [...gscKeys.connections(), id] as const,
  performance: (id: string) => [...gscKeys.connection(id), 'performance'] as const,
  indexStatus: (id: string) => [...gscKeys.connection(id), 'index-status'] as const,
  sitemaps: (id: string) => [...gscKeys.connection(id), 'sitemaps'] as const,
  robotsTxt: (id: string) => [...gscKeys.connection(id), 'robots-txt'] as const,
  mobileUsability: (id: string) => [...gscKeys.connection(id), 'mobile-usability'] as const,
  structuredData: (id: string) => [...gscKeys.connection(id), 'structured-data'] as const,
  syncJob: (jobId: string) => [...gscKeys.all, 'sync-jobs', jobId] as const,
};

// ============================================================================
// Connection Management Hooks
// ============================================================================

/**
 * Hook to fetch all GSC connections
 */
export function useGSCConnections() {
  return useQuery({
    queryKey: gscKeys.connections(),
    queryFn: () => gscApiService.getConnections(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: true,
  });
}

/**
 * Hook to fetch a single GSC connection
 */
export function useGSCConnection(connectionId: string | undefined): UseQueryResult<GSCConnection, Error> {
  return useQuery({
    queryKey: connectionId ? gscKeys.connection(connectionId) : ['gsc-connection-null'],
    queryFn: () => {
      if (!connectionId) throw new Error('Connection ID is required');
      return gscApiService.getConnection(connectionId);
    },
    enabled: !!connectionId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: (data) => {
      // Auto-refetch if sync is running
      if (data?.syncStatus === 'active') {
        return 10 * 1000; // 10 seconds
      }
      return false;
    },
  });
}

/**
 * Hook to create a new GSC connection
 */
export function useCreateGSCConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (config: GSCConnectionConfig) => gscApiService.createConnection(config),
    onSuccess: (newConnection) => {
      // Invalidate and refetch connections list
      queryClient.invalidateQueries({ queryKey: gscKeys.connections() });

      // Add the new connection to the cache
      queryClient.setQueryData(
        gscKeys.connection(newConnection.id),
        newConnection
      );

      toast.success('GSC connection created successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create GSC connection: ${error.message}`);
    },
  });
}

/**
 * Hook to update GSC connection configuration
 */
export function useUpdateGSCConnection(connectionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (updates: Partial<GSCConnectionConfig>) =>
      gscApiService.updateConnection(connectionId, updates),
    onMutate: async (updates) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: gscKeys.connection(connectionId) });

      // Snapshot previous value
      const previousConnection = queryClient.getQueryData<GSCConnection>(
        gscKeys.connection(connectionId)
      );

      // Optimistically update
      if (previousConnection) {
        queryClient.setQueryData(gscKeys.connection(connectionId), {
          ...previousConnection,
          ...updates,
        });
      }

      return { previousConnection };
    },
    onError: (error: Error, variables, context) => {
      // Rollback on error
      if (context?.previousConnection) {
        queryClient.setQueryData(
          gscKeys.connection(connectionId),
          context.previousConnection
        );
      }
      toast.error(`Failed to update connection: ${error.message}`);
    },
    onSuccess: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: gscKeys.connection(connectionId) });
      queryClient.invalidateQueries({ queryKey: gscKeys.connections() });
      toast.success('Connection updated successfully');
    },
  });
}

/**
 * Hook to delete a GSC connection
 */
export function useDeleteGSCConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (connectionId: string) => gscApiService.deleteConnection(connectionId),
    onSuccess: (_, connectionId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: gscKeys.connection(connectionId) });
      queryClient.invalidateQueries({ queryKey: gscKeys.connections() });
      toast.success('GSC connection deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete connection: ${error.message}`);
    },
  });
}

/**
 * Hook to test GSC connection health
 */
export function useTestGSCConnection(connectionId: string) {
  return useMutation({
    mutationFn: () => gscApiService.testConnection(connectionId),
    onSuccess: (result) => {
      if (result.healthy) {
        toast.success('Connection is healthy');
      } else {
        toast.warning(`Connection issue: ${result.message || 'Unknown error'}`);
      }
    },
    onError: (error: Error) => {
      toast.error(`Connection test failed: ${error.message}`);
    },
  });
}

// ============================================================================
// OAuth Flow Hooks
// ============================================================================

/**
 * Hook to initiate OAuth flow
 */
export function useInitiateGSCOAuth() {
  return useMutation({
    mutationFn: (config: GSCConnectionConfig) => gscApiService.initiateOAuthFlow(config),
    onSuccess: (data) => {
      // Redirect to OAuth URL
      if (typeof window !== 'undefined') {
        window.location.href = data.authUrl;
      }
    },
    onError: (error: Error) => {
      toast.error(`Failed to initiate OAuth: ${error.message}`);
    },
  });
}

/**
 * Hook to complete OAuth flow
 */
export function useCompleteGSCOAuth() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ code, state }: { code: string; state: string }) =>
      gscApiService.completeOAuthFlow(code, state),
    onSuccess: (newConnection) => {
      queryClient.invalidateQueries({ queryKey: gscKeys.connections() });
      queryClient.setQueryData(gscKeys.connection(newConnection.id), newConnection);
      toast.success('GSC connected successfully via OAuth');
    },
    onError: (error: Error) => {
      toast.error(`OAuth flow failed: ${error.message}`);
    },
  });
}

// ============================================================================
// Sync Management Hooks
// ============================================================================

/**
 * Hook to trigger manual sync
 */
export function useTriggerGSCSync(connectionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dateRange?: { start: string; end: string }) =>
      gscApiService.triggerSync(connectionId, dateRange),
    onSuccess: (syncJob) => {
      // Update connection status
      queryClient.invalidateQueries({ queryKey: gscKeys.connection(connectionId) });
      toast.success('Sync started successfully');

      // Start polling sync job status
      const pollInterval = setInterval(() => {
        gscApiService.getSyncJobStatus(syncJob.id).then((updatedJob) => {
          if (updatedJob.status === 'completed' || updatedJob.status === 'failed') {
            clearInterval(pollInterval);
            queryClient.invalidateQueries({ queryKey: gscKeys.connection(connectionId) });
            queryClient.invalidateQueries({ queryKey: gscKeys.performance(connectionId) });

            if (updatedJob.status === 'completed') {
              toast.success(`Sync completed: ${updatedJob.recordsSynced} records synced`);
            } else {
              toast.error('Sync failed');
            }
          }
        });
      }, 5000); // Poll every 5 seconds
    },
    onError: (error: Error) => {
      toast.error(`Failed to start sync: ${error.message}`);
    },
  });
}

/**
 * Hook to monitor sync job status
 */
export function useGSCSyncJob(jobId: string | undefined, enabled: boolean = true) {
  return useQuery({
    queryKey: jobId ? gscKeys.syncJob(jobId) : ['gsc-sync-job-null'],
    queryFn: () => {
      if (!jobId) throw new Error('Job ID is required');
      return gscApiService.getSyncJobStatus(jobId);
    },
    enabled: enabled && !!jobId,
    refetchInterval: (data) => {
      // Poll while job is running
      if (data?.status === 'pending' || data?.status === 'running') {
        return 5000; // 5 seconds
      }
      return false;
    },
  });
}

// ============================================================================
// Composite Hook with Full Connection Management
// ============================================================================

/**
 * Comprehensive hook for GSC connection management
 * Combines multiple hooks for a complete connection interface
 */
export function useGSCConnectionManagement(connectionId?: string): UseGSCConnectionReturn {
  const { data: connection, isLoading, error, refetch } = useGSCConnection(connectionId);
  const createMutation = useCreateGSCConnection();
  const updateMutation = useUpdateGSCConnection(connectionId || '');
  const deleteMutation = useDeleteGSCConnection();
  const testMutation = useTestGSCConnection(connectionId || '');
  const syncMutation = useTriggerGSCSync(connectionId || '');

  return {
    connection: connection || null,
    isLoading: isLoading || createMutation.isPending || updateMutation.isPending,
    error: error || createMutation.error || updateMutation.error || deleteMutation.error,
    connect: async (config: GSCConnectionConfig) => {
      const result = await createMutation.mutateAsync(config);
      return result;
    },
    disconnect: async () => {
      if (connectionId) {
        await deleteMutation.mutateAsync(connectionId);
      }
    },
    refresh: async () => {
      await refetch();
    },
    updateConfig: async (config: Partial<GSCConnectionConfig>) => {
      if (connectionId) {
        await updateMutation.mutateAsync(config);
      }
    },
    testConnection: async () => {
      if (connectionId) {
        return await testMutation.mutateAsync();
      }
      return { healthy: false, message: 'No connection ID' };
    },
    triggerSync: async (dateRange?: { start: string; end: string }) => {
      if (connectionId) {
        return await syncMutation.mutateAsync(dateRange);
      }
      throw new Error('No connection ID');
    },
  };
}

// ============================================================================
// Connection Health Monitoring
// ============================================================================

/**
 * Hook to monitor connection health with automatic alerts
 */
export function useGSCConnectionHealth(connectionId: string, alertOnUnhealthy: boolean = true) {
  const { data: connection } = useGSCConnection(connectionId);

  // Monitor health status changes
  useEffect(() => {
    if (connection && alertOnUnhealthy) {
      if (connection.healthStatus === 'unhealthy') {
        toast.error(
          `GSC connection unhealthy: ${connection.errorMessage || 'Unknown error'}`
        );
      } else if (connection.healthStatus === 'degraded') {
        toast.warning('GSC connection degraded - some features may be unavailable');
      }
    }
  }, [connection?.healthStatus, connection?.errorMessage, alertOnUnhealthy]);

  return {
    isHealthy: connection?.healthStatus === 'healthy',
    isDegraded: connection?.healthStatus === 'degraded',
    isUnhealthy: connection?.healthStatus === 'unhealthy',
    errorMessage: connection?.errorMessage,
  };
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook to get active GSC connection (first healthy connection)
 */
export function useActiveGSCConnection() {
  const { data: connections, isLoading } = useGSCConnections();

  const activeConnection = connections?.find(
    (conn) => conn.healthStatus === 'healthy' && conn.syncStatus === 'active'
  );

  return {
    connection: activeConnection || connections?.[0] || null,
    isLoading,
    hasConnection: !!connections && connections.length > 0,
  };
}

// Add missing import
import { useEffect } from 'react';
