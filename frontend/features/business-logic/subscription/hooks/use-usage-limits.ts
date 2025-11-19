/**
 * useUsageLimits Hook
 * React Query hook for managing usage limits
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { subscriptionService } from '../services/subscription-api.service'
import {
  GetUsageLimitsResponse,
  UsageLimitSummary,
  UsageLimit,
  FeatureCategory,
  SubscriptionMetrics,
  PlanRecommendation,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const usageLimitsKeys = {
  all: ['usage-limits'] as const,
  summary: () => [...usageLimitsKeys.all, 'summary'] as const,
  details: () => [...usageLimitsKeys.all, 'details'] as const,
  detail: (params: Record<string, any>) =>
    [...usageLimitsKeys.details(), params] as const,
  check: (featureId: string) =>
    [...usageLimitsKeys.all, 'check', featureId] as const,
  metrics: () => [...usageLimitsKeys.all, 'metrics'] as const,
  recommendations: () => [...usageLimitsKeys.all, 'recommendations'] as const,
}

// ============================================================================
// Get Usage Limits
// ============================================================================

export interface UseUsageLimitsOptions {
  category?: FeatureCategory
  includeHistory?: boolean
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch usage limits for current subscription
 */
export const useUsageLimits = (
  options: UseUsageLimitsOptions = {}
): UseQueryResult<GetUsageLimitsResponse, Error> => {
  const {
    category,
    includeHistory = false,
    enabled = true,
    refetchInterval = 60000, // Default: refetch every minute
  } = options

  return useQuery({
    queryKey: usageLimitsKeys.detail({ category, includeHistory }),
    queryFn: () =>
      subscriptionService.getUsageLimits({
        category,
        includeHistory,
      }),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval,
    refetchOnWindowFocus: true,
    retry: 2,
  })
}

// ============================================================================
// Get Usage Limit Summary
// ============================================================================

/**
 * Hook to fetch usage limit summary
 */
export const useUsageLimitSummary = (
  options: { enabled?: boolean; refetchInterval?: number } = {}
): UseQueryResult<UsageLimitSummary, Error> => {
  const { enabled = true, refetchInterval = 60000 } = options

  return useQuery({
    queryKey: usageLimitsKeys.summary(),
    queryFn: () => subscriptionService.getUsageLimitSummary(),
    enabled,
    staleTime: 30 * 1000,
    gcTime: 2 * 60 * 1000,
    refetchInterval,
    refetchOnWindowFocus: true,
    retry: 2,
  })
}

// ============================================================================
// Check Limit Exceeded
// ============================================================================

/**
 * Hook to check if a specific feature limit is exceeded
 */
export const useCheckLimitExceeded = (
  featureId: string,
  options: { enabled?: boolean } = {}
): UseQueryResult<boolean, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: usageLimitsKeys.check(featureId),
    queryFn: () => subscriptionService.checkLimitExceeded(featureId),
    enabled: enabled && !!featureId,
    staleTime: 30 * 1000,
    gcTime: 2 * 60 * 1000,
    retry: 1,
  })
}

// ============================================================================
// Get Subscription Metrics
// ============================================================================

/**
 * Hook to fetch subscription metrics
 */
export const useSubscriptionMetrics = (
  options: { enabled?: boolean } = {}
): UseQueryResult<SubscriptionMetrics, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: usageLimitsKeys.metrics(),
    queryFn: () => subscriptionService.getSubscriptionMetrics(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Plan Recommendations
// ============================================================================

/**
 * Hook to fetch plan recommendations based on usage
 */
export const usePlanRecommendations = (
  options: { enabled?: boolean } = {}
): UseQueryResult<PlanRecommendation[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: usageLimitsKeys.recommendations(),
    queryFn: () => subscriptionService.getPlanRecommendations(),
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Usage Limit Helper Functions
// ============================================================================

/**
 * Get usage limit by name
 */
export const getUsageLimitByName = (
  limits: UsageLimit[],
  name: string
): UsageLimit | undefined => {
  return limits.find((limit) => limit.name === name)
}

/**
 * Get usage limits by category
 */
export const getUsageLimitsByCategory = (
  limits: UsageLimit[],
  category: FeatureCategory
): UsageLimit[] => {
  return limits.filter((limit) => limit.category === category)
}

/**
 * Check if limit is exceeded
 */
export const isLimitExceeded = (limit: UsageLimit): boolean => {
  if (limit.unlimited) return false
  return limit.current >= limit.limit
}

/**
 * Check if limit is nearing (> threshold)
 */
export const isLimitNearing = (
  limit: UsageLimit,
  threshold: number = 80
): boolean => {
  if (limit.unlimited) return false
  return limit.percentage >= threshold && limit.percentage < 100
}

/**
 * Check if limit is critical (> 90%)
 */
export const isLimitCritical = (limit: UsageLimit): boolean => {
  if (limit.unlimited) return false
  return limit.percentage >= limit.criticalThreshold
}

/**
 * Check if limit is in warning state (> 70%)
 */
export const isLimitWarning = (limit: UsageLimit): boolean => {
  if (limit.unlimited) return false
  return (
    limit.percentage >= limit.warningThreshold &&
    limit.percentage < limit.criticalThreshold
  )
}

/**
 * Get remaining usage for limit
 */
export const getRemainingUsage = (limit: UsageLimit): number => {
  if (limit.unlimited) return Infinity
  const remaining = limit.limit - limit.current
  return remaining > 0 ? remaining : 0
}

/**
 * Get usage status color
 */
export const getUsageStatusColor = (limit: UsageLimit): string => {
  if (limit.unlimited) return 'green'
  if (isLimitExceeded(limit)) return 'red'
  if (isLimitCritical(limit)) return 'orange'
  if (isLimitWarning(limit)) return 'yellow'
  return 'green'
}

/**
 * Get usage status label
 */
export const getUsageStatusLabel = (limit: UsageLimit): string => {
  if (limit.unlimited) return 'Unlimited'
  if (isLimitExceeded(limit)) return 'Exceeded'
  if (isLimitCritical(limit)) return 'Critical'
  if (isLimitWarning(limit)) return 'Warning'
  return 'Good'
}

/**
 * Format usage display
 */
export const formatUsageDisplay = (limit: UsageLimit): string => {
  if (limit.unlimited) return 'Unlimited'
  return `${limit.current.toLocaleString()} / ${limit.limit.toLocaleString()} ${
    limit.unit
  }`
}

/**
 * Format percentage display
 */
export const formatPercentageDisplay = (percentage: number): string => {
  return `${Math.round(percentage)}%`
}

/**
 * Calculate days until reset
 */
export const getDaysUntilReset = (limit: UsageLimit): number | null => {
  if (!limit.resetDate) return null

  const now = new Date()
  const resetDate = new Date(limit.resetDate)
  const diffTime = resetDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return diffDays > 0 ? diffDays : 0
}

/**
 * Format reset date display
 */
export const formatResetDate = (limit: UsageLimit): string => {
  if (!limit.resetDate) return 'N/A'

  const resetDate = new Date(limit.resetDate)
  const daysUntil = getDaysUntilReset(limit)

  if (daysUntil === null) return 'N/A'
  if (daysUntil === 0) return 'Today'
  if (daysUntil === 1) return 'Tomorrow'
  if (daysUntil <= 7) return `In ${daysUntil} days`

  return resetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Sort limits by percentage (descending)
 */
export const sortLimitsByUsage = (limits: UsageLimit[]): UsageLimit[] => {
  return [...limits].sort((a, b) => {
    if (a.unlimited) return 1
    if (b.unlimited) return -1
    return b.percentage - a.percentage
  })
}

/**
 * Get exceeded limits
 */
export const getExceededLimits = (limits: UsageLimit[]): UsageLimit[] => {
  return limits.filter((limit) => isLimitExceeded(limit))
}

/**
 * Get warning limits
 */
export const getWarningLimits = (limits: UsageLimit[]): UsageLimit[] => {
  return limits.filter(
    (limit) => isLimitWarning(limit) || isLimitCritical(limit)
  )
}

/**
 * Get healthy limits
 */
export const getHealthyLimits = (limits: UsageLimit[]): UsageLimit[] => {
  return limits.filter(
    (limit) =>
      !isLimitExceeded(limit) &&
      !isLimitWarning(limit) &&
      !isLimitCritical(limit)
  )
}

/**
 * Calculate overall usage health score (0-100)
 */
export const calculateUsageHealthScore = (limits: UsageLimit[]): number => {
  if (limits.length === 0) return 100

  const nonUnlimitedLimits = limits.filter((limit) => !limit.unlimited)
  if (nonUnlimitedLimits.length === 0) return 100

  const totalPercentage = nonUnlimitedLimits.reduce(
    (sum, limit) => sum + limit.percentage,
    0
  )
  const averagePercentage = totalPercentage / nonUnlimitedLimits.length

  // Invert the percentage so lower usage = higher score
  return Math.max(0, Math.min(100, 100 - averagePercentage))
}

/**
 * Get usage health label
 */
export const getUsageHealthLabel = (score: number): string => {
  if (score >= 80) return 'Excellent'
  if (score >= 60) return 'Good'
  if (score >= 40) return 'Fair'
  if (score >= 20) return 'Poor'
  return 'Critical'
}

/**
 * Get usage health color
 */
export const getUsageHealthColor = (score: number): string => {
  if (score >= 80) return 'green'
  if (score >= 60) return 'blue'
  if (score >= 40) return 'yellow'
  if (score >= 20) return 'orange'
  return 'red'
}
