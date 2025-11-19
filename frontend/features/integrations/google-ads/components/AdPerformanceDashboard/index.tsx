/**
 * AdPerformanceDashboard Component
 *
 * Comprehensive dashboard for Google Ads campaign performance
 * Features:
 * - Campaign overview with key metrics
 * - Performance trends and charts
 * - Ad group and keyword insights
 * - Quality score monitoring
 * - Budget utilization tracking
 * - Conversion tracking
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  MousePointerClick,
  Eye,
  Target,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useGoogleAdsCampaigns, useGoogleAdsAllKeywords } from '../../hooks/use-google-ads-campaigns';
import type { AdPerformanceDashboardProps, GoogleAdsCampaign } from '../../types';

const CHART_COLORS = {
  primary: '#3b82f6',
  secondary: '#10b981',
  tertiary: '#f59e0b',
  quaternary: '#8b5cf6',
  danger: '#ef4444',
};

export default function AdPerformanceDashboard({
  connectionId,
  campaignIds,
  dateRange,
  comparisonEnabled = false,
  refreshInterval,
}: AdPerformanceDashboardProps) {
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<'clicks' | 'conversions' | 'cost'>('clicks');

  // Fetch campaigns
  const { campaigns, isLoading, error, refetch } = useGoogleAdsCampaigns(
    connectionId,
    campaignIds ? [{ field: 'id', operator: 'in', value: campaignIds }] : undefined,
    dateRange
  );

  // Fetch all keywords for quality score analysis
  const {
    keywords,
    lowQualityKeywords,
    highPerformingKeywords,
    isLoading: keywordsLoading,
  } = useGoogleAdsAllKeywords(connectionId, undefined, dateRange);

  // Calculate aggregate metrics
  const aggregateMetrics = useMemo(() => {
    if (!campaigns.length) return null;

    const totals = campaigns.reduce(
      (acc, campaign) => ({
        impressions: acc.impressions + campaign.metrics.impressions,
        clicks: acc.clicks + campaign.metrics.clicks,
        cost: acc.cost + campaign.metrics.cost,
        conversions: acc.conversions + campaign.metrics.conversions,
        conversionValue: acc.conversionValue + campaign.metrics.conversionValue,
      }),
      { impressions: 0, clicks: 0, cost: 0, conversions: 0, conversionValue: 0 }
    );

    return {
      ...totals,
      ctr: totals.clicks / totals.impressions,
      averageCpc: totals.cost / totals.clicks,
      costPerConversion: totals.cost / totals.conversions,
      conversionRate: totals.conversions / totals.clicks,
      roas: totals.conversionValue / totals.cost,
    };
  }, [campaigns]);

  // Group campaigns by status
  const campaignsByStatus = useMemo(() => {
    return {
      enabled: campaigns.filter((c) => c.status === 'enabled'),
      paused: campaigns.filter((c) => c.status === 'paused'),
      removed: campaigns.filter((c) => c.status === 'removed'),
    };
  }, [campaigns]);

  // Get top performing campaigns
  const topCampaigns = useMemo(() => {
    return [...campaigns]
      .sort((a, b) => b.metrics.conversions - a.metrics.conversions)
      .slice(0, 5);
  }, [campaigns]);

  // Get campaigns needing attention
  const campaignsNeedingAttention = useMemo(() => {
    return campaigns.filter(
      (c) =>
        c.metrics.ctr < 0.01 ||
        c.metrics.conversionRate < 0.005 ||
        (c.budget.recommendedBudgetMicros &&
          c.budget.amountMicros < c.budget.recommendedBudgetMicros * 0.8)
    );
  }, [campaigns]);

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // Format percentage
  const formatPercent = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  // Get status badge variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'enabled':
        return 'default';
      case 'paused':
        return 'secondary';
      case 'removed':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-1/4" />
                <div className="h-8 bg-muted rounded w-1/2" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Error Loading Data</h3>
          <p className="text-muted-foreground mb-4">{error.message}</p>
          <Button onClick={() => refetch()}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  // Render empty state
  if (!campaigns.length) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Campaigns Found</h3>
          <p className="text-muted-foreground">
            Create your first campaign in Google Ads to see performance data here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Total Spend</CardDescription>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(aggregateMetrics?.cost || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg CPC: {formatCurrency(aggregateMetrics?.averageCpc || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Clicks</CardDescription>
              <MousePointerClick className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregateMetrics?.clicks.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              CTR: {formatPercent(aggregateMetrics?.ctr || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Conversions</CardDescription>
              <Target className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregateMetrics?.conversions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Rate: {formatPercent(aggregateMetrics?.conversionRate || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>ROAS</CardDescription>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {aggregateMetrics?.roas ? `${aggregateMetrics.roas.toFixed(2)}x` : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Value: {formatCurrency(aggregateMetrics?.conversionValue || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {campaignsNeedingAttention.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-600" />
              <CardTitle className="text-lg">Campaigns Needing Attention</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {campaignsNeedingAttention.slice(0, 3).map((campaign) => (
                <div key={campaign.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{campaign.name}</span>
                  <Badge variant="outline">Low Performance</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="campaigns" className="space-y-6">
        <TabsList>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="keywords">Keywords</TabsTrigger>
          <TabsTrigger value="quality">Quality Scores</TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="space-y-6">
          {/* Campaign Status Overview */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Active Campaigns</CardDescription>
                <CardTitle className="text-3xl">{campaignsByStatus.enabled.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Paused Campaigns</CardDescription>
                <CardTitle className="text-3xl">{campaignsByStatus.paused.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Total Campaigns</CardDescription>
                <CardTitle className="text-3xl">{campaigns.length}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Campaigns Table */}
          <Card>
            <CardHeader>
              <CardTitle>Campaign Performance</CardTitle>
              <CardDescription>Detailed metrics for all campaigns</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Impressions</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Conversions</TableHead>
                    <TableHead className="text-right">ROAS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell>
                        <div className="font-medium">{campaign.name}</div>
                        <div className="text-xs text-muted-foreground">{campaign.type}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(campaign.status)}>
                          {campaign.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {campaign.metrics.impressions.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {campaign.metrics.clicks.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(campaign.metrics.cost)}
                      </TableCell>
                      <TableCell className="text-right">
                        {campaign.metrics.conversions.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {campaign.metrics.roas.toFixed(2)}x
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="keywords" className="space-y-6">
          {/* Keyword Insights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Total Keywords</CardDescription>
                <CardTitle className="text-3xl">{keywords.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Low Quality Score</CardDescription>
                <CardTitle className="text-3xl text-red-600">{lowQualityKeywords.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>High Performing</CardDescription>
                <CardTitle className="text-3xl text-green-600">
                  {highPerformingKeywords.length}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Keywords requiring attention */}
          <Card>
            <CardHeader>
              <CardTitle>Keywords Needing Optimization</CardTitle>
              <CardDescription>Keywords with low quality scores (&lt;= 5)</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Keyword</TableHead>
                    <TableHead>Match Type</TableHead>
                    <TableHead className="text-right">Quality Score</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">CPC</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowQualityKeywords.slice(0, 10).map((keyword) => (
                    <TableRow key={keyword.id}>
                      <TableCell className="font-medium">{keyword.text}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{keyword.matchType}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="destructive">{keyword.qualityScore.score}/10</Badge>
                      </TableCell>
                      <TableCell className="text-right">{keyword.metrics.clicks}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(keyword.metrics.cost)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(keyword.metrics.averageCpc)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quality" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quality Score Distribution</CardTitle>
              <CardDescription>Overview of keyword quality scores</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={Object.entries(
                    keywords.reduce((acc, k) => {
                      const score = k.qualityScore.score;
                      acc[score] = (acc[score] || 0) + 1;
                      return acc;
                    }, {} as Record<number, number>)
                  )
                    .map(([score, count]) => ({ score, count }))
                    .sort((a, b) => Number(a.score) - Number(b.score))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="score" label={{ value: 'Quality Score', position: 'insideBottom', offset: -5 }} />
                  <YAxis label={{ value: 'Keywords', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill={CHART_COLORS.primary} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
