/**
 * useAlertHistory Hook
 * React Query hooks for alert history and statistics
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { alertService } from '../services/alert-api.service'
import {
  AlertHistory,
  AlertStatistics,
  GetAlertStatisticsRequest,
  GetAlertStatisticsResponse,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const alertHistoryKeys = {
  all: ['alert-history'] as const,
  lists: () => [...alertHistoryKeys.all, 'list'] as const,
  list: (alertId: string) => [...alertHistoryKeys.lists(), alertId] as const,
  allHistory: (params?: any) => [...alertHistoryKeys.all, 'all', params] as const,
  statistics: () => [...alertHistoryKeys.all, 'statistics'] as const,
  statisticsFiltered: (params: GetAlertStatisticsRequest) =>
    [...alertHistoryKeys.statistics(), params] as const,
  trends: (params?: any) => [...alertHistoryKeys.all, 'trends', params] as const,
  topTypes: (params?: any) => [...alertHistoryKeys.all, 'top-types', params] as const,
}

// ============================================================================
// Get Alert History Hook
// ============================================================================

export interface UseAlertHistoryOptions {
  enabled?: boolean
}

/**
 * Hook to fetch history for a specific alert
 */
export const useAlertHistory = (
  alertId: string,
  options: UseAlertHistoryOptions = {}
): UseQueryResult<AlertHistory[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: alertHistoryKeys.list(alertId),
    queryFn: () => alertService.getAlertHistory(alertId),
    enabled: enabled && !!alertId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  })
}

// ============================================================================
// Get All Alert History Hook
// ============================================================================

export interface UseAllAlertHistoryOptions {
  startDate?: Date
  endDate?: Date
  limit?: number
  offset?: number
  enabled?: boolean
}

/**
 * Hook to fetch history for all alerts
 */
export const useAllAlertHistory = (
  options: UseAllAlertHistoryOptions = {}
): UseQueryResult<AlertHistory[], Error> => {
  const { enabled = true, ...params } = options

  return useQuery({
    queryKey: alertHistoryKeys.allHistory(params),
    queryFn: () => alertService.getAllAlertHistory(params),
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Alert Statistics Hook
// ============================================================================

export interface UseAlertStatisticsOptions extends GetAlertStatisticsRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch alert statistics
 */
export const useAlertStatistics = (
  options: UseAlertStatisticsOptions = {}
): UseQueryResult<GetAlertStatisticsResponse, Error> => {
  const { enabled = true, refetchInterval, ...params } = options

  return useQuery({
    queryKey: alertHistoryKeys.statisticsFiltered(params),
    queryFn: () => alertService.getAlertStatistics(params),
    enabled,
    staleTime: 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Alert Trends Hook
// ============================================================================

export interface UseAlertTrendsOptions {
  startDate?: Date
  endDate?: Date
  groupBy?: 'hour' | 'day' | 'week' | 'month'
  enabled?: boolean
}

/**
 * Hook to fetch alert trends
 */
export const useAlertTrends = (
  options: UseAlertTrendsOptions = {}
): UseQueryResult<
  {
    date: Date
    count: number
    severity: string
  }[],
  Error
> => {
  const { enabled = true, ...params } = options

  return useQuery({
    queryKey: alertHistoryKeys.trends(params),
    queryFn: () => alertService.getAlertTrends(params),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  })
}

// ============================================================================
// Get Top Alert Types Hook
// ============================================================================

export interface UseTopAlertTypesOptions {
  startDate?: Date
  endDate?: Date
  limit?: number
  enabled?: boolean
}

/**
 * Hook to fetch top alert types
 */
export const useTopAlertTypes = (
  options: UseTopAlertTypesOptions = {}
): UseQueryResult<
  {
    type: string
    count: number
    percentage: number
  }[],
  Error
> => {
  const { enabled = true, ...params } = options

  return useQuery({
    queryKey: alertHistoryKeys.topTypes(params),
    queryFn: () => alertService.getTopAlertTypes(params),
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Format alert statistics for display
 */
export const formatAlertStatistics = (
  statistics: AlertStatistics
): {
  label: string
  value: number
  color: string
}[] => {
  return [
    {
      label: 'Active Alerts',
      value: statistics.activeAlerts,
      color: 'text-red-600',
    },
    {
      label: 'Resolved Alerts',
      value: statistics.resolvedAlerts,
      color: 'text-green-600',
    },
    {
      label: 'Dismissed Alerts',
      value: statistics.dismissedAlerts,
      color: 'text-gray-600',
    },
    {
      label: 'Snoozed Alerts',
      value: statistics.snoozedAlerts,
      color: 'text-blue-600',
    },
  ]
}

/**
 * Calculate alert response time in hours
 */
export const calculateResponseTime = (history: AlertHistory[]): number => {
  const triggered = history.find((h) => h.action === 'TRIGGERED')
  const acknowledged = history.find((h) => h.action === 'ACKNOWLEDGED')

  if (!triggered || !acknowledged) return 0

  const diff =
    new Date(acknowledged.performedAt).getTime() -
    new Date(triggered.performedAt).getTime()
  return diff / (1000 * 60 * 60) // Convert to hours
}

/**
 * Get latest history action
 */
export const getLatestAction = (history: AlertHistory[]): AlertHistory | undefined => {
  if (history.length === 0) return undefined
  return history.reduce((latest, current) =>
    new Date(current.performedAt) > new Date(latest.performedAt)
      ? current
      : latest
  )
}
