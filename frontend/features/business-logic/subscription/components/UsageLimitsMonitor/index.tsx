/**
 * UsageLimitsMonitor Component
 * Monitor subscription usage limits with visual indicators and upgrade prompts
 */

'use client'

import React, { useState } from 'react'
import {
  AlertCircle,
  TrendingUp,
  Info,
  Calendar,
  Zap,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import {
  useUsageLimits,
  useUsageLimitSummary,
  usePlanRecommendations,
  getUsageStatusColor,
  getUsageStatusLabel,
  formatUsageDisplay,
  formatPercentageDisplay,
  formatResetDate,
  isLimitExceeded,
  isLimitCritical,
  isLimitWarning,
  getRemainingUsage,
  sortLimitsByUsage,
  calculateUsageHealthScore,
  getUsageHealthLabel,
  getUsageHealthColor,
} from '../../hooks/use-usage-limits'
import { useCurrentSubscription } from '../../hooks/use-current-subscription'
import { FeatureCategory, UsageLimit } from '../../types'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

// ============================================================================
// Types
// ============================================================================

interface UsageLimitsMonitorProps {
  showAlerts?: boolean
  showRecommendations?: boolean
  showChart?: boolean
  compact?: boolean
  onUpgradeClick?: () => void
  className?: string
}

// ============================================================================
// Usage Limit Card Component
// ============================================================================

interface UsageLimitCardProps {
  limit: UsageLimit
  onUpgradeClick?: () => void
}

const UsageLimitCard: React.FC<UsageLimitCardProps> = ({
  limit,
  onUpgradeClick,
}) => {
  const statusColor = getUsageStatusColor(limit)
  const statusLabel = getUsageStatusLabel(limit)
  const remaining = getRemainingUsage(limit)
  const isExceeded = isLimitExceeded(limit)
  const isCritical = isLimitCritical(limit)
  const isWarning = isLimitWarning(limit)

  const getProgressColor = () => {
    if (isExceeded) return 'bg-red-500'
    if (isCritical) return 'bg-orange-500'
    if (isWarning) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  return (
    <Card className={cn(isExceeded && 'border-red-500')}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-sm font-medium">
              {limit.name}
            </CardTitle>
            <CardDescription className="text-xs">
              {limit.category}
            </CardDescription>
          </div>
          <Badge
            variant={isExceeded ? 'destructive' : 'secondary'}
            className="text-xs"
          >
            {statusLabel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Usage Display */}
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">
            {formatUsageDisplay(limit)}
          </span>
          <span className="font-semibold">
            {formatPercentageDisplay(limit.percentage)}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <Progress
            value={Math.min(limit.percentage, 100)}
            className="h-2"
            indicatorClassName={getProgressColor()}
          />
          {!limit.unlimited && (
            <p className="text-xs text-muted-foreground">
              {remaining > 0
                ? `${remaining.toLocaleString()} ${limit.unit} remaining`
                : 'Limit exceeded'}
            </p>
          )}
        </div>

        {/* Reset Date */}
        {limit.resetDate && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            <span>Resets {formatResetDate(limit)}</span>
          </div>
        )}

        {/* Upgrade Prompt */}
        {(isExceeded || isCritical) && onUpgradeClick && (
          <Button
            size="sm"
            variant={isExceeded ? 'default' : 'outline'}
            className="w-full mt-2"
            onClick={onUpgradeClick}
          >
            <TrendingUp className="w-3 h-3 mr-1" />
            Upgrade Plan
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Usage Health Score Component
// ============================================================================

interface UsageHealthScoreProps {
  limits: UsageLimit[]
}

const UsageHealthScore: React.FC<UsageHealthScoreProps> = ({ limits }) => {
  const score = calculateUsageHealthScore(limits)
  const label = getUsageHealthLabel(score)
  const color = getUsageHealthColor(score)

  const getScoreGradient = () => {
    if (color === 'green') return 'from-green-500 to-green-600'
    if (color === 'blue') return 'from-blue-500 to-blue-600'
    if (color === 'yellow') return 'from-yellow-500 to-yellow-600'
    if (color === 'orange') return 'from-orange-500 to-orange-600'
    return 'from-red-500 to-red-600'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">
          Usage Health Score
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div
            className={cn(
              'inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br',
              getScoreGradient()
            )}
          >
            <span className="text-3xl font-bold text-white">{score}</span>
          </div>
          <p className="mt-3 text-lg font-semibold">{label}</p>
        </div>

        <Progress value={score} className="h-2" />

        <p className="text-xs text-center text-muted-foreground">
          {score >= 80
            ? 'Your usage is well within limits'
            : score >= 60
            ? 'Consider monitoring your usage'
            : 'Consider upgrading your plan'}
        </p>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Usage History Chart Component
// ============================================================================

interface UsageHistoryChartProps {
  history: any[]
}

const UsageHistoryChart: React.FC<UsageHistoryChartProps> = ({ history }) => {
  if (!history || history.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">No usage history available</p>
        </CardContent>
      </Card>
    )
  }

  // Transform history data for chart
  const chartData = history.map((entry) => ({
    date: new Date(entry.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    usage: entry.usage,
    limit: entry.limit,
    percentage: entry.percentage,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Usage Trend</CardTitle>
        <CardDescription>Last 30 days</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip />
            <Legend />
            <Area
              type="monotone"
              dataKey="usage"
              stroke="#3b82f6"
              fillOpacity={1}
              fill="url(#colorUsage)"
              name="Usage"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Alerts Section Component
// ============================================================================

interface AlertsSectionProps {
  limits: UsageLimit[]
  onUpgradeClick?: () => void
}

const AlertsSection: React.FC<AlertsSectionProps> = ({
  limits,
  onUpgradeClick,
}) => {
  const exceededLimits = limits.filter((l) => isLimitExceeded(l))
  const criticalLimits = limits.filter(
    (l) => isLimitCritical(l) && !isLimitExceeded(l)
  )
  const warningLimits = limits.filter(
    (l) => isLimitWarning(l) && !isLimitCritical(l)
  )

  if (
    exceededLimits.length === 0 &&
    criticalLimits.length === 0 &&
    warningLimits.length === 0
  ) {
    return (
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>All Good!</AlertTitle>
        <AlertDescription>
          Your usage is well within all limits.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-3">
      {/* Exceeded Limits */}
      {exceededLimits.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Limits Exceeded</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 mb-3">
              {exceededLimits.map((limit) => (
                <li key={limit.id}>
                  {limit.name}: {formatUsageDisplay(limit)}
                </li>
              ))}
            </ul>
            {onUpgradeClick && (
              <Button size="sm" onClick={onUpgradeClick}>
                Upgrade Now
                <ArrowRight className="ml-2 w-3 h-3" />
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Critical Limits */}
      {criticalLimits.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Critical Usage</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {criticalLimits.map((limit) => (
                <li key={limit.id}>
                  {limit.name}: {formatPercentageDisplay(limit.percentage)} used
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Warning Limits */}
      {warningLimits.length > 0 && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>High Usage</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {warningLimits.map((limit) => (
                <li key={limit.id}>
                  {limit.name}: {formatPercentageDisplay(limit.percentage)} used
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}

// ============================================================================
// Plan Recommendations Section
// ============================================================================

interface RecommendationsSectionProps {
  onUpgradeClick?: () => void
}

const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({
  onUpgradeClick,
}) => {
  const { data: recommendations, isLoading } = usePlanRecommendations()

  if (isLoading) {
    return <Skeleton className="h-32" />
  }

  if (!recommendations || recommendations.length === 0) {
    return null
  }

  const topRecommendation = recommendations[0]

  return (
    <Card className="border-primary">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-sm font-medium">
              Recommended Plan
            </CardTitle>
            <CardDescription className="mt-1">
              Based on your usage patterns
            </CardDescription>
          </div>
          <Zap className="w-5 h-5 text-primary" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h4 className="text-lg font-bold">
            {topRecommendation.recommendedPlan.name}
          </h4>
          <p className="text-sm text-muted-foreground mt-1">
            {topRecommendation.reason}
          </p>
        </div>

        {topRecommendation.savingsPotential && (
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20">
            <p className="text-sm">
              <span className="font-semibold text-green-600">
                Potential Savings:
              </span>{' '}
              ${(topRecommendation.savingsPotential / 100).toFixed(0)}/month
            </p>
          </div>
        )}

        {onUpgradeClick && (
          <Button className="w-full" onClick={onUpgradeClick}>
            Upgrade to {topRecommendation.recommendedPlan.name}
            <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main UsageLimitsMonitor Component
// ============================================================================

export const UsageLimitsMonitor: React.FC<UsageLimitsMonitorProps> = ({
  showAlerts = true,
  showRecommendations = true,
  showChart = true,
  compact = false,
  onUpgradeClick,
  className,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<
    FeatureCategory | 'all'
  >('all')
  const [expandedCategories, setExpandedCategories] = useState<
    Set<FeatureCategory>
  >(new Set())

  const { data: currentData } = useCurrentSubscription()
  const { data: limitsData, isLoading: limitsLoading } = useUsageLimits({
    includeHistory: showChart,
  })
  const { data: summary } = useUsageLimitSummary()

  if (limitsLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        <Skeleton className="h-32" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      </div>
    )
  }

  const limits = limitsData?.summary.limits || []
  const sortedLimits = sortLimitsByUsage(limits)

  // Group limits by category
  const limitsByCategory = limits.reduce((acc, limit) => {
    if (!acc[limit.category]) {
      acc[limit.category] = []
    }
    acc[limit.category].push(limit)
    return acc
  }, {} as Record<FeatureCategory, UsageLimit[]>)

  const categories = Object.keys(limitsByCategory) as FeatureCategory[]

  const toggleCategory = (category: FeatureCategory) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(category)) {
      newExpanded.delete(category)
    } else {
      newExpanded.add(category)
    }
    setExpandedCategories(newExpanded)
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Limits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{summary?.totalLimits || 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Nearing Limits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-orange-500">
              {summary?.nearingLimits || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Exceeded
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-red-500">
              {summary?.exceededLimits || 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {showAlerts && (
        <AlertsSection limits={limits} onUpgradeClick={onUpgradeClick} />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Tabs */}
          <Tabs value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as any)}>
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="all">All</TabsTrigger>
              {categories.map((category) => (
                <TabsTrigger key={category} value={category}>
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={selectedCategory} className="space-y-4 mt-6">
              {selectedCategory === 'all' ? (
                <>
                  {categories.map((category) => {
                    const categoryLimits = limitsByCategory[category]
                    const isExpanded = expandedCategories.has(category)

                    return (
                      <Collapsible
                        key={category}
                        open={isExpanded}
                        onOpenChange={() => toggleCategory(category)}
                      >
                        <Card>
                          <CollapsibleTrigger className="w-full">
                            <CardHeader className="flex-row items-center justify-between space-y-0">
                              <CardTitle className="text-base">
                                {category}
                              </CardTitle>
                              <Button variant="ghost" size="sm">
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </Button>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent className="grid gap-4 sm:grid-cols-2">
                              {categoryLimits.map((limit) => (
                                <UsageLimitCard
                                  key={limit.id}
                                  limit={limit}
                                  onUpgradeClick={onUpgradeClick}
                                />
                              ))}
                            </CardContent>
                          </CollapsibleContent>
                        </Card>
                      </Collapsible>
                    )
                  })}
                </>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {limitsByCategory[selectedCategory as FeatureCategory]?.map(
                    (limit) => (
                      <UsageLimitCard
                        key={limit.id}
                        limit={limit}
                        onUpgradeClick={onUpgradeClick}
                      />
                    )
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Usage History Chart */}
          {showChart && limitsData?.history && limitsData.history.length > 0 && (
            <UsageHistoryChart history={limitsData.history} />
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Health Score */}
          <UsageHealthScore limits={limits} />

          {/* Recommendations */}
          {showRecommendations && (
            <RecommendationsSection onUpgradeClick={onUpgradeClick} />
          )}

          {/* Current Plan Info */}
          {currentData?.subscription && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  Current Plan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-bold">
                  {currentData.subscription.plan.name}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {currentData.subscription.plan.description}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default UsageLimitsMonitor
