/**
 * Subscription API Service
 * Handles all subscription-related API calls
 */

import { apiClient } from '@/lib/api/client'
import {
  SubscriptionPlan,
  CurrentSubscription,
  GetPlansRequest,
  GetPlansResponse,
  GetCurrentSubscriptionResponse,
  CreateSubscriptionRequest,
  CreateSubscriptionResponse,
  UpdateSubscriptionRequest,
  UpdateSubscriptionResponse,
  UpgradeDowngradeRequest,
  SubscriptionChangePreview,
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  ResumeSubscriptionRequest,
  PauseSubscriptionRequest,
  GetUsageLimitsRequest,
  GetUsageLimitsResponse,
  UsageLimitSummary,
  SubscriptionMetrics,
  PlanComparison,
  PlanRecommendation,
  SubscriptionTier,
  BillingCycle,
} from '../types'

// ============================================================================
// API Endpoints
// ============================================================================

const ENDPOINTS = {
  PLANS: '/subscriptions/plans',
  CURRENT: '/subscriptions/current',
  CREATE: '/subscriptions',
  UPDATE: '/subscriptions',
  CANCEL: '/subscriptions/cancel',
  RESUME: '/subscriptions/resume',
  PAUSE: '/subscriptions/pause',
  PREVIEW: '/subscriptions/preview-change',
  USAGE_LIMITS: '/subscriptions/usage-limits',
  METRICS: '/subscriptions/metrics',
  COMPARE: '/subscriptions/compare',
  RECOMMENDATIONS: '/subscriptions/recommendations',
} as const

// ============================================================================
// Subscription Plans API
// ============================================================================

/**
 * Get all available subscription plans
 */
export const getSubscriptionPlans = async (
  params?: GetPlansRequest
): Promise<GetPlansResponse> => {
  try {
    const response = await apiClient.get<GetPlansResponse>(ENDPOINTS.PLANS, {
      params,
    })
    return response
  } catch (error) {
    console.error('Error fetching subscription plans:', error)
    throw error
  }
}

/**
 * Get a specific subscription plan by ID
 */
export const getSubscriptionPlan = async (
  planId: string
): Promise<SubscriptionPlan> => {
  try {
    const response = await apiClient.get<SubscriptionPlan>(
      `${ENDPOINTS.PLANS}/${planId}`
    )
    return response
  } catch (error) {
    console.error('Error fetching subscription plan:', error)
    throw error
  }
}

/**
 * Get subscription plans by tier
 */
export const getSubscriptionPlansByTier = async (
  tier: SubscriptionTier
): Promise<SubscriptionPlan[]> => {
  try {
    const response = await apiClient.get<SubscriptionPlan[]>(
      `${ENDPOINTS.PLANS}/tier/${tier}`
    )
    return response
  } catch (error) {
    console.error('Error fetching plans by tier:', error)
    throw error
  }
}

// ============================================================================
// Current Subscription API
// ============================================================================

/**
 * Get current user's subscription
 */
export const getCurrentSubscription = async (): Promise<GetCurrentSubscriptionResponse> => {
  try {
    const response = await apiClient.get<GetCurrentSubscriptionResponse>(
      ENDPOINTS.CURRENT
    )
    return response
  } catch (error) {
    console.error('Error fetching current subscription:', error)
    throw error
  }
}

/**
 * Check if user has an active subscription
 */
export const hasActiveSubscription = async (): Promise<boolean> => {
  try {
    const response = await apiClient.get<{ active: boolean }>(
      `${ENDPOINTS.CURRENT}/status`
    )
    return response.active
  } catch (error) {
    console.error('Error checking subscription status:', error)
    return false
  }
}

// ============================================================================
// Create Subscription API
// ============================================================================

/**
 * Create a new subscription
 */
export const createSubscription = async (
  request: CreateSubscriptionRequest
): Promise<CreateSubscriptionResponse> => {
  try {
    const response = await apiClient.post<CreateSubscriptionResponse>(
      ENDPOINTS.CREATE,
      request
    )
    return response
  } catch (error) {
    console.error('Error creating subscription:', error)
    throw error
  }
}

/**
 * Start a trial subscription
 */
export const startTrial = async (
  planId: string,
  trialDays: number = 14
): Promise<CreateSubscriptionResponse> => {
  try {
    const response = await apiClient.post<CreateSubscriptionResponse>(
      `${ENDPOINTS.CREATE}/trial`,
      { planId, trialDays }
    )
    return response
  } catch (error) {
    console.error('Error starting trial:', error)
    throw error
  }
}

// ============================================================================
// Update Subscription API
// ============================================================================

/**
 * Update existing subscription
 */
export const updateSubscription = async (
  subscriptionId: string,
  request: UpdateSubscriptionRequest
): Promise<UpdateSubscriptionResponse> => {
  try {
    const response = await apiClient.put<UpdateSubscriptionResponse>(
      `${ENDPOINTS.UPDATE}/${subscriptionId}`,
      request
    )
    return response
  } catch (error) {
    console.error('Error updating subscription:', error)
    throw error
  }
}

/**
 * Upgrade subscription
 */
export const upgradeSubscription = async (
  request: UpgradeDowngradeRequest
): Promise<UpdateSubscriptionResponse> => {
  try {
    const response = await apiClient.post<UpdateSubscriptionResponse>(
      `${ENDPOINTS.UPDATE}/upgrade`,
      request
    )
    return response
  } catch (error) {
    console.error('Error upgrading subscription:', error)
    throw error
  }
}

/**
 * Downgrade subscription
 */
export const downgradeSubscription = async (
  request: UpgradeDowngradeRequest
): Promise<UpdateSubscriptionResponse> => {
  try {
    const response = await apiClient.post<UpdateSubscriptionResponse>(
      `${ENDPOINTS.UPDATE}/downgrade`,
      request
    )
    return response
  } catch (error) {
    console.error('Error downgrading subscription:', error)
    throw error
  }
}

/**
 * Change billing cycle
 */
export const changeBillingCycle = async (
  newCycle: BillingCycle
): Promise<UpdateSubscriptionResponse> => {
  try {
    const response = await apiClient.post<UpdateSubscriptionResponse>(
      `${ENDPOINTS.UPDATE}/billing-cycle`,
      { billingCycle: newCycle }
    )
    return response
  } catch (error) {
    console.error('Error changing billing cycle:', error)
    throw error
  }
}

// ============================================================================
// Preview Subscription Changes
// ============================================================================

/**
 * Preview subscription change before applying
 */
export const previewSubscriptionChange = async (
  request: UpgradeDowngradeRequest
): Promise<SubscriptionChangePreview> => {
  try {
    const response = await apiClient.post<SubscriptionChangePreview>(
      ENDPOINTS.PREVIEW,
      request
    )
    return response
  } catch (error) {
    console.error('Error previewing subscription change:', error)
    throw error
  }
}

/**
 * Calculate prorated amount for plan change
 */
export const calculateProration = async (
  newPlanId: string,
  newCycle: BillingCycle
): Promise<{
  amount: number
  credit: number
  newCharge: number
  nextBillingDate: Date
}> => {
  try {
    const response = await apiClient.post(
      `${ENDPOINTS.PREVIEW}/prorated-amount`,
      { newPlanId, newCycle }
    )
    return response
  } catch (error) {
    console.error('Error calculating prorated amount:', error)
    throw error
  }
}

// ============================================================================
// Cancel Subscription API
// ============================================================================

/**
 * Cancel subscription
 */
export const cancelSubscription = async (
  request: CancelSubscriptionRequest
): Promise<CancelSubscriptionResponse> => {
  try {
    const response = await apiClient.post<CancelSubscriptionResponse>(
      ENDPOINTS.CANCEL,
      request
    )
    return response
  } catch (error) {
    console.error('Error canceling subscription:', error)
    throw error
  }
}

/**
 * Cancel subscription at period end
 */
export const cancelAtPeriodEnd = async (
  reason?: string
): Promise<CancelSubscriptionResponse> => {
  try {
    const response = await apiClient.post<CancelSubscriptionResponse>(
      `${ENDPOINTS.CANCEL}/at-period-end`,
      { reason }
    )
    return response
  } catch (error) {
    console.error('Error canceling at period end:', error)
    throw error
  }
}

/**
 * Cancel subscription immediately
 */
export const cancelImmediately = async (
  reason?: string
): Promise<CancelSubscriptionResponse> => {
  try {
    const response = await apiClient.post<CancelSubscriptionResponse>(
      `${ENDPOINTS.CANCEL}/immediately`,
      { reason }
    )
    return response
  } catch (error) {
    console.error('Error canceling immediately:', error)
    throw error
  }
}

// ============================================================================
// Resume Subscription API
// ============================================================================

/**
 * Resume a canceled subscription
 */
export const resumeSubscription = async (
  request?: ResumeSubscriptionRequest
): Promise<CurrentSubscription> => {
  try {
    const response = await apiClient.post<CurrentSubscription>(
      ENDPOINTS.RESUME,
      request
    )
    return response
  } catch (error) {
    console.error('Error resuming subscription:', error)
    throw error
  }
}

/**
 * Reactivate expired subscription
 */
export const reactivateSubscription = async (
  planId: string,
  billingCycle: BillingCycle
): Promise<CreateSubscriptionResponse> => {
  try {
    const response = await apiClient.post<CreateSubscriptionResponse>(
      `${ENDPOINTS.RESUME}/reactivate`,
      { planId, billingCycle }
    )
    return response
  } catch (error) {
    console.error('Error reactivating subscription:', error)
    throw error
  }
}

// ============================================================================
// Pause Subscription API
// ============================================================================

/**
 * Pause subscription
 */
export const pauseSubscription = async (
  request: PauseSubscriptionRequest
): Promise<CurrentSubscription> => {
  try {
    const response = await apiClient.post<CurrentSubscription>(
      ENDPOINTS.PAUSE,
      request
    )
    return response
  } catch (error) {
    console.error('Error pausing subscription:', error)
    throw error
  }
}

/**
 * Unpause subscription
 */
export const unpauseSubscription = async (): Promise<CurrentSubscription> => {
  try {
    const response = await apiClient.post<CurrentSubscription>(
      `${ENDPOINTS.PAUSE}/unpause`
    )
    return response
  } catch (error) {
    console.error('Error unpausing subscription:', error)
    throw error
  }
}

// ============================================================================
// Usage Limits API
// ============================================================================

/**
 * Get usage limits for current subscription
 */
export const getUsageLimits = async (
  params?: GetUsageLimitsRequest
): Promise<GetUsageLimitsResponse> => {
  try {
    const response = await apiClient.get<GetUsageLimitsResponse>(
      ENDPOINTS.USAGE_LIMITS,
      { params }
    )
    return response
  } catch (error) {
    console.error('Error fetching usage limits:', error)
    throw error
  }
}

/**
 * Get usage limit summary
 */
export const getUsageLimitSummary = async (): Promise<UsageLimitSummary> => {
  try {
    const response = await apiClient.get<UsageLimitSummary>(
      `${ENDPOINTS.USAGE_LIMITS}/summary`
    )
    return response
  } catch (error) {
    console.error('Error fetching usage limit summary:', error)
    throw error
  }
}

/**
 * Check if usage limit exceeded
 */
export const checkLimitExceeded = async (
  featureId: string
): Promise<boolean> => {
  try {
    const response = await apiClient.get<{ exceeded: boolean }>(
      `${ENDPOINTS.USAGE_LIMITS}/check/${featureId}`
    )
    return response.exceeded
  } catch (error) {
    console.error('Error checking limit exceeded:', error)
    return false
  }
}

// ============================================================================
// Subscription Metrics API
// ============================================================================

/**
 * Get subscription metrics
 */
export const getSubscriptionMetrics = async (): Promise<SubscriptionMetrics> => {
  try {
    const response = await apiClient.get<SubscriptionMetrics>(
      ENDPOINTS.METRICS
    )
    return response
  } catch (error) {
    console.error('Error fetching subscription metrics:', error)
    throw error
  }
}

// ============================================================================
// Plan Comparison & Recommendations
// ============================================================================

/**
 * Compare subscription plans
 */
export const comparePlans = async (
  planIds?: string[]
): Promise<PlanComparison> => {
  try {
    const response = await apiClient.post<PlanComparison>(
      ENDPOINTS.COMPARE,
      { planIds }
    )
    return response
  } catch (error) {
    console.error('Error comparing plans:', error)
    throw error
  }
}

/**
 * Get plan recommendations based on usage
 */
export const getPlanRecommendations = async (): Promise<PlanRecommendation[]> => {
  try {
    const response = await apiClient.get<PlanRecommendation[]>(
      ENDPOINTS.RECOMMENDATIONS
    )
    return response
  } catch (error) {
    console.error('Error fetching plan recommendations:', error)
    throw error
  }
}

// ============================================================================
// Subscription Service Export
// ============================================================================

export const subscriptionService = {
  // Plans
  getSubscriptionPlans,
  getSubscriptionPlan,
  getSubscriptionPlansByTier,

  // Current subscription
  getCurrentSubscription,
  hasActiveSubscription,

  // Create
  createSubscription,
  startTrial,

  // Update
  updateSubscription,
  upgradeSubscription,
  downgradeSubscription,
  changeBillingCycle,

  // Preview
  previewSubscriptionChange,
  calculateProration,

  // Cancel
  cancelSubscription,
  cancelAtPeriodEnd,
  cancelImmediately,

  // Resume
  resumeSubscription,
  reactivateSubscription,

  // Pause
  pauseSubscription,
  unpauseSubscription,

  // Usage limits
  getUsageLimits,
  getUsageLimitSummary,
  checkLimitExceeded,

  // Metrics
  getSubscriptionMetrics,

  // Comparison
  comparePlans,
  getPlanRecommendations,
}

export default subscriptionService
