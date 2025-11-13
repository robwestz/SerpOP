/**
 * CostBreakdownDashboard Component
 * Comprehensive cost analysis and breakdown with charts and optimization tips
 */

'use client'

import React, { useState, useMemo } from 'react'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  Lightbulb,
  ArrowRight,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { billingService } from '../../services/billing-api.service'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

// ============================================================================
// Types
// ============================================================================

interface CostBreakdownDashboardProps {
  className?: string
}

// ============================================================================
// Color Palette
// ============================================================================

const CHART_COLORS = [
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // green
  '#6366f1', // indigo
  '#f97316', // orange
  '#06b6d4', // cyan
]

// ============================================================================
// Cost Summary Cards Component
// ============================================================================

interface CostSummaryCardsProps {
  breakdown: any
}

const CostSummaryCards: React.FC<CostSummaryCardsProps> = ({ breakdown }) => {
  const currentMonth = breakdown?.monthlyData?.[breakdown.monthlyData.length - 1]
  const previousMonth = breakdown?.monthlyData?.[breakdown.monthlyData.length - 2]

  const monthlyChange = currentMonth && previousMonth
    ? ((currentMonth.totalCost - previousMonth.totalCost) / previousMonth.totalCost) * 100
    : 0

  const isIncrease = monthlyChange > 0

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Current Month Cost */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            This Month
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-bold">
              ${((currentMonth?.totalCost || 0) / 100).toFixed(0)}
            </p>
            {monthlyChange !== 0 && (
              <Badge variant={isIncrease ? 'destructive' : 'default'}>
                {isIncrease ? (
                  <TrendingUp className="w-3 h-3 mr-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-1" />
                )}
                {Math.abs(monthlyChange).toFixed(1)}%
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Projected Next Month */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Projected Next Month
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">
            ${((breakdown?.projection?.nextMonthProjection || 0) / 100).toFixed(0)}
          </p>
        </CardContent>
      </Card>

      {/* Year to Date */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Year to Date
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">
            $
            {(
              (breakdown?.monthlyData?.reduce(
                (sum: number, month: any) => sum + month.totalCost,
                0
              ) || 0) / 100
            ).toFixed(0)}
          </p>
        </CardContent>
      </Card>

      {/* Average Monthly */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Avg. Monthly
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">
            $
            {breakdown?.monthlyData?.length > 0
              ? (
                  breakdown.monthlyData.reduce(
                    (sum: number, month: any) => sum + month.totalCost,
                    0
                  ) /
                  breakdown.monthlyData.length /
                  100
                ).toFixed(0)
              : '0'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// Monthly Trend Chart Component
// ============================================================================

interface MonthlyTrendChartProps {
  data: any[]
}

const MonthlyTrendChart: React.FC<MonthlyTrendChartProps> = ({ data }) => {
  const chartData = data.map((month) => ({
    month: `${month.month} ${month.year}`,
    total: month.totalCost / 100,
    subscription: month.subscriptionCost / 100,
    usage: month.usageCost / 100,
    additional: month.additionalCosts / 100,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Monthly Cost Trend</CardTitle>
        <CardDescription>Cost breakdown over time</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="month" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip
              formatter={(value: number) => `$${value.toFixed(2)}`}
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
              }}
            />
            <Legend />
            <Bar dataKey="subscription" stackId="a" fill={CHART_COLORS[0]} name="Subscription" />
            <Bar dataKey="usage" stackId="a" fill={CHART_COLORS[1]} name="Usage" />
            <Bar dataKey="additional" stackId="a" fill={CHART_COLORS[2]} name="Additional" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Cost Category Breakdown Component
// ============================================================================

interface CostCategoryBreakdownProps {
  breakdown: any
}

const CostCategoryBreakdown: React.FC<CostCategoryBreakdownProps> = ({
  breakdown,
}) => {
  const pieData = breakdown?.items?.map((item: any, index: number) => ({
    name: item.category,
    value: item.amount / 100,
    percentage: item.percentage,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cost by Category</CardTitle>
        <CardDescription>Distribution of costs</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <div>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.percentage.toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData?.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => `$${value.toFixed(2)}`}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend with Values */}
          <div className="space-y-3">
            {pieData?.map((item: any) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">${item.value.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.percentage.toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Cost Details Table Component
// ============================================================================

interface CostDetailsTableProps {
  items: any[]
}

const CostDetailsTable: React.FC<CostDetailsTableProps> = ({ items }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Detailed Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {items?.map((item: any) => (
            <div key={item.id} className="space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium">{item.category}</h4>
                    {item.subcategory && (
                      <Badge variant="outline" className="text-xs">
                        {item.subcategory}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {item.description}
                  </p>
                  {item.quantity && item.unitPrice && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {item.quantity} {item.unit} × ${(item.unitPrice / 100).toFixed(2)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">
                    ${(item.amount / 100).toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.percentage.toFixed(1)}% of total
                  </p>
                </div>
              </div>
              <Progress value={item.percentage} className="h-1" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Optimization Tips Component
// ============================================================================

interface OptimizationTipsProps {
  tips: any[]
}

const OptimizationTips: React.FC<OptimizationTipsProps> = ({ tips }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'destructive'
      case 'medium':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const getEffortColor = (effort: string) => {
    switch (effort) {
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'high':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
      default:
        return ''
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-500" />
          <CardTitle className="text-base">Cost Optimization Tips</CardTitle>
        </div>
        <CardDescription>
          Recommendations to reduce your costs
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {tips?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No optimization tips available at this time.
            </p>
          ) : (
            tips?.map((tip: any) => (
              <Card key={tip.id} className="border-l-4 border-l-primary">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant={getPriorityColor(tip.priority)}>
                            {tip.priority} priority
                          </Badge>
                          <Badge className={getEffortColor(tip.implementationEffort)}>
                            {tip.implementationEffort} effort
                          </Badge>
                        </div>
                        <h4 className="font-semibold">{tip.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {tip.description}
                        </p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-sm text-muted-foreground">
                          Potential Savings
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          ${(tip.potentialSavings / 100).toFixed(0)}
                        </p>
                        <p className="text-xs text-muted-foreground">/month</p>
                      </div>
                    </div>
                    {tip.actionUrl && (
                      <Button variant="outline" size="sm" className="w-full">
                        Learn More
                        <ArrowRight className="w-3 h-3 ml-2" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main CostBreakdownDashboard Component
// ============================================================================

export const CostBreakdownDashboard: React.FC<CostBreakdownDashboardProps> = ({
  className,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState('month')

  // Fetch cost breakdown data
  const { data: breakdownData, isLoading } = useQuery({
    queryKey: ['cost-breakdown', selectedPeriod],
    queryFn: () => billingService.getCostBreakdown(),
    staleTime: 2 * 60 * 1000,
  })

  const breakdown = breakdownData?.breakdown
  const monthlyData = breakdownData?.monthlyData || []
  const optimizationTips = breakdownData?.optimizationTips || []

  // Loading state
  if (isLoading) {
    return (
      <div className={cn('space-y-6', className)}>
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Cost Breakdown</h2>
          <p className="text-muted-foreground mt-1">
            Analyze your spending and find optimization opportunities
          </p>
        </div>

        {/* Period Selector */}
        <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="quarter">This Quarter</SelectItem>
            <SelectItem value="year">This Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <CostSummaryCards breakdown={breakdownData} />

      {/* Charts */}
      <Tabs defaultValue="trend" className="space-y-6">
        <TabsList>
          <TabsTrigger value="trend">
            <BarChartIcon className="w-4 h-4 mr-2" />
            Trend
          </TabsTrigger>
          <TabsTrigger value="breakdown">
            <PieChartIcon className="w-4 h-4 mr-2" />
            Category Breakdown
          </TabsTrigger>
          <TabsTrigger value="details">
            <DollarSign className="w-4 h-4 mr-2" />
            Detailed View
          </TabsTrigger>
        </TabsList>

        <TabsContent value="trend" className="space-y-6">
          <MonthlyTrendChart data={monthlyData} />
        </TabsContent>

        <TabsContent value="breakdown" className="space-y-6">
          <CostCategoryBreakdown breakdown={breakdown} />
        </TabsContent>

        <TabsContent value="details" className="space-y-6">
          <CostDetailsTable items={breakdown?.items || []} />
        </TabsContent>
      </Tabs>

      {/* Optimization Tips */}
      <OptimizationTips tips={optimizationTips} />
    </div>
  )
}

export default CostBreakdownDashboard
