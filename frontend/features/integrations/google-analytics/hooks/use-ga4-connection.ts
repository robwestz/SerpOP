/**
 * GA4 Connection Management Hook
 *
 * React Query hook for managing GA4 connections including:
 * - Connection CRUD operations
 * - OAuth flow
 * - Property & data stream selection
 * - Connection health monitoring
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ga4ApiService } from '../services/ga4-api.service';
import type {
  GA4Connection,
  GA4ConnectionConfig,
  GA4Property,
  GA4DataStream,
  UseGA4ConnectionReturn,
} from '../types';
import { useToast } from '@/components/ui/use-toast';

const GA4_CONNECTION_KEYS = {
  all: ['ga4-connections'] as const,
  lists: () => [...GA4_CONNECTION_KEYS.all, 'list'] as const,
  list: (filters: string) => [...GA4_CONNECTION_KEYS.lists(), { filters }] as const,
  details: () => [...GA4_CONNECTION_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...GA4_CONNECTION_KEYS.details(), id] as const,
  properties: ['ga4-properties'] as const,
  dataStreams: (propertyId: string) => ['ga4-data-streams', propertyId] as const,
};

export function useGA4Connection(connectionId?: string): UseGA4ConnectionReturn {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Query: Get all connections
  const { data: connections = [] } = useQuery({
    queryKey: GA4_CONNECTION_KEYS.lists(),
    queryFn: () => ga4ApiService.getConnections(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Query: Get specific connection
  const {
    data: connection = null,
    isLoading,
    error,
  } = useQuery({
    queryKey: GA4_CONNECTION_KEYS.detail(connectionId || ''),
    queryFn: () => ga4ApiService.getConnection(connectionId!),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000,
  });

  // Query: Get available properties
  const { data: properties = [] } = useQuery({
    queryKey: GA4_CONNECTION_KEYS.properties,
    queryFn: () => ga4ApiService.getProperties(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Query: Get data streams for a property
  const getDataStreams = async (propertyId: string): Promise<GA4DataStream[]> => {
    return queryClient.fetchQuery({
      queryKey: GA4_CONNECTION_KEYS.dataStreams(propertyId),
      queryFn: () => ga4ApiService.getDataStreams(propertyId),
      staleTime: 10 * 60 * 1000,
    });
  };

  // Mutation: Create connection
  const createConnectionMutation = useMutation({
    mutationFn: (config: GA4ConnectionConfig) => ga4ApiService.createConnection(config),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: GA4_CONNECTION_KEYS.lists() });
      toast({
        title: 'Connection Created',
        description: `Successfully connected to ${data.propertyName}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Connection Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation: Update connection
  const updateConnectionMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<GA4ConnectionConfig> }) =>
      ga4ApiService.updateConnection(id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: GA4_CONNECTION_KEYS.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: GA4_CONNECTION_KEYS.lists() });
      toast({
        title: 'Connection Updated',
        description: 'Connection settings have been updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Update Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation: Delete connection
  const deleteConnectionMutation = useMutation({
    mutationFn: (id: string) => ga4ApiService.deleteConnection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GA4_CONNECTION_KEYS.lists() });
      toast({
        title: 'Connection Deleted',
        description: 'GA4 connection has been removed',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Delete Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation: Test connection
  const testConnectionMutation = useMutation({
    mutationFn: (id: string) => ga4ApiService.testConnection(id),
    onSuccess: (data) => {
      if (data.healthy) {
        toast({
          title: 'Connection Healthy',
          description: 'GA4 connection is working correctly',
        });
      } else {
        toast({
          title: 'Connection Issues',
          description: data.message || 'Connection test failed',
          variant: 'destructive',
        });
      }
    },
  });

  // Mutation: Trigger sync
  const triggerSyncMutation = useMutation({
    mutationFn: ({ id, dateRange }: { id: string; dateRange?: any }) =>
      ga4ApiService.triggerSync(id, dateRange),
    onSuccess: () => {
      toast({
        title: 'Sync Started',
        description: 'Data synchronization has been initiated',
      });
    },
  });

  const dataStreams = connection?.propertyId
    ? queryClient.getQueryData<GA4DataStream[]>(
        GA4_CONNECTION_KEYS.dataStreams(connection.propertyId)
      ) || []
    : [];

  return {
    connection,
    properties,
    dataStreams,
    isLoading,
    error: error as Error | null,
    connect: (config: GA4ConnectionConfig) => createConnectionMutation.mutateAsync(config),
    disconnect: () => {
      if (!connectionId) throw new Error('No connection ID provided');
      return deleteConnectionMutation.mutateAsync(connectionId);
    },
    refresh: async () => {
      await queryClient.invalidateQueries({
        queryKey: GA4_CONNECTION_KEYS.detail(connectionId || ''),
      });
    },
    updateConfig: (config: Partial<GA4ConnectionConfig>) => {
      if (!connectionId) throw new Error('No connection ID provided');
      return updateConnectionMutation.mutateAsync({ id: connectionId, updates: config });
    },
    testConnection: async () => {
      if (!connectionId) throw new Error('No connection ID provided');
      return testConnectionMutation.mutateAsync(connectionId);
    },
  };
}
