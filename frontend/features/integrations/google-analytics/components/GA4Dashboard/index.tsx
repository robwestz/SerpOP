/**
 * GA4 Dashboard Component
 *
 * Comprehensive analytics dashboard displaying:
 * - Key metrics overview
 * - User statistics & trends
 * - Traffic sources breakdown
 * - Top pages performance
 * - Real-time users
 * - Engagement metrics
 * - Conversion tracking
 * - Device & geographic analytics
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useGA4Analytics } from '../../hooks/use-ga4-analytics';
import { ga4ApiService } from '../../services/ga4-api.service';
import type { GA4DashboardProps, GA4DateRange, GA4RealtimeData } from '../../types';
import { FeatureErrorBoundary } from '@/components/FeatureErrorBoundary';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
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
} from 'recharts';
import {
  Users,
  UserPlus,
  Eye,
  MousePointerClick,
  TrendingUp,
  TrendingDown,
  Clock,
  Target,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw,
  Download,
  Calendar,
  Activity,
  DollarSign,
} from 'lucide-react';
import { DashboardSkeleton } from '@/components/ui/skeleton';

const DATE_PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_14_days', label: 'Last 14 days' },
  { value: 'last_28_days', label: 'Last 28 days' },
  { value: 'last_90_days', label: 'Last 90 days' },
];

const CHART_COLORS = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#06b6d4',
  gray: '#6b7280',
};

const DEVICE_COLORS = {
  desktop: CHART_COLORS.primary,
  mobile: CHART_COLORS.secondary,
  tablet: CHART_COLORS.success,
};

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  format?: 'number' | 'percent' | 'currency' | 'time';
}

function MetricCard({ title, value, change, icon, format = 'number' }: MetricCardProps) {
  const formatValue = (val: string | number) => {
    if (typeof val === 'string') return val;

    switch (format) {
      case 'percent':
        return `${(val * 100).toFixed(2)}%`;
      case 'currency':
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
      case 'time':
        const minutes = Math.floor(val / 60);
        const seconds = Math.floor(val % 60);
        return `${minutes}m ${seconds}s`;
      default:
        return new Intl.NumberFormat('en-US').format(val);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-2">{formatValue(value)}</p>
            {change !== undefined && (
              <div className="flex items-center gap-1 mt-2">
                {change > 0 ? (
                  <TrendingUp className="w-4 h-4 text-success" />
                ) : change < 0 ? (
                  <TrendingDown className="w-4 h-4 text-error" />
                ) : null}
                <span
                  className={`text-sm font-medium ${
                    change > 0 ? 'text-success' : change < 0 ? 'text-error' : 'text-muted-foreground'
                  }`}
                >
                  {change > 0 ? '+' : ''}
                  {(change * 100).toFixed(1)}%
                </span>
                <span className="text-xs text-muted-foreground">vs previous</span>
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function GA4DashboardContent({
  connectionId,
  dateRange: initialDateRange,
  comparisonEnabled = true,
  refreshInterval = 300000, // 5 minutes
}: GA4DashboardProps) {
  const [datePreset, setDatePreset] = useState('last_7_days');
  const [dateRange, setDateRange] = useState<GA4DateRange>(
    initialDateRange || ga4ApiService.calculateDateRange('last_7_days')
  );
  const [realtimeData, setRealtimeData] = useState<GA4RealtimeData | null>(null);
  const [trafficSources, setTrafficSources] = useState<any[]>([]);
  const [topPages, setTopPages] = useState<any[]>([]);
  const [demographics, setDemographics] = useState<any>(null);
  const [isLoadingRealtime, setIsLoadingRealtime] = useState(true);

  const { metrics, isLoading, refetch, exportData } = useGA4Analytics(connectionId, dateRange);

  // Calculate change percentage between current and previous period
  const calculateChange = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 1 : 0;
    return (current - previous) / previous;
  };

  // Load real-time data
  useEffect(() => {
    if (!connectionId) return;

    const loadRealtimeData = async () => {
      try {
        const data = await ga4ApiService.getRealtimeData(connectionId);
        setRealtimeData(data);
      } catch (error) {
        console.error('Failed to load real-time data:', error);
      } finally {
        setIsLoadingRealtime(false);
      }
    };

    loadRealtimeData();

    // Refresh real-time data every minute
    const interval = setInterval(loadRealtimeData, 60000);
    return () => clearInterval(interval);
  }, [connectionId]);

  // Load traffic sources
  useEffect(() => {
    if (!connectionId) return;

    const loadTrafficSources = async () => {
      try {
        const data = await ga4ApiService.getTrafficSources(connectionId, dateRange, 10);
        setTrafficSources(data);
      } catch (error) {
        console.error('Failed to load traffic sources:', error);
      }
    };

    loadTrafficSources();
  }, [connectionId, dateRange]);

  // Load top pages
  useEffect(() => {
    if (!connectionId) return;

    const loadTopPages = async () => {
      try {
        const data = await ga4ApiService.getTopPages(connectionId, dateRange, 10);
        setTopPages(data);
      } catch (error) {
        console.error('Failed to load top pages:', error);
      }
    };

    loadTopPages();
  }, [connectionId, dateRange]);

  // Load demographics
  useEffect(() => {
    if (!connectionId) return;

    const loadDemographics = async () => {
      try {
        const data = await ga4ApiService.getDemographics(connectionId, dateRange);
        setDemographics(data);
      } catch (error) {
        console.error('Failed to load demographics:', error);
      }
    };

    loadDemographics();
  }, [connectionId, dateRange]);

  const handleDatePresetChange = (preset: string) => {
    setDatePreset(preset);
    const range = ga4ApiService.calculateDateRange(preset);
    setDateRange(range);
  };

  const handleExport = async (format: 'csv' | 'xlsx' | 'json') => {
    try {
      await exportData(format);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (isLoading || !metrics) {
    return <DashboardSkeleton layout="detailed" />;
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h2>
          <p className="text-muted-foreground">Comprehensive insights into your website performance</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={datePreset} onValueChange={handleDatePresetChange}>
            <SelectTrigger className="w-[180px]">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DATE_PRESETS.map((preset) => (
                <SelectItem key={preset.value} value={preset.value}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={() => handleExport('csv')}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Real-time Overview */}
      {realtimeData && (
        <Card className="border-primary/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                <CardTitle>Real-time Activity</CardTitle>
                <Badge variant="default" className="animate-pulse">
                  Live
                </Badge>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary">{realtimeData.activeUsers}</p>
                <p className="text-sm text-muted-foreground">Active Users</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{realtimeData.screenPageViews}</p>
                <p className="text-sm text-muted-foreground">Page Views</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{realtimeData.eventCount}</p>
                <p className="text-sm text-muted-foreground">Events</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{realtimeData.conversions}</p>
                <p className="text-sm text-muted-foreground">Conversions</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{realtimeData.topPages.length}</p>
                <p className="text-sm text-muted-foreground">Active Pages</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Users"
          value={metrics.totalUsers}
          change={metrics.previousTotalUsers ? calculateChange(metrics.totalUsers, metrics.previousTotalUsers) : undefined}
          icon={<Users className="w-6 h-6" />}
        />
        <MetricCard
          title="New Users"
          value={metrics.newUsers}
          change={metrics.previousNewUsers ? calculateChange(metrics.newUsers, metrics.previousNewUsers) : undefined}
          icon={<UserPlus className="w-6 h-6" />}
        />
        <MetricCard
          title="Sessions"
          value={metrics.sessions}
          change={metrics.previousSessions ? calculateChange(metrics.sessions, metrics.previousSessions) : undefined}
          icon={<Eye className="w-6 h-6" />}
        />
        <MetricCard
          title="Page Views"
          value={metrics.screenPageViews}
          change={metrics.previousScreenPageViews ? calculateChange(metrics.screenPageViews, metrics.previousScreenPageViews) : undefined}
          icon={<MousePointerClick className="w-6 h-6" />}
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Avg. Engagement Time"
          value={metrics.averageEngagementTime}
          change={metrics.previousAverageEngagementTime ? calculateChange(metrics.averageEngagementTime, metrics.previousAverageEngagementTime) : undefined}
          icon={<Clock className="w-6 h-6" />}
          format="time"
        />
        <MetricCard
          title="Engagement Rate"
          value={metrics.engagementRate}
          change={metrics.previousEngagementRate ? calculateChange(metrics.engagementRate, metrics.previousEngagementRate) : undefined}
          icon={<Target className="w-6 h-6" />}
          format="percent"
        />
        <MetricCard
          title="Conversions"
          value={metrics.conversions}
          change={metrics.previousConversions ? calculateChange(metrics.conversions, metrics.previousConversions) : undefined}
          icon={<Target className="w-6 h-6" />}
        />
        <MetricCard
          title="Total Revenue"
          value={metrics.totalRevenue}
          change={metrics.previousTotalRevenue ? calculateChange(metrics.totalRevenue, metrics.previousTotalRevenue) : undefined}
          icon={<DollarSign className="w-6 h-6" />}
          format="currency"
        />
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="traffic">Traffic</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="audience">Audience</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Users Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Users Over Time</CardTitle>
                <CardDescription>Daily active users trend</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart
                    data={metrics.timelineData || []}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="users"
                      stackId="1"
                      stroke={CHART_COLORS.primary}
                      fill={CHART_COLORS.primary}
                      fillOpacity={0.6}
                    />
                    <Area
                      type="monotone"
                      dataKey="newUsers"
                      stackId="2"
                      stroke={CHART_COLORS.secondary}
                      fill={CHART_COLORS.secondary}
                      fillOpacity={0.6}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Engagement Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Engagement Metrics</CardTitle>
                <CardDescription>User engagement over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart
                    data={metrics.engagementTimeline || []}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="rate"
                      stroke={CHART_COLORS.success}
                      strokeWidth={2}
                      name="Engagement Rate"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="time"
                      stroke={CHART_COLORS.warning}
                      strokeWidth={2}
                      name="Avg Time (s)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Device Breakdown */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Device Category</CardTitle>
                <CardDescription>Users by device type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={demographics?.byDevice || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ deviceCategory, percentage }) =>
                        `${deviceCategory}: ${(percentage * 100).toFixed(0)}%`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="users"
                      nameKey="deviceCategory"
                    >
                      {(demographics?.byDevice || []).map((entry: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={DEVICE_COLORS[entry.deviceCategory as keyof typeof DEVICE_COLORS] || CHART_COLORS.gray}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Countries</CardTitle>
                <CardDescription>Users by geographic location</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={(demographics?.byCountry || []).slice(0, 5)}
                    layout="vertical"
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="country" type="category" width={100} />
                    <Tooltip />
                    <Bar dataKey="users" fill={CHART_COLORS.primary} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Traffic Tab */}
        <TabsContent value="traffic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Traffic Sources</CardTitle>
              <CardDescription>Where your users are coming from</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {trafficSources.map((source, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">{source.source}</span>
                        <Badge variant="outline">{source.medium}</Badge>
                      </div>
                      {source.campaign && (
                        <p className="text-sm text-muted-foreground mt-1">Campaign: {source.campaign}</p>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-8 text-center">
                      <div>
                        <p className="text-sm font-medium">{source.users.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Users</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{source.sessions.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Sessions</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{(source.conversionRate * 100).toFixed(2)}%</p>
                        <p className="text-xs text-muted-foreground">Conv. Rate</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{source.conversions}</p>
                        <p className="text-xs text-muted-foreground">Conversions</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Content Tab */}
        <TabsContent value="content" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Pages</CardTitle>
              <CardDescription>Most visited pages on your website</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topPages.map((page, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{page.pageTitle}</p>
                      <p className="text-sm text-muted-foreground truncate">{page.pagePath}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-8 text-center ml-4">
                      <div>
                        <p className="text-sm font-medium">{page.screenPageViews.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Views</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{page.users.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Users</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {Math.floor(page.averageEngagementTime / 60)}m {Math.floor(page.averageEngagementTime % 60)}s
                        </p>
                        <p className="text-xs text-muted-foreground">Avg. Time</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audience Tab */}
        <TabsContent value="audience" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Browser Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(demographics?.byBrowser || []).slice(0, 5).map((browser: any, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm">{browser.browser}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary"
                            style={{
                              width: `${(browser.users / (demographics?.byBrowser[0]?.users || 1)) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-16 text-right">
                          {browser.users.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Operating System</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(demographics?.byOS || []).slice(0, 5).map((os: any, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm">{os.operatingSystem}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-secondary"
                            style={{
                              width: `${(os.users / (demographics?.byOS[0]?.users || 1)) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-16 text-right">
                          {os.users.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Export wrapped with error boundary
export function GA4Dashboard(props: GA4DashboardProps) {
  return (
    <FeatureErrorBoundary featureName="GA4 Dashboard">
      <GA4DashboardContent {...props} />
    </FeatureErrorBoundary>
  );
}
