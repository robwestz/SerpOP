/**
 * GSC Query Analyzer Component
 *
 * Deep dive analysis tool for individual search queries.
 * Provides insights into query performance, intent, trends, and competition.
 *
 * Features:
 * - Query search and selection
 * - Detailed metrics display
 * - Intent classification (informational, navigational, commercial, transactional)
 * - Performance trend chart
 * - Related queries discovery
 * - Ranking pages breakdown
 * - Competitor insights
 * - Export functionality
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { gscApiService } from '../../services/gsc-api.service';
import { gscKeys } from '../../hooks/use-gsc-connection';
import { useGSCTopQueries } from '../../hooks/use-gsc-performance';
import type { GSCQueryAnalyzerProps, GSCQueryAnalysis } from '../../types';
import { GSC_DATE_PRESETS } from '../../types';
import { toast } from '@/components/ui/use-toast';
import {
  Search,
  TrendingUp,
  TrendingDown,
  MousePointerClick,
  Eye,
  Hash,
  Loader2,
  Info,
  ShoppingCart,
  Navigation,
  FileText,
  Link,
  BarChart3,
  Users,
  Calendar,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

type IntentType = 'informational' | 'navigational' | 'commercial' | 'transactional';

interface QuerySearchState {
  searchTerm: string;
  selectedQuery: string | null;
  datePreset: keyof typeof GSC_DATE_PRESETS;
}

// ============================================================================
// Main Component
// ============================================================================

export default function GSCQueryAnalyzer({
  connectionId,
  query: initialQuery,
  onQuerySelect,
}: GSCQueryAnalyzerProps) {
  // State
  const [queryState, setQueryState] = useState<QuerySearchState>({
    searchTerm: initialQuery || '',
    selectedQuery: initialQuery || null,
    datePreset: 'last_28_days',
  });

  // Calculate date range
  const dateRange = calculateDateRange(queryState.datePreset);

  // Queries
  const topQueriesQuery = useGSCTopQueries(connectionId, dateRange, {
    limit: 100,
    enabled: !queryState.selectedQuery,
  });

  const queryAnalysisQuery = useQuery({
    queryKey: [
      ...gscKeys.performance(connectionId || ''),
      'query-analysis',
      queryState.selectedQuery,
      dateRange,
    ],
    queryFn: () => {
      if (!connectionId || !queryState.selectedQuery) {
        throw new Error('Connection ID and query are required');
      }
      return gscApiService.analyzeQuery(connectionId, queryState.selectedQuery, dateRange);
    },
    enabled: !!connectionId && !!queryState.selectedQuery,
    staleTime: 5 * 60 * 1000,
  });

  // Update selected query when initial query changes
  useEffect(() => {
    if (initialQuery && initialQuery !== queryState.selectedQuery) {
      setQueryState((prev) => ({ ...prev, selectedQuery: initialQuery, searchTerm: initialQuery }));
    }
  }, [initialQuery]);

  // ============================================================================
  // Event Handlers
  // ============================================================================

  const handleQuerySelect = (query: string) => {
    setQueryState((prev) => ({ ...prev, selectedQuery: query, searchTerm: query }));
    onQuerySelect?.(query);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryState.searchTerm.trim()) {
      handleQuerySelect(queryState.searchTerm.trim());
    }
  };

  const handleClearQuery = () => {
    setQueryState((prev) => ({ ...prev, selectedQuery: null, searchTerm: '' }));
    onQuerySelect?.('');
  };

  // ============================================================================
  // Render Functions
  // ============================================================================

  const renderQuerySearch = () => (
    <Card>
      <CardHeader>
        <CardTitle>Search Query</CardTitle>
        <CardDescription>Enter a query to analyze or select from top queries</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Form */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            type="text"
            placeholder="Enter search query..."
            value={queryState.searchTerm}
            onChange={(e) =>
              setQueryState((prev) => ({ ...prev, searchTerm: e.target.value }))
            }
            className="flex-1"
          />
          <Button type="submit" disabled={!queryState.searchTerm.trim()}>
            <Search className="h-4 w-4 mr-2" />
            Analyze
          </Button>
        </form>

        {/* Date Range Selector */}
        <div className="flex items-center gap-2">
          <Label className="text-sm">Date Range:</Label>
          <Select
            value={queryState.datePreset}
            onValueChange={(value) =>
              setQueryState((prev) => ({
                ...prev,
                datePreset: value as keyof typeof GSC_DATE_PRESETS,
              }))
            }
          >
            <SelectTrigger className="w-[180px]">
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
        </div>

        {/* Top Queries Suggestions */}
        {!queryState.selectedQuery && topQueriesQuery.data && (
          <div className="space-y-2">
            <Label className="text-sm">Top Queries:</Label>
            <div className="flex flex-wrap gap-2">
              {topQueriesQuery.data.slice(0, 10).map((query, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuerySelect(query.query)}
                  className="text-xs"
                >
                  {query.query}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Clear Selection */}
        {queryState.selectedQuery && (
          <Button variant="outline" onClick={handleClearQuery} className="w-full">
            Clear Selection
          </Button>
        )}
      </CardContent>
    </Card>
  );

  const renderQueryMetrics = (analysis: GSCQueryAnalysis) => {
    const metrics = [
      {
        label: 'Total Clicks',
        value: analysis.metrics.totalClicks.toLocaleString(),
        change: analysis.metrics.changeFromPrevious.clicks,
        icon: MousePointerClick,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      {
        label: 'Total Impressions',
        value: analysis.metrics.totalImpressions.toLocaleString(),
        change: analysis.metrics.changeFromPrevious.impressions,
        icon: Eye,
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
      },
      {
        label: 'Average CTR',
        value: `${(analysis.metrics.averageCTR * 100).toFixed(2)}%`,
        change: analysis.metrics.changeFromPrevious.ctr * 100,
        icon: TrendingUp,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      {
        label: 'Average Position',
        value: analysis.metrics.averagePosition.toFixed(1),
        change: -analysis.metrics.changeFromPrevious.position,
        icon: Hash,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
        invertChange: true,
      },
    ];

    return (
      <div className="space-y-4">
        {/* Query Header */}
        <Card className="border-l-4 border-l-primary">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-xl font-mono">{analysis.query}</CardTitle>
                <div className="flex items-center gap-2 mt-2">
                  {renderIntentBadge(analysis.intent)}
                  {analysis.seasonality?.isSeasonalQuery && (
                    <Badge variant="secondary">
                      <Calendar className="h-3 w-3 mr-1" />
                      Seasonal
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => (
            <Card key={metric.label}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-lg ${metric.bgColor}`}>
                    <metric.icon className={`h-5 w-5 ${metric.color}`} />
                  </div>
                  {renderChangeIndicator(metric.change, metric.invertChange)}
                </div>
                <div className="mt-4">
                  <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
                  <p className="text-2xl font-bold mt-1">{metric.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderIntentBadge = (intent: IntentType) => {
    const intentConfig = {
      informational: { icon: Info, label: 'Informational', color: 'bg-blue-100 text-blue-800' },
      navigational: { icon: Navigation, label: 'Navigational', color: 'bg-purple-100 text-purple-800' },
      commercial: { icon: BarChart3, label: 'Commercial', color: 'bg-green-100 text-green-800' },
      transactional: { icon: ShoppingCart, label: 'Transactional', color: 'bg-orange-100 text-orange-800' },
    };

    const config = intentConfig[intent];
    const Icon = config.icon;

    return (
      <Badge variant="secondary" className={config.color}>
        <Icon className="h-3 w-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const renderChangeIndicator = (change: number, invert: boolean = false) => {
    const isPositive = invert ? change < 0 : change > 0;
    const isNeutral = Math.abs(change) < 0.1;

    if (isNeutral) {
      return <Badge variant="secondary">0%</Badge>;
    }

    return (
      <Badge variant={isPositive ? 'default' : 'destructive'} className="gap-1">
        {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {Math.abs(change).toFixed(1)}%
      </Badge>
    );
  };

  const renderTrendChart = (analysis: GSCQueryAnalysis) => {
    if (!analysis.trends || analysis.trends.length === 0) return null;

    const chartData = analysis.trends.map((trend) => ({
      date: new Date(trend.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      clicks: trend.clicks,
      impressions: trend.impressions,
      ctr: trend.ctr * 100,
      position: trend.position,
    }));

    return (
      <Card>
        <CardHeader>
          <CardTitle>Performance Trend</CardTitle>
          <CardDescription>Daily performance for this query</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="clicks">
            <TabsList>
              <TabsTrigger value="clicks">Clicks</TabsTrigger>
              <TabsTrigger value="impressions">Impressions</TabsTrigger>
              <TabsTrigger value="ctr">CTR</TabsTrigger>
              <TabsTrigger value="position">Position</TabsTrigger>
            </TabsList>

            {['clicks', 'impressions', 'ctr', 'position'].map((metric) => (
              <TabsContent key={metric} value={metric}>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id={`color${metric}`} x1="0" y1="0" x2="0" y2="1">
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
                      reversed={metric === 'position'}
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
                      dataKey={metric}
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill={`url(#color${metric})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    );
  };

  const renderRelatedQueries = (analysis: GSCQueryAnalysis) => {
    if (!analysis.relatedQueries || analysis.relatedQueries.length === 0) {
      return null;
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Related Queries</CardTitle>
          <CardDescription>Similar queries with high semantic similarity</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Query</TableHead>
                <TableHead className="text-right">Similarity</TableHead>
                <TableHead className="text-right">Clicks</TableHead>
                <TableHead className="text-right">Impressions</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.relatedQueries.slice(0, 10).map((relatedQuery, index) => (
                <TableRow key={index}>
                  <TableCell className="font-mono text-sm">{relatedQuery.query}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">
                      {(relatedQuery.similarity * 100).toFixed(0)}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {relatedQuery.clicks.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {relatedQuery.impressions.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleQuerySelect(relatedQuery.query)}
                    >
                      Analyze
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  const renderRankingPages = (analysis: GSCQueryAnalysis) => {
    if (!analysis.rankingPages || analysis.rankingPages.length === 0) {
      return null;
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Ranking Pages</CardTitle>
          <CardDescription>Pages ranking for this query</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>URL</TableHead>
                <TableHead className="text-right">Position</TableHead>
                <TableHead className="text-right">Clicks</TableHead>
                <TableHead className="text-right">Impressions</TableHead>
                <TableHead className="text-right">CTR</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.rankingPages.map((page, index) => (
                <TableRow key={index}>
                  <TableCell className="max-w-md">
                    <a
                      href={page.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm flex items-center gap-1"
                    >
                      <Link className="h-3 w-3" />
                      <span className="truncate">{page.url}</span>
                    </a>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={page.position <= 3 ? 'default' : 'secondary'}>
                      {page.position.toFixed(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">{page.clicks.toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    {page.impressions.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {(page.ctr * 100).toFixed(2)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  const renderCompetitorInsights = (analysis: GSCQueryAnalysis) => {
    if (!analysis.competitors || analysis.competitors.length === 0) {
      return null;
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Competitor Insights</CardTitle>
          <CardDescription>Domains competing for this query</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Domain</TableHead>
                <TableHead className="text-right">Est. Position</TableHead>
                <TableHead className="text-right">Est. Traffic</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.competitors.map((competitor, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      {competitor.domain}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">#{competitor.estimatedPosition}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {competitor.estimatedTraffic.toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
      <div>
        <h2 className="text-2xl font-bold">Query Analyzer</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Deep dive into individual query performance and insights
        </p>
      </div>

      {/* Query Search */}
      {renderQuerySearch()}

      {/* Loading State */}
      {queryAnalysisQuery.isLoading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Analysis Results */}
      {queryAnalysisQuery.data && (
        <div className="space-y-6">
          {/* Metrics */}
          {renderQueryMetrics(queryAnalysisQuery.data)}

          {/* Trend Chart */}
          {renderTrendChart(queryAnalysisQuery.data)}

          {/* Tables in Tabs */}
          <Tabs defaultValue="pages" className="w-full">
            <TabsList>
              <TabsTrigger value="pages">Ranking Pages</TabsTrigger>
              <TabsTrigger value="related">Related Queries</TabsTrigger>
              {queryAnalysisQuery.data.competitors &&
                queryAnalysisQuery.data.competitors.length > 0 && (
                  <TabsTrigger value="competitors">Competitors</TabsTrigger>
                )}
            </TabsList>

            <TabsContent value="pages" className="mt-6">
              {renderRankingPages(queryAnalysisQuery.data)}
            </TabsContent>

            <TabsContent value="related" className="mt-6">
              {renderRelatedQueries(queryAnalysisQuery.data)}
            </TabsContent>

            {queryAnalysisQuery.data.competitors &&
              queryAnalysisQuery.data.competitors.length > 0 && (
                <TabsContent value="competitors" className="mt-6">
                  {renderCompetitorInsights(queryAnalysisQuery.data)}
                </TabsContent>
              )}
          </Tabs>
        </div>
      )}

      {/* Error State */}
      {queryAnalysisQuery.isError && queryState.selectedQuery && (
        <Card>
          <CardContent className="p-8">
            <div className="flex items-center gap-3 text-destructive">
              <Info className="h-6 w-6" />
              <div>
                <p className="font-medium">Failed to load query analysis</p>
                <p className="text-sm text-muted-foreground">
                  {queryAnalysisQuery.error?.message || 'Unknown error'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Query Selected */}
      {!queryState.selectedQuery && !queryAnalysisQuery.isLoading && (
        <Card>
          <CardContent className="p-12 text-center">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium">No query selected</p>
            <p className="text-sm text-muted-foreground mt-1">
              Enter a search query above or select from top queries to analyze
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function calculateDateRange(preset: keyof typeof GSC_DATE_PRESETS): {
  start: string;
  end: string;
} {
  const end = new Date();
  const start = new Date();

  const daysMap: Record<keyof typeof GSC_DATE_PRESETS, number> = {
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
