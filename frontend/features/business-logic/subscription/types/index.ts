/**
 * Subscription Types & Interfaces
 * Comprehensive type definitions for subscription management
 */

// ============================================================================
// Subscription Tier Enums
// ============================================================================

export enum SubscriptionTier {
  FREE = 'FREE',
  PRO = 'PRO',
  BUSINESS = 'BUSINESS',
  ENTERPRISE = 'ENTERPRISE',
  WHITE_LABEL = 'WHITE_LABEL',
}

export enum BillingCycle {
  MONTHLY = 'MONTHLY',
  ANNUAL = 'ANNUAL',
}

export enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  PAST_DUE = 'PAST_DUE',
  CANCELED = 'CANCELED',
  TRIALING = 'TRIALING',
  PAUSED = 'PAUSED',
  EXPIRED = 'EXPIRED',
}

export enum FeatureCategory {
  KEYWORDS = 'KEYWORDS',
  RANKINGS = 'RANKINGS',
  AUDIT = 'AUDIT',
  BACKLINKS = 'BACKLINKS',
  COMPETITORS = 'COMPETITORS',
  INTEGRATIONS = 'INTEGRATIONS',
  REPORTING = 'REPORTING',
  TEAM = 'TEAM',
  API = 'API',
  WHITE_LABEL = 'WHITE_LABEL',
}

// ============================================================================
// Feature Types
// ============================================================================

export interface Feature {
  id: string
  name: string
  description: string
  category: FeatureCategory
  enabled: boolean
  limit?: number
  unlimited?: boolean
  icon?: string
  tooltip?: string
}

export interface FeatureLimit {
  featureId: string
  featureName: string
  category: FeatureCategory
  limit: number
  unlimited: boolean
  unit?: string
  description?: string
}

// ============================================================================
// Usage Limit Types
// ============================================================================

export interface UsageLimit {
  id: string
  name: string
  current: number
  limit: number
  unlimited: boolean
  unit: string
  percentage: number
  category: FeatureCategory
  resetDate?: Date
  warningThreshold: number
  criticalThreshold: number
}

export interface UsageLimitSummary {
  totalLimits: number
  exceededLimits: number
  nearingLimits: number
  limits: UsageLimit[]
}

export interface UsageHistory {
  date: Date
  featureName: string
  usage: number
  limit: number
  percentage: number
}

// ============================================================================
// Subscription Plan Types
// ============================================================================

export interface PlanFeatureDetails {
  feature: Feature
  included: boolean
  limit?: number
  unlimited?: boolean
  highlight?: boolean
}

export interface PlanPricing {
  monthly: number
  annual: number
  annualDiscount: number
  currency: string
  stripePriceIdMonthly: string
  stripePriceIdAnnual: string
}

export interface SubscriptionPlan {
  id: string
  tier: SubscriptionTier
  name: string
  description: string
  tagline?: string
  pricing: PlanPricing
  features: PlanFeatureDetails[]
  usageLimits: FeatureLimit[]
  popular?: boolean
  recommended?: boolean
  badge?: string
  ctaText: string
  color?: string
  icon?: string
  order: number
  metadata?: Record<string, any>
}

// ============================================================================
// Current Subscription Types
// ============================================================================

export interface CurrentSubscription {
  id: string
  userId: string
  tenantId?: string
  plan: SubscriptionPlan
  status: SubscriptionStatus
  billingCycle: BillingCycle
  currentPeriodStart: Date
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
  trialEnd?: Date
  stripeSubscriptionId: string
  stripeCustomerId: string
  amount: number
  currency: string
  nextBillingDate?: Date
  canceledAt?: Date
  pausedAt?: Date
  metadata?: Record<string, any>
  createdAt: Date
  updatedAt: Date
}

// ============================================================================
// Subscription Change Types
// ============================================================================

export enum ChangeType {
  UPGRADE = 'UPGRADE',
  DOWNGRADE = 'DOWNGRADE',
  CHANGE_CYCLE = 'CHANGE_CYCLE',
  CANCEL = 'CANCEL',
  RESUME = 'RESUME',
  PAUSE = 'PAUSE',
}

export interface ProratedAmount {
  amount: number
  currency: string
  credit: number
  newCharge: number
  nextBillingDate: Date
  description: string
}

export interface SubscriptionChange {
  changeType: ChangeType
  currentPlan: SubscriptionPlan
  newPlan: SubscriptionPlan
  currentCycle: BillingCycle
  newCycle: BillingCycle
  proratedAmount?: ProratedAmount
  effectiveDate: Date
  reason?: string
}

export interface UpgradeDowngradeRequest {
  newPlanId: string
  newCycle: BillingCycle
  immediate: boolean
  reason?: string
}

export interface SubscriptionChangePreview {
  change: SubscriptionChange
  estimatedCost: ProratedAmount
  featureChanges: {
    added: Feature[]
    removed: Feature[]
    updated: Feature[]
  }
  limitChanges: {
    increased: FeatureLimit[]
    decreased: FeatureLimit[]
  }
  warnings?: string[]
  confirmRequired: boolean
}

// ============================================================================
// Subscription Management Types
// ============================================================================

export interface CancelSubscriptionRequest {
  reason?: string
  feedback?: string
  cancelImmediately: boolean
  downgradeToFree?: boolean
}

export interface CancelSubscriptionResponse {
  subscriptionId: string
  canceledAt: Date
  activeUntil: Date
  refund?: {
    amount: number
    currency: string
    refundId: string
  }
}

export interface ResumeSubscriptionRequest {
  planId?: string
  billingCycle?: BillingCycle
}

export interface PauseSubscriptionRequest {
  reason?: string
  resumeDate?: Date
  pauseDuration?: number
}

// ============================================================================
// Subscription Analytics Types
// ============================================================================

export interface SubscriptionMetrics {
  totalSpent: number
  averageMonthlySpend: number
  subscriptionDuration: number
  upgradeCount: number
  downgradeCount: number
  currency: string
}

export interface FeatureUsageMetrics {
  featureId: string
  featureName: string
  category: FeatureCategory
  usageCount: number
  limit: number
  percentage: number
  trend: 'increasing' | 'decreasing' | 'stable'
  projectedExceeded?: Date
}

export interface SubscriptionAlert {
  id: string
  type: 'warning' | 'error' | 'info'
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: FeatureCategory
  title: string
  message: string
  actionRequired: boolean
  actionLabel?: string
  actionUrl?: string
  createdAt: Date
  dismissible: boolean
}

// ============================================================================
// Plan Comparison Types
// ============================================================================

export interface PlanComparison {
  features: {
    name: string
    category: FeatureCategory
    plans: Record<SubscriptionTier, boolean | number | string>
  }[]
  pricing: Record<SubscriptionTier, PlanPricing>
}

export interface PlanRecommendation {
  recommendedPlan: SubscriptionPlan
  reason: string
  savingsPotential?: number
  usageScore: number
  features: {
    name: string
    currentUsage: number
    planLimit: number
  }[]
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GetPlansRequest {
  includeFeatures?: boolean
  includeLimits?: boolean
  tier?: SubscriptionTier
}

export interface GetPlansResponse {
  plans: SubscriptionPlan[]
  currentPlan?: CurrentSubscription
  recommendations?: PlanRecommendation[]
}

export interface GetCurrentSubscriptionResponse {
  subscription: CurrentSubscription
  usage: UsageLimitSummary
  alerts: SubscriptionAlert[]
  metrics: SubscriptionMetrics
}

export interface CreateSubscriptionRequest {
  planId: string
  billingCycle: BillingCycle
  paymentMethodId?: string
  trialDays?: number
  couponCode?: string
  metadata?: Record<string, any>
}

export interface CreateSubscriptionResponse {
  subscription: CurrentSubscription
  requiresAction: boolean
  clientSecret?: string
  stripePublishableKey?: string
}

export interface UpdateSubscriptionRequest {
  planId?: string
  billingCycle?: BillingCycle
  paymentMethodId?: string
  metadata?: Record<string, any>
}

export interface UpdateSubscriptionResponse {
  subscription: CurrentSubscription
  change: SubscriptionChange
  requiresAction: boolean
  clientSecret?: string
}

export interface GetUsageLimitsRequest {
  category?: FeatureCategory
  includeHistory?: boolean
}

export interface GetUsageLimitsResponse {
  summary: UsageLimitSummary
  limits: UsageLimit[]
  history?: UsageHistory[]
  projections?: {
    featureId: string
    projectedExceeded: Date
    recommendedPlan: SubscriptionPlan
  }[]
}

// ============================================================================
// Subscription UI State Types
// ============================================================================

export interface SubscriptionUIState {
  selectedPlan?: SubscriptionPlan
  selectedCycle: BillingCycle
  showComparison: boolean
  showUpgradeWizard: boolean
  upgradeStep: number
  isLoading: boolean
  error?: string
}

export interface UpgradeWizardStep {
  id: string
  title: string
  description: string
  completed: boolean
  active: boolean
}

// ============================================================================
// Webhook Event Types
// ============================================================================

export enum SubscriptionEventType {
  SUBSCRIPTION_CREATED = 'subscription.created',
  SUBSCRIPTION_UPDATED = 'subscription.updated',
  SUBSCRIPTION_DELETED = 'subscription.deleted',
  SUBSCRIPTION_TRIAL_ENDING = 'subscription.trial_ending',
  SUBSCRIPTION_RENEWED = 'subscription.renewed',
  PAYMENT_SUCCEEDED = 'payment.succeeded',
  PAYMENT_FAILED = 'payment.failed',
  INVOICE_UPCOMING = 'invoice.upcoming',
}

export interface SubscriptionEvent {
  id: string
  type: SubscriptionEventType
  subscriptionId: string
  timestamp: Date
  data: Record<string, any>
  processed: boolean
}

// ============================================================================
// Utility Types
// ============================================================================

export type SubscriptionTierColor = {
  [key in SubscriptionTier]: string
}

export type SubscriptionTierIcon = {
  [key in SubscriptionTier]: string
}

export interface SubscriptionConfig {
  tiers: SubscriptionTier[]
  defaultTier: SubscriptionTier
  trialDays: number
  allowDowngrade: boolean
  allowCancellation: boolean
  allowPause: boolean
  stripePublishableKey: string
  currency: string
}

// ============================================================================
// Export all types
// ============================================================================

export type {
  Feature,
  FeatureLimit,
  UsageLimit,
  UsageLimitSummary,
  UsageHistory,
  PlanFeatureDetails,
  PlanPricing,
  SubscriptionPlan,
  CurrentSubscription,
  ProratedAmount,
  SubscriptionChange,
  UpgradeDowngradeRequest,
  SubscriptionChangePreview,
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  ResumeSubscriptionRequest,
  PauseSubscriptionRequest,
  SubscriptionMetrics,
  FeatureUsageMetrics,
  SubscriptionAlert,
  PlanComparison,
  PlanRecommendation,
}
