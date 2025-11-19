/**
 * useWebhookLogs Hook - Track webhook delivery logs and history
 */

import { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { webhookApiService } from '../services/webhook-api.service';
import type { DeliveryLog, WebhookDelivery, UseWebhookLogsReturn } from '../types';

const QUERY_KEYS = {
  logs: (webhookId: string) => ['webhooks', webhookId, 'logs'] as const,
  deliveries: (webhookId: string) => ['webhooks', webhookId, 'deliveries'] as const,
};

export function useWebhookLogs(webhookId: string, limit: number = 100): UseWebhookLogsReturn {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  const { data: logs, isLoading: logsLoading, error: logsError, refetch: refetchLogs } = useQuery({
    queryKey: QUERY_KEYS.logs(webhookId),
    queryFn: () => webhookApiService.getDeliveryLogs(webhookId, limit),
    enabled: !!webhookId,
    staleTime: 30 * 1000,
  });

  const { data: deliveries, isLoading: deliveriesLoading, error: deliveriesError, refetch: refetchDeliveries } = useQuery({
    queryKey: QUERY_KEYS.deliveries(webhookId),
    queryFn: () => webhookApiService.getDeliveries(webhookId, limit),
    enabled: !!webhookId,
    staleTime: 30 * 1000,
  });

  const retryMutation = useMutation({
    mutationFn: (deliveryId: string) => webhookApiService.retryDelivery(deliveryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.deliveries(webhookId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.logs(webhookId) });
    },
    onError: (error: Error) => setError(error),
  });

  const retryDelivery = useCallback(
    async (deliveryId: string): Promise<void> => {
      await retryMutation.mutateAsync(deliveryId);
    },
    [retryMutation]
  );

  const refetch = useCallback(async () => {
    await Promise.all([refetchLogs(), refetchDeliveries()]);
  }, [refetchLogs, refetchDeliveries]);

  useEffect(() => {
    if (logsError || deliveriesError) {
      setError((logsError || deliveriesError) as Error);
    }
  }, [logsError, deliveriesError]);

  return {
    logs: logs || [],
    deliveries: deliveries || [],
    isLoading: logsLoading || deliveriesLoading || retryMutation.isPending,
    error,
    refetch,
    retryDelivery,
  };
}

export default useWebhookLogs;
