/**
 * useSubscriptionPlans Hook
 * React Query hook for fetching subscription plans
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { subscriptionService } from '../services/subscription-api.service'
import {
  GetPlansResponse,
  SubscriptionPlan,
  SubscriptionTier,
  PlanComparison,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const subscriptionPlanKeys = {
  all: ['subscription-plans'] as const,
  lists: () => [...subscriptionPlanKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) =>
    [...subscriptionPlanKeys.lists(), filters] as const,
  details: () => [...subscriptionPlanKeys.all, 'detail'] as const,
  detail: (id: string) => [...subscriptionPlanKeys.details(), id] as const,
  tier: (tier: SubscriptionTier) =>
    [...subscriptionPlanKeys.all, 'tier', tier] as const,
  comparison: () => [...subscriptionPlanKeys.all, 'comparison'] as const,
}

// ============================================================================
// Get All Subscription Plans
// ============================================================================

export interface UseSubscriptionPlansOptions {
  includeFeatures?: boolean
  includeLimits?: boolean
  tier?: SubscriptionTier
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch all subscription plans
 */
export const useSubscriptionPlans = (
  options: UseSubscriptionPlansOptions = {}
): UseQueryResult<GetPlansResponse, Error> => {
  const {
    includeFeatures = true,
    includeLimits = true,
    tier,
    enabled = true,
    refetchInterval,
  } = options

  return useQuery({
    queryKey: subscriptionPlanKeys.list({
      includeFeatures,
      includeLimits,
      tier,
    }),
    queryFn: () =>
      subscriptionService.getSubscriptionPlans({
        includeFeatures,
        includeLimits,
        tier,
      }),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Single Subscription Plan
// ============================================================================

export interface UseSubscriptionPlanOptions {
  enabled?: boolean
}

/**
 * Hook to fetch a single subscription plan by ID
 */
export const useSubscriptionPlan = (
  planId: string,
  options: UseSubscriptionPlanOptions = {}
): UseQueryResult<SubscriptionPlan, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: subscriptionPlanKeys.detail(planId),
    queryFn: () => subscriptionService.getSubscriptionPlan(planId),
    enabled: enabled && !!planId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Plans by Tier
// ============================================================================

/**
 * Hook to fetch subscription plans by tier
 */
export const useSubscriptionPlansByTier = (
  tier: SubscriptionTier,
  options: UseSubscriptionPlanOptions = {}
): UseQueryResult<SubscriptionPlan[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: subscriptionPlanKeys.tier(tier),
    queryFn: () => subscriptionService.getSubscriptionPlansByTier(tier),
    enabled: enabled && !!tier,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Compare Plans
// ============================================================================

export interface UseComparePlansOptions {
  planIds?: string[]
  enabled?: boolean
}

/**
 * Hook to compare subscription plans
 */
export const useComparePlans = (
  options: UseComparePlansOptions = {}
): UseQueryResult<PlanComparison, Error> => {
  const { planIds, enabled = true } = options

  return useQuery({
    queryKey: [...subscriptionPlanKeys.comparison(), planIds],
    queryFn: () => subscriptionService.comparePlans(planIds),
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get plan by tier from plans list
 */
export const getPlanByTier = (
  plans: SubscriptionPlan[],
  tier: SubscriptionTier
): SubscriptionPlan | undefined => {
  return plans.find((plan) => plan.tier === tier)
}

/**
 * Sort plans by order
 */
export const sortPlansByOrder = (
  plans: SubscriptionPlan[]
): SubscriptionPlan[] => {
  return [...plans].sort((a, b) => a.order - b.order)
}

/**
 * Filter plans by feature
 */
export const filterPlansByFeature = (
  plans: SubscriptionPlan[],
  featureName: string
): SubscriptionPlan[] => {
  return plans.filter((plan) =>
    plan.features.some(
      (feature) =>
        feature.feature.name === featureName && feature.included
    )
  )
}

/**
 * Get price difference between two plans
 */
export const getPriceDifference = (
  currentPlan: SubscriptionPlan,
  newPlan: SubscriptionPlan,
  isAnnual: boolean = false
): number => {
  const currentPrice = isAnnual
    ? currentPlan.pricing.annual
    : currentPlan.pricing.monthly
  const newPrice = isAnnual
    ? newPlan.pricing.annual
    : newPlan.pricing.monthly

  return newPrice - currentPrice
}

/**
 * Calculate annual savings
 */
export const calculateAnnualSavings = (
  plan: SubscriptionPlan
): number => {
  const monthlyTotal = plan.pricing.monthly * 12
  const annualTotal = plan.pricing.annual
  return monthlyTotal - annualTotal
}

/**
 * Get savings percentage
 */
export const getSavingsPercentage = (
  plan: SubscriptionPlan
): number => {
  return plan.pricing.annualDiscount
}
