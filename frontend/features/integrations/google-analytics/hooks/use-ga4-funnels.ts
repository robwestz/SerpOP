/**
 * GA4 Conversion Funnels Hook
 *
 * React Query hook for funnel analysis including:
 * - Funnel CRUD operations
 * - Funnel data fetching
 * - Funnel comparison
 * - Drop-off analysis
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tantml/react-query';
import { ga4ApiService } from '../services/ga4-api.service';
import type {
  GA4Funnel,
  GA4FunnelData,
  GA4FunnelComparison,
  GA4DateRange,
  UseGA4FunnelsReturn,
} from '../types';
import { useToast } from '@/components/ui/use-toast';

const GA4_FUNNELS_KEYS = {
  all: ['ga4-funnels'] as const,
  lists: () => [...GA4_FUNNELS_KEYS.all, 'list'] as const,
  list: (connectionId: string) => [...GA4_FUNNELS_KEYS.lists(), connectionId] as const,
  details: () => [...GA4_FUNNELS_KEYS.all, 'detail'] as const,
  detail: (connectionId: string, funnelId: string) =>
    [...GA4_FUNNELS_KEYS.details(), connectionId, funnelId] as const,
  data: (connectionId: string, funnelId: string, dateRange: GA4DateRange) =>
    [...GA4_FUNNELS_KEYS.all, 'data', connectionId, funnelId, dateRange] as const,
};

export function useGA4Funnels(connectionId: string): UseGA4FunnelsReturn {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeFunnelId, setActiveFunnelId] = useState<string | null>(null);

  // Query: Get all funnels
  const {
    data: funnels = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: GA4_FUNNELS_KEYS.list(connectionId),
    queryFn: () => ga4ApiService.getFunnels(connectionId),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Query: Get active funnel
  const { data: activeFunnel = null } = useQuery({
    queryKey: GA4_FUNNELS_KEYS.detail(connectionId, activeFunnelId || ''),
    queryFn: () => ga4ApiService.getFunnel(connectionId, activeFunnelId!),
    enabled: !!connectionId && !!activeFunnelId,
    staleTime: 5 * 60 * 1000,
  });

  // Mutation: Create funnel
  const createFunnelMutation = useMutation({
    mutationFn: (funnel: Omit<GA4Funnel, 'id' | 'createdAt' | 'updatedAt' | 'data'>) =>
      ga4ApiService.createFunnel(connectionId, funnel),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: GA4_FUNNELS_KEYS.list(connectionId) });
      setActiveFunnelId(data.id);
      toast({
        title: 'Funnel Created',
        description: `Funnel "${data.name}" has been created successfully`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Creation Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation: Update funnel
  const updateFunnelMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<GA4Funnel> }) =>
      ga4ApiService.updateFunnel(connectionId, id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: GA4_FUNNELS_KEYS.detail(connectionId, data.id) });
      queryClient.invalidateQueries({ queryKey: GA4_FUNNELS_KEYS.list(connectionId) });
      toast({
        title: 'Funnel Updated',
        description: 'Funnel settings have been updated successfully',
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

  // Mutation: Delete funnel
  const deleteFunnelMutation = useMutation({
    mutationFn: (id: string) => ga4ApiService.deleteFunnel(connectionId, id),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: GA4_FUNNELS_KEYS.list(connectionId) });
      if (activeFunnelId === deletedId) {
        setActiveFunnelId(null);
      }
      toast({
        title: 'Funnel Deleted',
        description: 'Funnel has been removed successfully',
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

  // Mutation: Refresh funnel data
  const refreshFunnelDataMutation = useMutation({
    mutationFn: ({ id, dateRange }: { id: string; dateRange: GA4DateRange }) =>
      ga4ApiService.getFunnelData(connectionId, id, dateRange),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: GA4_FUNNELS_KEYS.detail(connectionId, id) });
      toast({
        title: 'Data Refreshed',
        description: 'Funnel data has been updated',
      });
    },
  });

  // Mutation: Compare funnel
  const compareFunnelMutation = useMutation({
    mutationFn: ({
      id,
      comparison,
    }: {
      id: string;
      comparison: Partial<GA4FunnelComparison>;
    }) => ga4ApiService.compareFunnel(connectionId, id, comparison),
  });

  return {
    funnels,
    activeFunnel,
    isLoading,
    error: error as Error | null,
    createFunnel: (funnel) => createFunnelMutation.mutateAsync(funnel),
    updateFunnel: (id, updates) => updateFunnelMutation.mutateAsync({ id, updates }),
    deleteFunnel: (id) => deleteFunnelMutation.mutateAsync(id),
    selectFunnel: setActiveFunnelId,
    refreshFunnelData: (id) =>
      refreshFunnelDataMutation.mutateAsync({
        id,
        dateRange: { startDate: '7daysAgo', endDate: 'today' },
      }),
    compareFunnel: (comparison) => {
      if (!activeFunnelId) throw new Error('No active funnel selected');
      return compareFunnelMutation.mutateAsync({ id: activeFunnelId, comparison });
    },
  };
}
