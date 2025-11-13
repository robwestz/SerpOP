/**
 * API Usage Dashboard Component
 * Comprehensive dashboard for monitoring API usage, performance, and analytics
 */

'use client';

import React, { useState } from 'react';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Zap,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  PieChart as PieChartIcon,
  Download,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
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
  Area,
  AreaChart,
} from 'recharts';
import { format } from 'date-fns';
import { useAPIUsage, useUsageFormatting } from '../../hooks/use-api-usage';
import type { UsagePeriod, EndpointUsage, APIError } from '../../types';

// ============================================================================
// Stat Card Component
// ============================================================================

const StatCard: React.FC<{
  title: string;
  value: string | number;
  change?: number;
  icon: React.ElementType;
  trend?: 'up' | 'down' | 'stable';
}> = ({ title, value, change, icon: Icon, trend }) => {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardDescription>{title}</CardDescription>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {change !== undefined && (
          <div className="flex items-center gap-1 mt-1">
            {trend === 'up' && <TrendingUp className="h-4 w-4 text-green-500" />}
            {trend === 'down' && <TrendingDown className="h-4 w-4 text-red-500" />}
            <span
              className={`text-xs ${
                trend === 'up'
                  ? 'text-green-500'
                  : trend === 'down'
                  ? 'text-red-500'
                  : 'text-muted-foreground'
              }`}
            >
              {change > 0 ? '+' : ''}
              {change.toFixed(1)}% from last period
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// ============================================================================
// Rate Limit Card Component
// ============================================================================

const RateLimitCard: React.FC<{
  title: string;
  limit: number;
  remaining: number;
  reset: Date;
}> = ({ title, limit, remaining, reset }) => {
  const percentage = (remaining / limit) * 100;
  const status =
    percentage > 50 ? 'healthy' : percentage > 20 ? 'warning' : 'critical';

  const statusColors = {
    healthy: 'text-green-500',
    warning: 'text-yellow-500',
    critical: 'text-red-500',
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold">{remaining.toLocaleString()}</span>
          <span className="text-sm text-muted-foreground">
            / {limit.toLocaleString()}
          </span>
        </div>
        <Progress value={percentage} className="h-2" />
        <div className="flex items-center justify-between text-xs">
          <span className={statusColors[status]}>
            {percentage.toFixed(0)}% remaining
          </span>
          <span className="text-muted-foreground">
            Resets {format(new Date(reset), 'HH:mm')}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

// ============================================================================
// Endpoint Usage Table Component
// ============================================================================

const EndpointUsageTable: React.FC<{
  endpoints: EndpointUsage[];
}> = ({ endpoints }) => {
  const { formatNumber, formatLatency } = useUsageFormatting();

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Endpoint</TableHead>
            <TableHead>Method</TableHead>
            <TableHead className="text-right">Requests</TableHead>
            <TableHead className="text-right">Avg Latency</TableHead>
            <TableHead className="text-right">Success Rate</TableHead>
            <TableHead className="text-right">Errors</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {endpoints.map((endpoint) => (
            <TableRow key={`${endpoint.method}-${endpoint.endpoint}`}>
              <TableCell className="font-mono text-xs">{endpoint.endpoint}</TableCell>
              <TableCell>
                <Badge variant="outline">{endpoint.method}</Badge>
              </TableCell>
              <TableCell className="text-right">{formatNumber(endpoint.requests)}</TableCell>
              <TableCell className="text-right">
                {formatLatency(endpoint.averageLatency)}
              </TableCell>
              <TableCell className="text-right">
                <span
                  className={
                    endpoint.successRate >= 95
                      ? 'text-green-500'
                      : endpoint.successRate >= 90
                      ? 'text-yellow-500'
                      : 'text-red-500'
                  }
                >
                  {endpoint.successRate.toFixed(1)}%
                </span>
              </TableCell>
              <TableCell className="text-right">
                {endpoint.errors > 0 ? (
                  <span className="text-red-500">{formatNumber(endpoint.errors)}</span>
                ) : (
                  <span className="text-muted-foreground">0</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// ============================================================================
// Recent Errors Table Component
// ============================================================================

const RecentErrorsTable: React.FC<{
  errors: APIError[];
}> = ({ errors }) => {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Endpoint</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Error</TableHead>
            <TableHead>Latency</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {errors.map((error, index) => (
            <TableRow key={index}>
              <TableCell className="text-sm">
                {format(new Date(error.timestamp), 'HH:mm:ss')}
              </TableCell>
              <TableCell className="font-mono text-xs">
                <Badge variant="outline" className="mr-2">
                  {error.method}
                </Badge>
                {error.endpoint}
              </TableCell>
              <TableCell>
                <Badge variant="destructive">{error.statusCode}</Badge>
              </TableCell>
              <TableCell className="max-w-xs truncate text-sm">
                {error.errorMessage}
              </TableCell>
              <TableCell className="text-sm">{error.latency}ms</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function APIUsageDashboard() {
  const [period, setPeriod] = useState<UsagePeriod>('24h');

  const {
    metrics,
    topEndpoints,
    recentErrors,
    rateLimit,
    isLoading,
    exportUsageData,
    isExporting,
    refetch,
  } = useAPIUsage({ period });

  const { formatNumber, formatLatency } = useUsageFormatting();

  // Chart colors
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  // Prepare chart data
  const requestsOverTime = metrics?.requestsOverTime.map((item) => ({
    time: format(new Date(item.timestamp), 'HH:mm'),
    requests: item.value,
  })) || [];

  const statusCodeData = metrics
    ? Object.entries(metrics.requestsByStatusCode).map(([code, count]) => ({
        name: code,
        value: count,
      }))
    : [];

  const methodData = metrics
    ? Object.entries(metrics.requestsByMethod).map(([method, count]) => ({
        name: method,
        value: count,
      }))
    : [];

  const handleExport = (format: 'json' | 'csv' | 'xlsx') => {
    exportUsageData(format);
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Loading usage data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Activity className="h-6 w-6" />
            <h1 className="text-3xl font-bold">API Usage Dashboard</h1>
          </div>
          <p className="text-muted-foreground">
            Monitor your API usage, performance metrics, and rate limits
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as UsagePeriod)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24 Hours</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="90d">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport('csv')}
            disabled={isExporting}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Requests"
          value={formatNumber(metrics?.totalRequests || 0)}
          icon={Activity}
        />
        <StatCard
          title="Success Rate"
          value={`${(metrics?.successRate || 0).toFixed(2)}%`}
          icon={CheckCircle}
          trend={
            (metrics?.successRate || 0) >= 95
              ? 'up'
              : (metrics?.successRate || 0) >= 90
              ? 'stable'
              : 'down'
          }
        />
        <StatCard
          title="Avg Latency"
          value={formatLatency(metrics?.averageLatency || 0)}
          icon={Clock}
        />
        <StatCard
          title="Error Rate"
          value={`${(metrics?.errorRate || 0).toFixed(2)}%`}
          icon={AlertTriangle}
          trend={
            (metrics?.errorRate || 0) < 1
              ? 'up'
              : (metrics?.errorRate || 0) < 5
              ? 'stable'
              : 'down'
          }
        />
      </div>

      {/* Rate Limits */}
      {rateLimit && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <RateLimitCard
            title="Hourly Limit"
            limit={rateLimit.hourly.limit}
            remaining={rateLimit.hourly.remaining}
            reset={new Date(rateLimit.hourly.reset)}
          />
          <RateLimitCard
            title="Daily Limit"
            limit={rateLimit.daily.limit}
            remaining={rateLimit.daily.remaining}
            reset={new Date(rateLimit.daily.reset)}
          />
          <RateLimitCard
            title="Monthly Limit"
            limit={rateLimit.monthly.limit}
            remaining={rateLimit.monthly.remaining}
            reset={new Date(rateLimit.monthly.reset)}
          />
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Requests Over Time */}
        <Card>
          <CardHeader>
            <CardTitle>Requests Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={requestsOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="requests"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Code Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Status Code Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusCodeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusCodeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Method Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Requests by Method</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={methodData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Average Latency</span>
                <span className="font-medium">
                  {formatLatency(metrics?.averageLatency || 0)}
                </span>
              </div>
              <Progress
                value={Math.min((metrics?.averageLatency || 0) / 10, 100)}
                className="h-2"
              />
            </div>
            <Separator />
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Median Latency</span>
                <span className="font-medium">
                  {formatLatency(metrics?.medianLatency || 0)}
                </span>
              </div>
              <Progress
                value={Math.min((metrics?.medianLatency || 0) / 10, 100)}
                className="h-2"
              />
            </div>
            <Separator />
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>P95 Latency</span>
                <span className="font-medium">
                  {formatLatency(metrics?.p95Latency || 0)}
                </span>
              </div>
              <Progress
                value={Math.min((metrics?.p95Latency || 0) / 10, 100)}
                className="h-2"
              />
            </div>
            <Separator />
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>P99 Latency</span>
                <span className="font-medium">
                  {formatLatency(metrics?.p99Latency || 0)}
                </span>
              </div>
              <Progress
                value={Math.min((metrics?.p99Latency || 0) / 10, 100)}
                className="h-2"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Tables */}
      <Tabs defaultValue="endpoints">
        <TabsList>
          <TabsTrigger value="endpoints">Top Endpoints</TabsTrigger>
          <TabsTrigger value="errors">Recent Errors</TabsTrigger>
        </TabsList>

        <TabsContent value="endpoints">
          <Card>
            <CardHeader>
              <CardTitle>Top Endpoints by Usage</CardTitle>
              <CardDescription>
                Most frequently accessed endpoints in the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topEndpoints.length > 0 ? (
                <EndpointUsageTable endpoints={topEndpoints} />
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No endpoint data available
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="errors">
          <Card>
            <CardHeader>
              <CardTitle>Recent Errors</CardTitle>
              <CardDescription>Latest API errors and failures</CardDescription>
            </CardHeader>
            <CardContent>
              {recentErrors.length > 0 ? (
                <RecentErrorsTable errors={recentErrors} />
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                  <p>No errors in the selected period</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
