/**
 * GSC Performance Dashboard Component
 *
 * Comprehensive dashboard for viewing Google Search Console performance metrics.
 * Displays KPIs, trends, top queries, pages, and device/country breakdowns.
 *
 * Features:
 * - KPI cards with trend indicators
 * - Date range selector with presets
 * - Performance trend charts (Recharts)
 * - Top queries/pages tables
 * - Device & country breakdown
 * - CSV export functionality
 * - Responsive design
 */

'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
  useGSCPerformanceMetrics,
  useGSCTopQueries,
  useGSCTopPages,
  useGSCDeviceBreakdown,
  useGSCCountryBreakdown,
  useGSCPerformanceTrend,
  useGSCExportPerformance,
} from '../../hooks/use-gsc-performance';
import { useGSCConnection } from '../../hooks/use-gsc-connection';
import type { GSCPerformanceDashboardProps } from '../../types';
import { GSC_DATE_PRESETS } from '../../types';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  MousePointerClick,
  Eye,
  Hash,
  Download,
  Calendar,
  RefreshCw,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  Monitor,
  Smartphone,
  Tablet,
  Globe2,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

type MetricType = 'clicks' | 'impressions' | 'ctr' | 'position';
type DatePreset = keyof typeof GSC_DATE_PRESETS;

// ============================================================================
// Main Component
// ============================================================================

export default function GSCPerformanceDashboard({
  connectionId,
  dateRange: initialDateRange,
  comparisonEnabled = false,
  refreshInterval,
}: GSCPerformanceDashboardProps) {
  // State
  const [datePreset, setDatePreset] = useState<DatePreset>('last_28_days');
  const [dateRange, setDateRange] = useState(
    initialDateRange || calculateDateRange(datePreset)
  );
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('clicks');

  // Hooks
  const { data: connection } = useGSCConnection(connectionId);
  const metricsQuery = useGSCPerformanceMetrics(connectionId, dateRange, undefined, {
    refetchInterval: refreshInterval,
  });
  const trendQuery = useGSCPerformanceTrend(connectionId, dateRange);
  const queriesQuery = useGSCTopQueries(connectionId, dateRange, { limit: 50 });
  const pagesQuery = useGSCTopPages(connectionId, dateRange, { limit: 50 });
  const deviceQuery = useGSCDeviceBreakdown(connectionId, dateRange);
  const countryQuery = useGSCCountryBreakdown(connectionId, dateRange, { limit: 10 });
  const exportMutation = useGSCExportPerformance(connectionId);

  // Loading state
  const isLoading =
    metricsQuery.isLoading ||
    trendQuery.isLoading ||
    queriesQuery.isLoading ||
    pagesQuery.isLoading;

  // Handle date preset change
  const handleDatePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    setDateRange(calculateDateRange(preset));
  };

  // Handle export
  const handleExport = async (format: 'csv' | 'xlsx' | 'json' = 'csv') => {
    await exportMutation.mutateAsync({
      dateRange,
      dimensions: ['date', 'query', 'page', 'device', 'country'],
      format,
    });
  };

  // Handle refresh
  const handleRefresh = () => {
    metricsQuery.refetch();
    trendQuery.refetch();
    queriesQuery.refetch();
    pagesQuery.refetch();
    deviceQuery.refetch();
    countryQuery.refetch();
  };

  // ============================================================================
  // Render Functions
  // ============================================================================

  const renderKPICards = () => {
    if (!metricsQuery.data) return null;

    const metrics = metricsQuery.data;

    const kpis = [
      {
        label: 'Total Clicks',
        value: formatNumber(metrics.totalClicks),
        change: metrics.changeFromPrevious.clicks,
        icon: MousePointerClick,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      {
        label: 'Total Impressions',
        value: formatNumber(metrics.totalImpressions),
        change: metrics.changeFromPrevious.impressions,
        icon: Eye,
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
      },
      {
        label: 'Average CTR',
        value: formatPercent(metrics.averageCTR),
        change: metrics.changeFromPrevious.ctr * 100,
        icon: TrendingUp,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      {
        label: 'Average Position',
        value: metrics.averagePosition.toFixed(1),
        change: -metrics.changeFromPrevious.position, // Negative because lower is better
        icon: Hash,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
        invertChange: true,
      },
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
                {renderChangeIndicator(kpi.change, kpi.invertChange)}
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-muted-foreground">{kpi.label}</p>
                <p className="text-2xl font-bold mt-1">{kpi.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  const renderChangeIndicator = (change: number, invert: boolean = false) => {
    const isPositive = invert ? change < 0 : change > 0;
    const isNeutral = Math.abs(change) < 0.1;

    if (isNeutral) {
      return (
        <Badge variant="secondary" className="gap-1">
          <Minus className="h-3 w-3" />
          0%
        </Badge>
      );
    }

    return (
      <Badge variant={isPositive ? 'default' : 'destructive'} className="gap-1">
        {isPositive ? (
          <ArrowUpRight className="h-3 w-3" />
        ) : (
          <ArrowDownRight className="h-3 w-3" />
        )}
        {Math.abs(change).toFixed(1)}%
      </Badge>
    );
  };

  const renderPerformanceTrend = () => {
    if (!trendQuery.data || trendQuery.data.length === 0) return null;

    const chartData = trendQuery.data.map((item) => ({
      date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      clicks: item.clicks,
      impressions: item.impressions,
      ctr: item.ctr * 100,
      position: item.position,
    }));

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Performance Trend</CardTitle>
              <CardDescription>Daily performance metrics over time</CardDescription>
            </div>
            <Tabs value={selectedMetric} onValueChange={(v) => setSelectedMetric(v as MetricType)}>
              <TabsList>
                <TabsTrigger value="clicks">Clicks</TabsTrigger>
                <TabsTrigger value="impressions">Impressions</TabsTrigger>
                <TabsTrigger value="ctr">CTR</TabsTrigger>
                <TabsTrigger value="position">Position</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                reversed={selectedMetric === 'position'}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
              />
              <Area
                type="monotone"
                dataKey={selectedMetric}
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorMetric)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    );
  };

  const renderTopQueries = () => {
    if (!queriesQuery.data || queriesQuery.data.length === 0) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Top Queries</CardTitle>
            <CardDescription>No query data available for this period</CardDescription>
          </CardHeader>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Queries</CardTitle>
          <CardDescription>Most popular search queries driving traffic</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Query</TableHead>
                <TableHead className="text-right">Clicks</TableHead>
                <TableHead className="text-right">Impressions</TableHead>
                <TableHead className="text-right">CTR</TableHead>
                <TableHead className="text-right">Position</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queriesQuery.data.slice(0, 20).map((query, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{index + 1}</TableCell>
                  <TableCell className="font-mono text-sm max-w-xs truncate">
                    {query.query}
                  </TableCell>
                  <TableCell className="text-right">{formatNumber(query.clicks)}</TableCell>
                  <TableCell className="text-right">{formatNumber(query.impressions)}</TableCell>
                  <TableCell className="text-right">{formatPercent(query.ctr)}</TableCell>
                  <TableCell className="text-right">{query.position.toFixed(1)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  const renderTopPages = () => {
    if (!pagesQuery.data || pagesQuery.data.length === 0) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Top Pages</CardTitle>
            <CardDescription>No page data available for this period</CardDescription>
          </CardHeader>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Pages</CardTitle>
          <CardDescription>Pages with the most search traffic</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Page</TableHead>
                <TableHead className="text-right">Clicks</TableHead>
                <TableHead className="text-right">Impressions</TableHead>
                <TableHead className="text-right">CTR</TableHead>
                <TableHead className="text-right">Position</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagesQuery.data.slice(0, 20).map((page, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{index + 1}</TableCell>
                  <TableCell className="max-w-md truncate">
                    <a
                      href={page.page}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      {page.page}
                    </a>
                  </TableCell>
                  <TableCell className="text-right">{formatNumber(page.clicks)}</TableCell>
                  <TableCell className="text-right">{formatNumber(page.impressions)}</TableCell>
                  <TableCell className="text-right">{formatPercent(page.ctr)}</TableCell>
                  <TableCell className="text-right">{page.position.toFixed(1)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  const renderDeviceBreakdown = () => {
    if (!deviceQuery.data || deviceQuery.data.length === 0) return null;

    const deviceIcons = {
      desktop: Monitor,
      mobile: Smartphone,
      tablet: Tablet,
    };

    const deviceColors = {
      desktop: '#3b82f6',
      mobile: '#8b5cf6',
      tablet: '#10b981',
    };

    const chartData = deviceQuery.data.map((item) => ({
      name: item.device.charAt(0).toUpperCase() + item.device.slice(1),
      value: item.clicks,
      impressions: item.impressions,
      ctr: item.ctr * 100,
      color: deviceColors[item.device as keyof typeof deviceColors] || '#6b7280',
    }));

    return (
      <Card>
        <CardHeader>
          <CardTitle>Device Breakdown</CardTitle>
          <CardDescription>Performance by device type</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-3">
              {deviceQuery.data.map((device) => {
                const Icon = deviceIcons[device.device as keyof typeof deviceIcons];
                return (
                  <div
                    key={device.device}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <div className="font-medium capitalize">{device.device}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatNumber(device.clicks)} clicks
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatPercent(device.ctr)}</div>
                      <div className="text-xs text-muted-foreground">CTR</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderCountryBreakdown = () => {
    if (!countryQuery.data || countryQuery.data.length === 0) return null;

    const chartData = countryQuery.data.slice(0, 10).map((item) => ({
      country: item.country,
      clicks: item.clicks,
      impressions: item.impressions,
      ctr: item.ctr * 100,
    }));

    return (
      <Card>
        <CardHeader>
          <CardTitle>Country Breakdown</CardTitle>
          <CardDescription>Performance by geographic location</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                type="number"
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                dataKey="country"
                type="category"
                width={100}
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="clicks" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    );
  };

  // ============================================================================
  // Main Render
  // ============================================================================

  if (!connectionId) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">No connection selected</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Performance Dashboard</h2>
          {connection && (
            <p className="text-sm text-muted-foreground mt-1">
              {connection.siteUrl}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Date Range Selector */}
          <Select value={datePreset} onValueChange={handleDatePresetChange}>
            <SelectTrigger className="w-[180px]">
              <Calendar className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(GSC_DATE_PRESETS).map(([key, value]) => (
                <SelectItem key={key} value={key}>
                  {value.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>

          {/* Export Button */}
          <Button
            variant="outline"
            onClick={() => handleExport('csv')}
            disabled={exportMutation.isPending}
          >
            {exportMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Export
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Dashboard Content */}
      {!isLoading && (
        <>
          {/* KPI Cards */}
          {renderKPICards()}

          {/* Performance Trend */}
          {renderPerformanceTrend()}

          {/* Tables and Breakdowns */}
          <Tabs defaultValue="queries" className="w-full">
            <TabsList>
              <TabsTrigger value="queries">Top Queries</TabsTrigger>
              <TabsTrigger value="pages">Top Pages</TabsTrigger>
              <TabsTrigger value="devices">Devices</TabsTrigger>
              <TabsTrigger value="countries">Countries</TabsTrigger>
            </TabsList>

            <TabsContent value="queries" className="mt-6">
              {renderTopQueries()}
            </TabsContent>

            <TabsContent value="pages" className="mt-6">
              {renderTopPages()}
            </TabsContent>

            <TabsContent value="devices" className="mt-6">
              {renderDeviceBreakdown()}
            </TabsContent>

            <TabsContent value="countries" className="mt-6">
              {renderCountryBreakdown()}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function calculateDateRange(preset: DatePreset): { start: string; end: string } {
  const end = new Date();
  const start = new Date();

  const daysMap: Record<DatePreset, number> = {
    last_7_days: 7,
    last_28_days: 28,
    last_3_months: 90,
    last_6_months: 180,
    last_12_months: 365,
    last_16_months: 480,
  };

  start.setDate(end.getDate() - daysMap[preset]);

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}
