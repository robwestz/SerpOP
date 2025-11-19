/**
 * AlertDashboard Component
 * Comprehensive overview with statistics, charts, and recent alerts
 */

'use client'

import React, { useMemo } from 'react'
import {
  Bell,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  RefreshCw,
  Activity,
} from 'lucide-react'
import { format } from 'date-fns'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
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
import { cn } from '@/lib/utils'
import {
  useActiveAlerts,
  useCriticalAlerts,
  getAlertColor,
  getAlertStatusColor,
} from '../../hooks/use-alerts'
import {
  useAlertStatistics,
  useAlertTrends,
  useTopAlertTypes,
} from '../../hooks/use-alert-history'
import { Alert, AlertSeverity, AlertStatus } from '../../types'

// ============================================================================
// Statistics Cards
// ============================================================================

interface StatCardProps {
  title: string
  value: number | string
  description?: string
  icon: React.ReactNode
  trend?: {
    value: number
    isPositive: boolean
  }
  color?: string
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  icon,
  trend,
  color = 'text-primary',
}) => {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className={cn('p-2 rounded-full bg-primary/10', color)}>{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            <TrendingUp
              className={cn(
                'w-4 h-4',
                trend.isPositive ? 'text-green-600' : 'text-red-600'
              )}
            />
            <span
              className={cn(
                'text-xs font-medium',
                trend.isPositive ? 'text-green-600' : 'text-red-600'
              )}
            >
              {trend.value}% from last period
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Recent Alerts List
// ============================================================================

interface RecentAlertsListProps {
  alerts: Alert[]
  maxItems?: number
}

const RecentAlertsList: React.FC<RecentAlertsListProps> = ({
  alerts,
  maxItems = 5,
}) => {
  const recentAlerts = alerts.slice(0, maxItems)

  if (recentAlerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <Bell className="w-12 h-12 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">No recent alerts</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {recentAlerts.map((alert) => (
        <div
          key={alert.id}
          className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
        >
          <AlertCircle className={cn('w-5 h-5 mt-0.5', getAlertColor(alert.severity))} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-medium text-sm truncate">{alert.title}</p>
              <Badge
                variant={
                  alert.severity === AlertSeverity.CRITICAL
                    ? 'destructive'
                    : 'secondary'
                }
                className="text-xs"
              >
                {alert.severity}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge className={cn('text-xs', getAlertStatusColor(alert.status))}>
                {alert.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {format(new Date(alert.triggeredAt), 'MMM d, HH:mm')}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Severity Breakdown Pie Chart
// ============================================================================

interface SeverityBreakdownProps {
  data: Record<AlertSeverity, number>
}

const SeverityBreakdown: React.FC<SeverityBreakdownProps> = ({ data }) => {
  const chartData = Object.entries(data).map(([severity, count]) => ({
    name: severity,
    value: count,
  }))

  const COLORS = {
    [AlertSeverity.CRITICAL]: '#ef4444',
    [AlertSeverity.HIGH]: '#f97316',
    [AlertSeverity.MEDIUM]: '#eab308',
    [AlertSeverity.LOW]: '#3b82f6',
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) =>
            `${name} ${(percent * 100).toFixed(0)}%`
          }
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[entry.name as AlertSeverity]}
            />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}

// ============================================================================
// Alert Trend Line Chart
// ============================================================================

interface AlertTrendChartProps {
  data: {
    date: Date
    count: number
    severity: string
  }[]
}

const AlertTrendChart: React.FC<AlertTrendChartProps> = ({ data }) => {
  const chartData = data.map((item) => ({
    date: format(new Date(item.date), 'MMM d'),
    count: item.count,
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line
          type="monotone"
          dataKey="count"
          stroke="#3b82f6"
          strokeWidth={2}
          activeDot={{ r: 8 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ============================================================================
// Top Alert Types Bar Chart
// ============================================================================

interface TopAlertTypesChartProps {
  data: {
    type: string
    count: number
    percentage: number
  }[]
}

const TopAlertTypesChart: React.FC<TopAlertTypesChartProps> = ({ data }) => {
  const chartData = data.slice(0, 5).map((item) => ({
    type: item.type.replace(/_/g, ' '),
    count: item.count,
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" />
        <YAxis dataKey="type" type="category" width={150} />
        <Tooltip />
        <Legend />
        <Bar dataKey="count" fill="#8b5cf6" />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ============================================================================
// AlertDashboard Component
// ============================================================================

interface AlertDashboardProps {
  onViewAll?: () => void
  onViewRules?: () => void
}

export const AlertDashboard: React.FC<AlertDashboardProps> = ({
  onViewAll,
  onViewRules,
}) => {
  const [timeRange, setTimeRange] = React.useState<'7d' | '30d' | '90d'>('7d')

  // Calculate date range
  const dateRange = useMemo(() => {
    const end = new Date()
    const start = new Date()
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90
    start.setDate(start.getDate() - days)
    return { start, end }
  }, [timeRange])

  // Fetch data
  const { data: activeAlertsData, isLoading: activeLoading } = useActiveAlerts({
    refetchInterval: 30000, // Refresh every 30 seconds
  })

  const { data: criticalAlertsData } = useCriticalAlerts()

  const { data: statisticsData, isLoading: statsLoading } = useAlertStatistics({
    startDate: dateRange.start,
    endDate: dateRange.end,
    refetchInterval: 60000, // Refresh every minute
  })

  const { data: trendsData, isLoading: trendsLoading } = useAlertTrends({
    startDate: dateRange.start,
    endDate: dateRange.end,
    groupBy: 'day',
  })

  const { data: topTypesData, isLoading: topTypesLoading } = useTopAlertTypes({
    startDate: dateRange.start,
    endDate: dateRange.end,
    limit: 5,
  })

  const activeAlerts = activeAlertsData?.alerts || []
  const criticalAlerts = criticalAlertsData?.alerts || []
  const statistics = statisticsData?.statistics
  const trends = trendsData || []
  const topTypes = topTypesData || []

  if (activeLoading || statsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Alert Dashboard</h2>
          <p className="text-muted-foreground">
            Monitor and manage your SEO alerts in real-time
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
            <SelectTrigger className="w-[130px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Alerts"
          value={statistics?.activeAlerts || 0}
          description="Currently active alerts"
          icon={<Bell className="w-4 h-4" />}
          color="text-red-600"
        />
        <StatCard
          title="Critical Alerts"
          value={criticalAlerts.length}
          description="High priority alerts"
          icon={<AlertCircle className="w-4 h-4" />}
          color="text-orange-600"
        />
        <StatCard
          title="Resolved"
          value={statistics?.resolvedAlerts || 0}
          description="Successfully resolved"
          icon={<CheckCircle2 className="w-4 h-4" />}
          color="text-green-600"
        />
        <StatCard
          title="Avg. Response Time"
          value={statistics?.averageResolutionTime
            ? `${Math.round(statistics.averageResolutionTime)}m`
            : '-'}
          description="Time to resolution"
          icon={<Clock className="w-4 h-4" />}
          color="text-blue-600"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Alert Trend</CardTitle>
            <CardDescription>Alert volume over time</CardDescription>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <Skeleton className="h-[300px]" />
            ) : (
              <AlertTrendChart data={trends} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Severity Breakdown</CardTitle>
            <CardDescription>Alerts by severity level</CardDescription>
          </CardHeader>
          <CardContent>
            {statistics?.severityBreakdown ? (
              <SeverityBreakdown data={statistics.severityBreakdown} />
            ) : (
              <Skeleton className="h-[300px]" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Alert Types & Recent Alerts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Alert Types</CardTitle>
            <CardDescription>Most frequently triggered alerts</CardDescription>
          </CardHeader>
          <CardContent>
            {topTypesLoading ? (
              <Skeleton className="h-[300px]" />
            ) : (
              <TopAlertTypesChart data={topTypes} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Alerts</CardTitle>
                <CardDescription>Latest triggered alerts</CardDescription>
              </div>
              {onViewAll && (
                <Button variant="ghost" size="sm" onClick={onViewAll}>
                  View All
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <RecentAlertsList alerts={activeAlerts} maxItems={5} />
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common alert management tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <Button variant="outline" className="h-auto flex-col gap-2 p-6" onClick={onViewRules}>
              <Activity className="w-8 h-8" />
              <div className="text-center">
                <p className="font-semibold">Manage Rules</p>
                <p className="text-xs text-muted-foreground">
                  Configure alert rules
                </p>
              </div>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 p-6" onClick={onViewAll}>
              <Bell className="w-8 h-8" />
              <div className="text-center">
                <p className="font-semibold">View History</p>
                <p className="text-xs text-muted-foreground">
                  See all alerts
                </p>
              </div>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 p-6">
              <Filter className="w-8 h-8" />
              <div className="text-center">
                <p className="font-semibold">Filter Alerts</p>
                <p className="text-xs text-muted-foreground">
                  Custom filters
                </p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AlertDashboard
