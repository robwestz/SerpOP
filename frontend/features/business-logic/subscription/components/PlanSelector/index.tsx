/**
 * PlanSelector Component
 * Beautiful pricing UI with plan comparison and selection
 */

'use client'

import React, { useState, useMemo } from 'react'
import { Check, X, Zap, TrendingUp, Building2, Crown, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { CardSkeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import {
  useSubscriptionPlans,
  calculateAnnualSavings,
  sortPlansByOrder,
} from '../../hooks/use-subscription-plans'
import { useCurrentSubscription } from '../../hooks/use-current-subscription'
import {
  SubscriptionPlan,
  SubscriptionTier,
  BillingCycle,
  PlanFeatureDetails,
} from '../../types'

// ============================================================================
// Types
// ============================================================================

interface PlanSelectorProps {
  onPlanSelect?: (plan: SubscriptionPlan, cycle: BillingCycle) => void
  showComparison?: boolean
  highlightedTier?: SubscriptionTier
  defaultCycle?: BillingCycle
  className?: string
}

// ============================================================================
// Tier Configuration
// ============================================================================

const TIER_CONFIG = {
  [SubscriptionTier.FREE]: {
    icon: Sparkles,
    color: 'text-gray-500',
    gradient: 'from-gray-500 to-gray-600',
  },
  [SubscriptionTier.PRO]: {
    icon: Zap,
    color: 'text-blue-500',
    gradient: 'from-blue-500 to-blue-600',
  },
  [SubscriptionTier.BUSINESS]: {
    icon: TrendingUp,
    color: 'text-purple-500',
    gradient: 'from-purple-500 to-purple-600',
  },
  [SubscriptionTier.ENTERPRISE]: {
    icon: Building2,
    color: 'text-orange-500',
    gradient: 'from-orange-500 to-orange-600',
  },
  [SubscriptionTier.WHITE_LABEL]: {
    icon: Crown,
    color: 'text-yellow-500',
    gradient: 'from-yellow-500 to-yellow-600',
  },
}

// ============================================================================
// Plan Card Component
// ============================================================================

interface PlanCardProps {
  plan: SubscriptionPlan
  billingCycle: BillingCycle
  isCurrentPlan: boolean
  isPopular?: boolean
  onSelect: () => void
  className?: string
}

const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  billingCycle,
  isCurrentPlan,
  isPopular,
  onSelect,
  className,
}) => {
  const tierConfig = TIER_CONFIG[plan.tier]
  const IconComponent = tierConfig.icon
  const price =
    billingCycle === BillingCycle.MONTHLY
      ? plan.pricing.monthly
      : plan.pricing.annual / 12

  const annualSavings = calculateAnnualSavings(plan)
  const isAnnual = billingCycle === BillingCycle.ANNUAL

  // Get highlighted features (max 5)
  const highlightedFeatures = plan.features
    .filter((f) => f.included && f.highlight)
    .slice(0, 5)

  const regularFeatures = plan.features
    .filter((f) => f.included && !f.highlight)
    .slice(0, 8)

  return (
    <Card
      className={cn(
        'relative flex flex-col transition-all duration-300 hover:shadow-xl',
        isCurrentPlan && 'ring-2 ring-primary',
        isPopular && 'border-primary shadow-lg scale-105',
        className
      )}
    >
      {/* Popular Badge */}
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <Badge className="bg-gradient-to-r from-primary to-primary/80 text-white px-4 py-1">
            Most Popular
          </Badge>
        </div>
      )}

      {/* Current Plan Badge */}
      {isCurrentPlan && (
        <div className="absolute -top-4 right-4">
          <Badge variant="secondary">Current Plan</Badge>
        </div>
      )}

      <CardHeader className="text-center pb-8">
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div
            className={cn(
              'p-3 rounded-full bg-gradient-to-br',
              tierConfig.gradient
            )}
          >
            <IconComponent className="w-8 h-8 text-white" />
          </div>
        </div>

        {/* Plan Name */}
        <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>

        {/* Tagline */}
        {plan.tagline && (
          <CardDescription className="text-sm mt-2">
            {plan.tagline}
          </CardDescription>
        )}

        {/* Pricing */}
        <div className="mt-6">
          <div className="flex items-baseline justify-center gap-2">
            <span className="text-4xl font-bold">
              ${(price / 100).toFixed(0)}
            </span>
            <span className="text-muted-foreground">/month</span>
          </div>

          {/* Annual Savings */}
          {isAnnual && annualSavings > 0 && (
            <div className="mt-2">
              <Badge variant="secondary" className="text-xs">
                Save ${(annualSavings / 100).toFixed(0)}/year
              </Badge>
            </div>
          )}

          {/* Billing Frequency */}
          <p className="text-xs text-muted-foreground mt-2">
            {isAnnual
              ? `$${(plan.pricing.annual / 100).toFixed(0)} billed annually`
              : 'Billed monthly'}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-6">
        {/* Highlighted Features */}
        {highlightedFeatures.length > 0 && (
          <div className="space-y-3">
            {highlightedFeatures.map((feature) => (
              <div
                key={feature.feature.id}
                className="flex items-start gap-3 p-2 rounded-lg bg-primary/5"
              >
                <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-sm">
                    {feature.feature.name}
                  </p>
                  {feature.feature.description && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {feature.feature.description}
                    </p>
                  )}
                  {feature.unlimited && (
                    <Badge variant="secondary" className="mt-1 text-xs">
                      Unlimited
                    </Badge>
                  )}
                  {!feature.unlimited && feature.limit && (
                    <Badge variant="outline" className="mt-1 text-xs">
                      Up to {feature.limit.toLocaleString()}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Regular Features */}
        {regularFeatures.length > 0 && (
          <div className="space-y-2 pt-4 border-t">
            {regularFeatures.map((feature) => (
              <div key={feature.feature.id} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-sm">{feature.feature.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* View All Features Link */}
        <div className="pt-2">
          <Button variant="link" className="h-auto p-0 text-xs">
            View all features →
          </Button>
        </div>
      </CardContent>

      <CardFooter className="pt-6">
        <Button
          onClick={onSelect}
          disabled={isCurrentPlan}
          className="w-full"
          size="lg"
          variant={isPopular ? 'default' : 'outline'}
        >
          {isCurrentPlan ? 'Current Plan' : plan.ctaText || 'Get Started'}
        </Button>
      </CardFooter>
    </Card>
  )
}

// ============================================================================
// Feature Comparison Table
// ============================================================================

interface FeatureComparisonTableProps {
  plans: SubscriptionPlan[]
  currentPlanTier?: SubscriptionTier
}

const FeatureComparisonTable: React.FC<FeatureComparisonTableProps> = ({
  plans,
  currentPlanTier,
}) => {
  // Group features by category
  const featuresByCategory = useMemo(() => {
    const categories = new Map<string, PlanFeatureDetails[]>()

    plans.forEach((plan) => {
      plan.features.forEach((feature) => {
        const categoryName = feature.feature.category
        if (!categories.has(categoryName)) {
          categories.set(categoryName, [])
        }
        const existingFeature = categories
          .get(categoryName)!
          .find((f) => f.feature.id === feature.feature.id)

        if (!existingFeature) {
          categories.get(categoryName)!.push(feature)
        }
      })
    })

    return Array.from(categories.entries())
  }, [plans])

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="text-left p-4 font-semibold">Feature</th>
            {plans.map((plan) => (
              <th key={plan.id} className="text-center p-4 min-w-[140px]">
                <div className="flex flex-col items-center gap-2">
                  <span className="font-semibold">{plan.name}</span>
                  {currentPlanTier === plan.tier && (
                    <Badge variant="secondary" className="text-xs">
                      Current
                    </Badge>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {featuresByCategory.map(([category, features]) => (
            <React.Fragment key={category}>
              <tr className="bg-muted/50">
                <td
                  colSpan={plans.length + 1}
                  className="p-4 font-semibold text-sm"
                >
                  {category}
                </td>
              </tr>
              {features.map((feature) => (
                <tr key={feature.feature.id} className="border-b">
                  <td className="p-4">
                    <div>
                      <p className="font-medium text-sm">
                        {feature.feature.name}
                      </p>
                      {feature.feature.description && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {feature.feature.description}
                        </p>
                      )}
                    </div>
                  </td>
                  {plans.map((plan) => {
                    const planFeature = plan.features.find(
                      (f) => f.feature.id === feature.feature.id
                    )
                    return (
                      <td key={plan.id} className="text-center p-4">
                        {planFeature?.included ? (
                          planFeature.unlimited ? (
                            <Badge variant="secondary">Unlimited</Badge>
                          ) : planFeature.limit ? (
                            <span className="text-sm">
                              {planFeature.limit.toLocaleString()}
                            </span>
                          ) : (
                            <Check className="w-5 h-5 text-primary mx-auto" />
                          )
                        ) : (
                          <X className="w-5 h-5 text-muted-foreground mx-auto" />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ============================================================================
// Main PlanSelector Component
// ============================================================================

export const PlanSelector: React.FC<PlanSelectorProps> = ({
  onPlanSelect,
  showComparison = false,
  highlightedTier,
  defaultCycle = BillingCycle.MONTHLY,
  className,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(defaultCycle)
  const [selectedView, setSelectedView] = useState<'cards' | 'comparison'>(
    showComparison ? 'comparison' : 'cards'
  )

  // Fetch plans and current subscription
  const { data: plansData, isLoading: plansLoading } = useSubscriptionPlans()
  const { data: currentData } = useCurrentSubscription()

  const plans = useMemo(() => {
    if (!plansData?.plans) return []
    return sortPlansByOrder(plansData.plans)
  }, [plansData])

  const currentPlanTier = currentData?.subscription?.plan.tier

  const handlePlanSelect = (plan: SubscriptionPlan) => {
    if (onPlanSelect) {
      onPlanSelect(plan, billingCycle)
    }
  }

  // Loading state
  if (plansLoading) {
    return (
      <div className={cn('space-y-8', className)}>
        <div className="flex justify-center">
          <div className="h-10 w-64 animate-pulse bg-gray-200 rounded" aria-label="Loading" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton count={3} />
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-8', className)}>
      {/* Header */}
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold tracking-tight">
          Choose Your Perfect Plan
        </h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Scale your SEO intelligence with flexible pricing designed for
          businesses of all sizes
        </p>
      </div>

      {/* Billing Cycle Toggle */}
      <div className="flex items-center justify-center gap-4" role="group" aria-labelledby="billing-cycle-label">
        <span id="billing-cycle-label" className="sr-only">Select billing cycle</span>
        <Label
          htmlFor="billing-cycle"
          className={cn(
            'text-base cursor-pointer',
            billingCycle === BillingCycle.MONTHLY && 'font-semibold'
          )}
        >
          Monthly
        </Label>
        <Switch
          id="billing-cycle"
          checked={billingCycle === BillingCycle.ANNUAL}
          onCheckedChange={(checked) =>
            setBillingCycle(
              checked ? BillingCycle.ANNUAL : BillingCycle.MONTHLY
            )
          }
          aria-label="Toggle between monthly and annual billing"
        />
        <Label
          htmlFor="billing-cycle"
          className={cn(
            'text-base cursor-pointer',
            billingCycle === BillingCycle.ANNUAL && 'font-semibold'
          )}
        >
          Annual
          <Badge variant="secondary" className="ml-2" aria-label="Savings information">
            Save up to 20%
          </Badge>
        </Label>
      </div>

      {/* View Toggle */}
      {showComparison && (
        <Tabs
          value={selectedView}
          onValueChange={(v) => setSelectedView(v as 'cards' | 'comparison')}
          className="w-full"
        >
          <div className="flex justify-center">
            <TabsList>
              <TabsTrigger value="cards">Plan Cards</TabsTrigger>
              <TabsTrigger value="comparison">Compare Features</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="cards" className="mt-8">
            {/* Plan Cards Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  billingCycle={billingCycle}
                  isCurrentPlan={currentPlanTier === plan.tier}
                  isPopular={
                    plan.popular ||
                    (highlightedTier
                      ? plan.tier === highlightedTier
                      : false)
                  }
                  onSelect={() => handlePlanSelect(plan)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="comparison" className="mt-8">
            <Card>
              <CardContent className="p-0">
                <FeatureComparisonTable
                  plans={plans}
                  currentPlanTier={currentPlanTier}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {!showComparison && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              billingCycle={billingCycle}
              isCurrentPlan={currentPlanTier === plan.tier}
              isPopular={
                plan.popular ||
                (highlightedTier ? plan.tier === highlightedTier : false)
              }
              onSelect={() => handlePlanSelect(plan)}
            />
          ))}
        </div>
      )}

      {/* Trust Indicators */}
      <div className="text-center space-y-4 pt-8 border-t">
        <div className="flex flex-wrap justify-center gap-8 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            <span>14-day free trial</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            <span>Cancel anytime</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            <span>No credit card required</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlanSelector
