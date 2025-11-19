/**
 * useCurrentSubscription Hook
 * React Query hook for managing current subscription
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { subscriptionService } from '../services/subscription-api.service'
import {
  GetCurrentSubscriptionResponse,
  CurrentSubscription,
  SubscriptionStatus,
  SubscriptionTier,
  UsageLimitSummary,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const currentSubscriptionKeys = {
  all: ['current-subscription'] as const,
  details: () => [...currentSubscriptionKeys.all, 'detail'] as const,
  status: () => [...currentSubscriptionKeys.all, 'status'] as const,
}

// ============================================================================
// Get Current Subscription
// ============================================================================

export interface UseCurrentSubscriptionOptions {
  enabled?: boolean
  refetchInterval?: number
  refetchOnWindowFocus?: boolean
}

/**
 * Hook to fetch current user's subscription
 */
export const useCurrentSubscription = (
  options: UseCurrentSubscriptionOptions = {}
): UseQueryResult<GetCurrentSubscriptionResponse, Error> => {
  const {
    enabled = true,
    refetchInterval,
    refetchOnWindowFocus = true,
  } = options

  return useQuery({
    queryKey: currentSubscriptionKeys.details(),
    queryFn: () => subscriptionService.getCurrentSubscription(),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    refetchOnWindowFocus,
    retry: 2,
  })
}

// ============================================================================
// Check Active Subscription
// ============================================================================

/**
 * Hook to check if user has active subscription
 */
export const useHasActiveSubscription = (
  options: UseCurrentSubscriptionOptions = {}
): UseQueryResult<boolean, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: currentSubscriptionKeys.status(),
    queryFn: () => subscriptionService.hasActiveSubscription(),
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
  })
}

// ============================================================================
// Subscription State Helpers
// ============================================================================

/**
 * Check if subscription is active
 */
export const isSubscriptionActive = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.status === SubscriptionStatus.ACTIVE
}

/**
 * Check if subscription is trialing
 */
export const isSubscriptionTrialing = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.status === SubscriptionStatus.TRIALING
}

/**
 * Check if subscription is canceled
 */
export const isSubscriptionCanceled = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.status === SubscriptionStatus.CANCELED
}

/**
 * Check if subscription is past due
 */
export const isSubscriptionPastDue = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.status === SubscriptionStatus.PAST_DUE
}

/**
 * Check if subscription is paused
 */
export const isSubscriptionPaused = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.status === SubscriptionStatus.PAUSED
}

/**
 * Check if subscription is expired
 */
export const isSubscriptionExpired = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.status === SubscriptionStatus.EXPIRED
}

/**
 * Check if subscription will be canceled at period end
 */
export const willCancelAtPeriodEnd = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  return subscription.cancelAtPeriodEnd
}

/**
 * Get days until subscription ends
 */
export const getDaysUntilEnd = (
  subscription?: CurrentSubscription
): number | null => {
  if (!subscription) return null

  const now = new Date()
  const endDate = new Date(subscription.currentPeriodEnd)
  const diffTime = endDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return diffDays > 0 ? diffDays : 0
}

/**
 * Get days until trial ends
 */
export const getDaysUntilTrialEnd = (
  subscription?: CurrentSubscription
): number | null => {
  if (!subscription || !subscription.trialEnd) return null

  const now = new Date()
  const trialEndDate = new Date(subscription.trialEnd)
  const diffTime = trialEndDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return diffDays > 0 ? diffDays : 0
}

/**
 * Check if trial is ending soon (within 3 days)
 */
export const isTrialEndingSoon = (
  subscription?: CurrentSubscription
): boolean => {
  const daysLeft = getDaysUntilTrialEnd(subscription)
  return daysLeft !== null && daysLeft <= 3 && daysLeft > 0
}

/**
 * Check if subscription is on specific tier
 */
export const isOnTier = (
  subscription: CurrentSubscription | undefined,
  tier: SubscriptionTier
): boolean => {
  if (!subscription) return false
  return subscription.plan.tier === tier
}

/**
 * Check if subscription is on Free tier
 */
export const isOnFreeTier = (
  subscription?: CurrentSubscription
): boolean => {
  return isOnTier(subscription, SubscriptionTier.FREE)
}

/**
 * Check if subscription is on Pro tier or higher
 */
export const isProOrHigher = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  const tier = subscription.plan.tier
  return [
    SubscriptionTier.PRO,
    SubscriptionTier.BUSINESS,
    SubscriptionTier.ENTERPRISE,
    SubscriptionTier.WHITE_LABEL,
  ].includes(tier)
}

/**
 * Check if subscription is on Business tier or higher
 */
export const isBusinessOrHigher = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  const tier = subscription.plan.tier
  return [
    SubscriptionTier.BUSINESS,
    SubscriptionTier.ENTERPRISE,
    SubscriptionTier.WHITE_LABEL,
  ].includes(tier)
}

/**
 * Check if subscription is on Enterprise tier or higher
 */
export const isEnterpriseOrHigher = (
  subscription?: CurrentSubscription
): boolean => {
  if (!subscription) return false
  const tier = subscription.plan.tier
  return [
    SubscriptionTier.ENTERPRISE,
    SubscriptionTier.WHITE_LABEL,
  ].includes(tier)
}

// ============================================================================
// Usage Limit Helpers
// ============================================================================

/**
 * Check if any usage limit is exceeded
 */
export const hasExceededLimits = (
  usage?: UsageLimitSummary
): boolean => {
  if (!usage) return false
  return usage.exceededLimits > 0
}

/**
 * Check if any usage limit is nearing (> 80%)
 */
export const hasNearingLimits = (
  usage?: UsageLimitSummary
): boolean => {
  if (!usage) return false
  return usage.nearingLimits > 0
}

/**
 * Get usage percentage for a specific feature
 */
export const getFeatureUsagePercentage = (
  usage: UsageLimitSummary | undefined,
  featureName: string
): number => {
  if (!usage) return 0

  const limit = usage.limits.find((l) => l.name === featureName)
  if (!limit) return 0

  return limit.percentage
}

/**
 * Check if specific feature limit is exceeded
 */
export const isFeatureLimitExceeded = (
  usage: UsageLimitSummary | undefined,
  featureName: string
): boolean => {
  const percentage = getFeatureUsagePercentage(usage, featureName)
  return percentage >= 100
}

/**
 * Check if specific feature limit is nearing (> 80%)
 */
export const isFeatureLimitNearing = (
  usage: UsageLimitSummary | undefined,
  featureName: string
): boolean => {
  const percentage = getFeatureUsagePercentage(usage, featureName)
  return percentage >= 80 && percentage < 100
}

// ============================================================================
// Formatting Helpers
// ============================================================================

/**
 * Format subscription status for display
 */
export const formatSubscriptionStatus = (
  status: SubscriptionStatus
): string => {
  const statusMap: Record<SubscriptionStatus, string> = {
    [SubscriptionStatus.ACTIVE]: 'Active',
    [SubscriptionStatus.TRIALING]: 'Trial',
    [SubscriptionStatus.CANCELED]: 'Canceled',
    [SubscriptionStatus.PAST_DUE]: 'Past Due',
    [SubscriptionStatus.PAUSED]: 'Paused',
    [SubscriptionStatus.EXPIRED]: 'Expired',
  }

  return statusMap[status] || status
}

/**
 * Get status color for UI
 */
export const getSubscriptionStatusColor = (
  status: SubscriptionStatus
): string => {
  const colorMap: Record<SubscriptionStatus, string> = {
    [SubscriptionStatus.ACTIVE]: 'green',
    [SubscriptionStatus.TRIALING]: 'blue',
    [SubscriptionStatus.CANCELED]: 'red',
    [SubscriptionStatus.PAST_DUE]: 'orange',
    [SubscriptionStatus.PAUSED]: 'yellow',
    [SubscriptionStatus.EXPIRED]: 'gray',
  }

  return colorMap[status] || 'gray'
}

/**
 * Format next billing date
 */
export const formatNextBillingDate = (
  date: Date | string
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format subscription amount
 */
export const formatSubscriptionAmount = (
  amount: number,
  currency: string = 'USD'
): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount / 100) // Stripe amounts are in cents
}
