/**
 * useAlerts Hook
 * React Query hooks for alert management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { alertService } from '../services/alert-api.service'
import {
  Alert,
  GetAlertsRequest,
  GetAlertsResponse,
  SnoozeAlertRequest,
  BulkAlertActionRequest,
  AlertStatus,
  AlertSeverity,
  AlertCategory,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const alertKeys = {
  all: ['alerts'] as const,
  lists: () => [...alertKeys.all, 'list'] as const,
  list: (filters: GetAlertsRequest) => [...alertKeys.lists(), filters] as const,
  details: () => [...alertKeys.all, 'detail'] as const,
  detail: (id: string) => [...alertKeys.details(), id] as const,
  statistics: () => [...alertKeys.all, 'statistics'] as const,
  trends: () => [...alertKeys.all, 'trends'] as const,
  topTypes: () => [...alertKeys.all, 'top-types'] as const,
}

// ============================================================================
// Get Alerts Hook
// ============================================================================

export interface UseAlertsOptions extends GetAlertsRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch alerts with filters
 */
export const useAlerts = (
  options: UseAlertsOptions = {}
): UseQueryResult<GetAlertsResponse, Error> => {
  const {
    enabled = true,
    refetchInterval,
    ...filters
  } = options

  return useQuery({
    queryKey: alertKeys.list(filters),
    queryFn: () => alertService.getAlerts(filters),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Single Alert Hook
// ============================================================================

export interface UseAlertOptions {
  enabled?: boolean
}

/**
 * Hook to fetch a single alert by ID
 */
export const useAlert = (
  alertId: string,
  options: UseAlertOptions = {}
): UseQueryResult<Alert, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: alertKeys.detail(alertId),
    queryFn: () => alertService.getAlert(alertId),
    enabled: enabled && !!alertId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Active Alerts Hook
// ============================================================================

/**
 * Hook to fetch active alerts
 */
export const useActiveAlerts = (
  options: Omit<UseAlertsOptions, 'status'> = {}
): UseQueryResult<GetAlertsResponse, Error> => {
  return useAlerts({
    ...options,
    status: [AlertStatus.ACTIVE],
  })
}

// ============================================================================
// Get Critical Alerts Hook
// ============================================================================

/**
 * Hook to fetch critical alerts
 */
export const useCriticalAlerts = (
  options: Omit<UseAlertsOptions, 'severity'> = {}
): UseQueryResult<GetAlertsResponse, Error> => {
  return useAlerts({
    ...options,
    severity: [AlertSeverity.CRITICAL, AlertSeverity.HIGH],
  })
}

// ============================================================================
// Acknowledge Alert Mutation
// ============================================================================

/**
 * Hook to acknowledge an alert
 */
export const useAcknowledgeAlert = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ alertId, comment }: { alertId: string; comment?: string }) =>
      alertService.acknowledgeAlert(alertId, comment),
    onSuccess: (data) => {
      // Invalidate alerts queries
      queryClient.invalidateQueries({ queryKey: alertKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertKeys.detail(data.id) })
      queryClient.invalidateQueries({ queryKey: alertKeys.statistics() })

      toast({
        title: 'Alert acknowledged',
        description: 'The alert has been acknowledged successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to acknowledge alert.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Resolve Alert Mutation
// ============================================================================

/**
 * Hook to resolve an alert
 */
export const useResolveAlert = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ alertId, comment }: { alertId: string; comment?: string }) =>
      alertService.resolveAlert(alertId, comment),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertKeys.detail(data.id) })
      queryClient.invalidateQueries({ queryKey: alertKeys.statistics() })

      toast({
        title: 'Alert resolved',
        description: 'The alert has been marked as resolved.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to resolve alert.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Dismiss Alert Mutation
// ============================================================================

/**
 * Hook to dismiss an alert
 */
export const useDismissAlert = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ alertId, reason }: { alertId: string; reason?: string }) =>
      alertService.dismissAlert(alertId, reason),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertKeys.detail(data.id) })
      queryClient.invalidateQueries({ queryKey: alertKeys.statistics() })

      toast({
        title: 'Alert dismissed',
        description: 'The alert has been dismissed.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to dismiss alert.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Snooze Alert Mutation
// ============================================================================

/**
 * Hook to snooze an alert
 */
export const useSnoozeAlert = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (data: SnoozeAlertRequest) => alertService.snoozeAlert(data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: alertKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertKeys.detail(data.id) })
      queryClient.invalidateQueries({ queryKey: alertKeys.statistics() })

      toast({
        title: 'Alert snoozed',
        description: `Alert snoozed for ${variables.duration} ${variables.unit}.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to snooze alert.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Bulk Alert Actions Mutation
// ============================================================================

/**
 * Hook to perform bulk actions on alerts
 */
export const useBulkAlertAction = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (data: BulkAlertActionRequest) =>
      alertService.bulkAlertAction(data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: alertKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertKeys.statistics() })

      const actionText = {
        acknowledge: 'acknowledged',
        resolve: 'resolved',
        dismiss: 'dismissed',
        snooze: 'snoozed',
      }[variables.action]

      toast({
        title: 'Bulk action completed',
        description: `${variables.alertIds.length} alerts ${actionText}.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to perform bulk action.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Filter alerts by status
 */
export const filterAlertsByStatus = (
  alerts: Alert[],
  status: AlertStatus
): Alert[] => {
  return alerts.filter((alert) => alert.status === status)
}

/**
 * Filter alerts by severity
 */
export const filterAlertsBySeverity = (
  alerts: Alert[],
  severity: AlertSeverity
): Alert[] => {
  return alerts.filter((alert) => alert.severity === severity)
}

/**
 * Filter alerts by category
 */
export const filterAlertsByCategory = (
  alerts: Alert[],
  category: AlertCategory
): Alert[] => {
  return alerts.filter((alert) => alert.rule.category === category)
}

/**
 * Sort alerts by triggered date
 */
export const sortAlertsByDate = (
  alerts: Alert[],
  order: 'asc' | 'desc' = 'desc'
): Alert[] => {
  return [...alerts].sort((a, b) => {
    const dateA = new Date(a.triggeredAt).getTime()
    const dateB = new Date(b.triggeredAt).getTime()
    return order === 'desc' ? dateB - dateA : dateA - dateB
  })
}

/**
 * Sort alerts by severity
 */
export const sortAlertsBySeverity = (alerts: Alert[]): Alert[] => {
  const severityOrder = {
    [AlertSeverity.CRITICAL]: 0,
    [AlertSeverity.HIGH]: 1,
    [AlertSeverity.MEDIUM]: 2,
    [AlertSeverity.LOW]: 3,
  }

  return [...alerts].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  )
}

/**
 * Get alert color by severity
 */
export const getAlertColor = (severity: AlertSeverity): string => {
  const colors = {
    [AlertSeverity.CRITICAL]: 'text-red-600',
    [AlertSeverity.HIGH]: 'text-orange-600',
    [AlertSeverity.MEDIUM]: 'text-yellow-600',
    [AlertSeverity.LOW]: 'text-blue-600',
  }
  return colors[severity]
}

/**
 * Get alert status color
 */
export const getAlertStatusColor = (status: AlertStatus): string => {
  const colors = {
    [AlertStatus.ACTIVE]: 'text-red-600',
    [AlertStatus.ACKNOWLEDGED]: 'text-yellow-600',
    [AlertStatus.RESOLVED]: 'text-green-600',
    [AlertStatus.DISMISSED]: 'text-gray-600',
    [AlertStatus.SNOOZED]: 'text-blue-600',
  }
  return colors[status]
}
