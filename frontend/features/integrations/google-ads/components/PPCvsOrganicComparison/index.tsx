/**
 * PPCvsOrganicComparison Component
 *
 * Comprehensive comparison dashboard for PPC (Google Ads) vs Organic (GSC) performance
 * Features:
 * - Side-by-side keyword comparison
 * - Cannibalization detection
 * - ROI optimization recommendations
 * - Interactive charts and visualizations
 * - Export functionality
 * - Actionable insights
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Target,
  Download,
  Filter,
  Search,
  ArrowRight,
  Info,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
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
import { Separator } from '@/components/ui/separator';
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
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';
import { usePPCOrganicComparison, usePPCOrganicAnalytics } from '../../hooks/use-ppc-organic-comparison';
import type { PPCvsOrganicComparisonProps, PPCOrganicComparison } from '../../types';

const COLORS = {
  ppc: '#3b82f6',
  organic: '#10b981',
  cannibalization: '#ef4444',
  neutral: '#6b7280',
};

export default function PPCvsOrganicComparisonComponent({
  connectionId,
  gscConnectionId,
  dateRange,
  keywords,
  autoRefresh = false,
}: PPCvsOrganicComparisonProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'cannibalization' | 'cost' | 'clicks'>('cannibalization');
  const [filterType, setFilterType] = useState<'all' | 'high_cannibalization' | 'opportunities'>('all');

  // Fetch comparison data
  const {
    comparisons,
    aggregatedMetrics,
    highCannibalizationKeywords,
    pausePPCCandidates,
    organicImprovementCandidates,
    potentialSavings,
    isLoading,
    error,
    exportData,
  } = usePPCOrganicComparison(connectionId, gscConnectionId, keywords, dateRange);

  // Fetch advanced analytics
  const {
    cannibalizationSegments,
    efficiencyMetrics,
    optimizationOpportunities,
  } = usePPCOrganicAnalytics(connectionId, gscConnectionId, dateRange);

  // Filter and sort comparisons
  const filteredComparisons = useMemo(() => {
    let filtered = comparisons;

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter((c) =>
        c.keyword.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply type filter
    if (filterType === 'high_cannibalization') {
      filtered = filtered.filter((c) => c.combined.cannibalizationScore > 70);
    } else if (filterType === 'opportunities') {
      filtered = filtered.filter((c) =>
        c.recommendations.some((r) => r.priority === 'high')
      );
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'cannibalization':
          return b.combined.cannibalizationScore - a.combined.cannibalizationScore;
        case 'cost':
          return b.ppcData.cost - a.ppcData.cost;
        case 'clicks':
          return b.combined.totalClicks - a.combined.totalClicks;
        default:
          return 0;
      }
    });

    return filtered;
  }, [comparisons, searchQuery, filterType, sortBy]);

  // Selected keyword data
  const selectedComparison = useMemo(() => {
    if (!selectedKeyword) return null;
    return comparisons.find((c) => c.keyword === selectedKeyword);
  }, [selectedKeyword, comparisons]);

  // Chart data
  const clickDistributionData = useMemo(() => {
    if (!aggregatedMetrics) return [];
    return [
      { name: 'PPC', value: aggregatedMetrics.totalPPCClicks, color: COLORS.ppc },
      { name: 'Organic', value: aggregatedMetrics.totalOrganicClicks, color: COLORS.organic },
    ];
  }, [aggregatedMetrics]);

  const cannibalizationDistributionData = useMemo(() => {
    if (!cannibalizationSegments) return [];
    return [
      { name: 'Low (<40)', value: cannibalizationSegments.low.length, color: COLORS.organic },
      { name: 'Medium (40-70)', value: cannibalizationSegments.medium.length, color: '#f59e0b' },
      { name: 'High (>70)', value: cannibalizationSegments.high.length, color: COLORS.cannibalization },
    ];
  }, [cannibalizationSegments]);

  const topKeywordsBySpendData = useMemo(() => {
    return filteredComparisons
      .slice(0, 10)
      .map((c) => ({
        keyword: c.keyword.length > 20 ? c.keyword.substring(0, 20) + '...' : c.keyword,
        ppcCost: c.ppcData.cost,
        organicValue: c.organicData.clicks * (c.ppcData.averageCpc || 0),
        cannibalization: c.combined.cannibalizationScore,
      }));
  }, [filteredComparisons]);

  // Handle export
  const handleExport = async (format: 'csv' | 'excel') => {
    try {
      await exportData(format);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  // Render loading state
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading comparison data...</p>
        </CardContent>
      </Card>
    );
  }

  // Render error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  // Render empty state
  if (!comparisons.length) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Info className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
          <p className="text-muted-foreground">
            Connect both Google Ads and Google Search Console to see PPC vs Organic comparisons.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with metrics overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Clicks</CardDescription>
            <CardTitle className="text-2xl">{aggregatedMetrics?.totalClicks.toLocaleString()}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                PPC: {aggregatedMetrics?.ppcPercentage.toFixed(1)}%
              </Badge>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Organic: {aggregatedMetrics?.organicPercentage.toFixed(1)}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>PPC Spend</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(aggregatedMetrics?.totalCost || 0)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-1 text-sm text-green-600">
              <TrendingUp className="h-4 w-4" />
              <span>ROI: {aggregatedMetrics?.roi.toFixed(1)}%</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Avg Cannibalization</CardDescription>
            <CardTitle className="text-2xl">
              {aggregatedMetrics?.avgCannibalizationScore.toFixed(0)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Progress value={aggregatedMetrics?.avgCannibalizationScore} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {aggregatedMetrics?.highCannibalizationCount} keywords need attention
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Potential Savings</CardDescription>
            <CardTitle className="text-2xl text-green-600">
              {formatCurrency(Math.abs(potentialSavings))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              By optimizing {pausePPCCandidates.length} keywords
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main content */}
      <Tabs defaultValue="overview" className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="keywords">Keywords</TabsTrigger>
            <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
          </TabsList>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
              <Download className="h-4 w-4 mr-2" />
              CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('excel')}>
              <Download className="h-4 w-4 mr-2" />
              Excel
            </Button>
          </div>
        </div>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Click Distribution Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Traffic Distribution</CardTitle>
                <CardDescription>PPC vs Organic clicks breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={clickDistributionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value, percent }) =>
                        `${name}: ${value.toLocaleString()} (${(percent * 100).toFixed(0)}%)`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {clickDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Cannibalization Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Cannibalization Analysis</CardTitle>
                <CardDescription>Keyword distribution by cannibalization level</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={cannibalizationDistributionData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#8884d8">
                      {cannibalizationDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Top Keywords by Spend */}
          <Card>
            <CardHeader>
              <CardTitle>Top Keywords by Spend</CardTitle>
              <CardDescription>Highest spending keywords with cannibalization indicators</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={topKeywordsBySpendData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="keyword" type="category" width={150} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                  <Bar dataKey="ppcCost" fill={COLORS.ppc} name="PPC Cost" />
                  <Bar dataKey="organicValue" fill={COLORS.organic} name="Organic Value" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Efficiency Metrics */}
          {efficiencyMetrics && (
            <Card>
              <CardHeader>
                <CardTitle>Efficiency Metrics</CardTitle>
                <CardDescription>Overall performance indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Cost per Click</p>
                    <p className="text-2xl font-semibold">{formatCurrency(efficiencyMetrics.costPerClick)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Revenue per Click</p>
                    <p className="text-2xl font-semibold">{formatCurrency(efficiencyMetrics.revenuePerClick)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Organic Value</p>
                    <p className="text-2xl font-semibold">{formatCurrency(efficiencyMetrics.organicTrafficValue)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Blended ROI</p>
                    <p className="text-2xl font-semibold text-green-600">
                      {efficiencyMetrics.blendedROI.toFixed(1)}%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="keywords" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search keywords..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Keywords</SelectItem>
                    <SelectItem value="high_cannibalization">High Cannibalization</SelectItem>
                    <SelectItem value="opportunities">Opportunities</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cannibalization">Cannibalization</SelectItem>
                    <SelectItem value="cost">Cost</SelectItem>
                    <SelectItem value="clicks">Clicks</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Keywords Table */}
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Keyword</TableHead>
                  <TableHead className="text-right">PPC Clicks</TableHead>
                  <TableHead className="text-right">Organic Clicks</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead className="text-right">Cannibalization</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredComparisons.map((comparison) => (
                  <TableRow key={comparison.keyword}>
                    <TableCell className="font-medium">{comparison.keyword}</TableCell>
                    <TableCell className="text-right">{comparison.ppcData.clicks}</TableCell>
                    <TableCell className="text-right">{comparison.organicData.clicks}</TableCell>
                    <TableCell className="text-right">{formatCurrency(comparison.ppcData.cost)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Progress
                          value={comparison.combined.cannibalizationScore}
                          className="w-16 h-2"
                        />
                        <span className="text-sm">{comparison.combined.cannibalizationScore.toFixed(0)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedKeyword(comparison.keyword)}
                      >
                        View
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="opportunities" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Optimization Opportunities</CardTitle>
              <CardDescription>
                Top recommendations for improving PPC and organic performance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {optimizationOpportunities.map((opp, index) => (
                <div key={opp.keyword} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">#{index + 1}</Badge>
                        <h4 className="font-semibold">{opp.keyword}</h4>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>Current Cost: {formatCurrency(opp.currentCost)}</span>
                        <span>Cannibalization: {opp.cannibalizationScore.toFixed(0)}</span>
                      </div>
                    </div>
                    <Badge
                      variant={opp.estimatedImpact > 100 ? 'default' : 'secondary'}
                      className="shrink-0"
                    >
                      Est. Impact: {formatCurrency(opp.estimatedImpact)}
                    </Badge>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    {opp.recommendations.map((rec, i) => (
                      <div key={i} className="flex items-start gap-3 text-sm">
                        <Lightbulb className="h-4 w-4 text-yellow-500 mt-0.5 shrink-0" />
                        <div className="flex-1">
                          <p className="font-medium">{rec.title}</p>
                          <p className="text-muted-foreground">{rec.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
