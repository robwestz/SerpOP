/**
 * System Health Hook
 * React Query hooks for system health monitoring
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApiService } from '../../services/admin-api.service';
import { toast } from 'sonner';

// Query keys
export const healthKeys = {
  all: ['admin', 'health'] as const,
  system: () => [...healthKeys.all, 'system'] as const,
  service: (name: string) => [...healthKeys.all, 'service', name] as const,
  metrics: (timeRange?: string) =>
    [...healthKeys.all, 'metrics', timeRange] as const,
  alerts: (status?: string) => [...healthKeys.all, 'alerts', status] as const,
  incidents: (status?: string) => [...healthKeys.all, 'incidents', status] as const,
};

/**
 * Hook to fetch overall system health
 */
export function useSystemHealth() {
  return useQuery({
    queryKey: healthKeys.system(),
    queryFn: () => adminApiService.getSystemHealth(),
    staleTime: 10000, // 10 seconds
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

/**
 * Hook to fetch service status
 */
export function useServiceStatus(serviceName: string) {
  return useQuery({
    queryKey: healthKeys.service(serviceName),
    queryFn: () => adminApiService.getServiceStatus(serviceName),
    enabled: !!serviceName,
    staleTime: 10000,
    refetchInterval: 30000,
  });
}

/**
 * Hook to fetch system metrics
 */
export function useSystemMetrics(timeRange?: string) {
  return useQuery({
    queryKey: healthKeys.metrics(timeRange),
    queryFn: () => adminApiService.getSystemMetrics(timeRange),
    staleTime: 10000,
    refetchInterval: 30000,
  });
}

/**
 * Hook to fetch alerts
 */
export function useAlerts(status?: string) {
  return useQuery({
    queryKey: healthKeys.alerts(status),
    queryFn: () => adminApiService.getAlerts(status),
    staleTime: 10000,
    refetchInterval: 15000, // Refetch every 15 seconds for alerts
  });
}

/**
 * Hook to fetch incidents
 */
export function useIncidents(status?: string) {
  return useQuery({
    queryKey: healthKeys.incidents(status),
    queryFn: () => adminApiService.getIncidents(status),
    staleTime: 30000,
  });
}

/**
 * Hook to acknowledge alert
 */
export function useAcknowledgeAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (alertId: string) => adminApiService.acknowledgeAlert(alertId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: healthKeys.alerts() });
      toast.success('Alert acknowledged');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to acknowledge alert');
    },
  });
}

/**
 * Hook to resolve alert
 */
export function useResolveAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ alertId, resolution }: { alertId: string; resolution?: string }) =>
      adminApiService.resolveAlert(alertId, resolution),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: healthKeys.alerts() });
      toast.success('Alert resolved');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to resolve alert');
    },
  });
}

/**
 * Hook to create incident
 */
export function useCreateIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => adminApiService.createIncident(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: healthKeys.incidents() });
      toast.success('Incident created');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create incident');
    },
  });
}

/**
 * Hook to update incident
 */
export function useUpdateIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ incidentId, data }: { incidentId: string; data: any }) =>
      adminApiService.updateIncident(incidentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: healthKeys.incidents() });
      toast.success('Incident updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update incident');
    },
  });
}

/**
 * Hook to add incident update
 */
export function useAddIncidentUpdate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      incidentId,
      message,
      status,
    }: {
      incidentId: string;
      message: string;
      status?: string;
    }) => adminApiService.addIncidentUpdate(incidentId, message, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: healthKeys.incidents() });
      toast.success('Incident updated');
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Failed to add incident update'
      );
    },
  });
}
