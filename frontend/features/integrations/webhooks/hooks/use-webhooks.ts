/**
 * useWebhooks Hook - Manage webhooks with CRUD operations
 */

import { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { webhookApiService } from '../services/webhook-api.service';
import type { Webhook, WebhookConfig, WebhookEvent, WebhookTestResult, UseWebhooksReturn } from '../types';

const QUERY_KEYS = {
  webhooks: ['webhooks'] as const,
  webhook: (id: string) => ['webhooks', id] as const,
};

export function useWebhooks(): UseWebhooksReturn {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  const { data: response, isLoading, error: queryError, refetch } = useQuery({
    queryKey: QUERY_KEYS.webhooks,
    queryFn: () => webhookApiService.getWebhooks(),
    staleTime: 5 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (config: WebhookConfig) => webhookApiService.createWebhook(config),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.webhooks }),
    onError: (error: Error) => setError(error),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<WebhookConfig> }) =>
      webhookApiService.updateWebhook(id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.webhook(data.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.webhooks });
    },
    onError: (error: Error) => setError(error),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => webhookApiService.deleteWebhook(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.webhooks }),
    onError: (error: Error) => setError(error),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      webhookApiService.toggleWebhook(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.webhooks }),
    onError: (error: Error) => setError(error),
  });

  const testMutation = useMutation({
    mutationFn: ({ id, event }: { id: string; event: WebhookEvent }) =>
      webhookApiService.testWebhook({ webhookId: id, event }),
    onError: (error: Error) => setError(error),
  });

  const createWebhook = useCallback(
    async (config: WebhookConfig): Promise<Webhook> => {
      return createMutation.mutateAsync(config);
    },
    [createMutation]
  );

  const updateWebhook = useCallback(
    async (id: string, updates: Partial<WebhookConfig>): Promise<Webhook> => {
      return updateMutation.mutateAsync({ id, updates });
    },
    [updateMutation]
  );

  const deleteWebhook = useCallback(
    async (id: string): Promise<void> => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation]
  );

  const toggleWebhook = useCallback(
    async (id: string, isActive: boolean): Promise<Webhook> => {
      return toggleMutation.mutateAsync({ id, isActive });
    },
    [toggleMutation]
  );

  const testWebhook = useCallback(
    async (id: string, event: WebhookEvent): Promise<WebhookTestResult> => {
      return testMutation.mutateAsync({ id, event });
    },
    [testMutation]
  );

  useEffect(() => {
    if (queryError) setError(queryError as Error);
  }, [queryError]);

  return {
    webhooks: response?.webhooks || [],
    isLoading: isLoading || createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    error,
    createWebhook,
    updateWebhook,
    deleteWebhook,
    toggleWebhook,
    testWebhook,
    refetch,
  };
}

export default useWebhooks;
