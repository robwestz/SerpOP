/**
 * User Journey Visualizer Component
 *
 * Interactive visualization of user journeys through your website including:
 * - Sankey diagram for journey flow
 * - Path analysis and exploration
 * - Drop-off point identification
 * - Entry/exit page analysis
 * - Journey filtering and segmentation
 */

'use client';

import React, { useState, useMemo } from 'react';
import { useGA4Journeys } from '../../hooks/use-ga4-journeys';
import type { UserJourneyVisualizerProps, GA4Filter, GA4DateRange } from '../../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Sankey,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  ArrowRight,
  TrendingDown,
  LogIn,
  LogOut,
  Users,
  MousePointer,
  Filter,
  Download,
  RefreshCw,
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from 'lucide-react';

const COLORS = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444',
  '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1',
];

interface PathNodeProps {
  path: string[];
  count: number;
  percentage: number;
  conversionRate: number;
  isExpanded: boolean;
  onToggle: () => void;
}

function PathNode({ path, count, percentage, conversionRate, isExpanded, onToggle }: PathNodeProps) {
  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={onToggle}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant={conversionRate > 0.05 ? 'default' : 'secondary'}>
              {count.toLocaleString()} sessions
            </Badge>
            <Badge variant="outline">{(percentage * 100).toFixed(1)}%</Badge>
            {conversionRate > 0 && (
              <Badge variant="default" className="bg-green-500">
                {(conversionRate * 100).toFixed(1)}% CVR
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm">
            {path.map((page, index) => (
              <React.Fragment key={index}>
                {index > 0 && <ArrowRight className="w-4 h-4 text-muted-foreground" />}
                <span className={index === 0 ? 'font-medium text-primary' : 'text-muted-foreground'}>
                  {page.length > 30 ? `${page.substring(0, 30)}...` : page}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
      {isExpanded && (
        <div className="mt-3 pt-3 border-t grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Avg Duration</p>
            <p className="font-medium">3m 24s</p>
          </div>
          <div>
            <p className="text-muted-foreground">Bounce Rate</p>
            <p className="font-medium">24.5%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Revenue</p>
            <p className="font-medium">$1,240</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function UserJourneyVisualizer({
  connectionId,
  dateRange: initialDateRange,
  filters: initialFilters = [],
  maxPathLength = 5,
  minSessionCount = 10,
}: UserJourneyVisualizerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'sankey' | 'paths' | 'dropoff'>('sankey');

  const {
    journeys,
    pathAnalysis,
    sankeyData,
    isLoading,
    refetch,
    setFilters,
    setDateRange,
  } = useGA4Journeys(connectionId, initialDateRange, initialFilters);

  // Filter paths based on search query
  const filteredPaths = useMemo(() => {
    if (!pathAnalysis) return [];

    let paths = pathAnalysis.paths;

    // Filter by search query
    if (searchQuery) {
      paths = paths.filter(path =>
        path.sequence.some(page =>
          page.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }

    // Filter by minimum session count
    paths = paths.filter(path => path.count >= minSessionCount);

    // Limit path length
    paths = paths.filter(path => path.sequence.length <= maxPathLength);

    return paths;
  }, [pathAnalysis, searchQuery, minSessionCount, maxPathLength]);

  const togglePathExpansion = (pathId: string) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(pathId)) {
      newExpanded.delete(pathId);
    } else {
      newExpanded.add(pathId);
    }
    setExpandedPaths(newExpanded);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-96">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading user journey data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">User Journey Analysis</h2>
          <p className="text-muted-foreground">Visualize how users navigate through your website</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Sessions</p>
                <p className="text-2xl font-bold mt-1">{pathAnalysis?.totalSessions.toLocaleString()}</p>
              </div>
              <Users className="w-8 h-8 text-primary opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Path Length</p>
                <p className="text-2xl font-bold mt-1">{pathAnalysis?.averagePathLength.toFixed(1)}</p>
              </div>
              <MousePointer className="w-8 h-8 text-primary opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Entry Points</p>
                <p className="text-2xl font-bold mt-1">{pathAnalysis?.commonEntryPages.length || 0}</p>
              </div>
              <LogIn className="w-8 h-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Drop-off Points</p>
                <p className="text-2xl font-bold mt-1">{pathAnalysis?.dropOffPoints.length || 0}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Visualization */}
      <Tabs value={viewMode} onValueChange={(value: any) => setViewMode(value)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="sankey">Flow Diagram</TabsTrigger>
          <TabsTrigger value="paths">Path Analysis</TabsTrigger>
          <TabsTrigger value="dropoff">Drop-off Analysis</TabsTrigger>
        </TabsList>

        {/* Sankey Diagram */}
        <TabsContent value="sankey">
          <Card>
            <CardHeader>
              <CardTitle>User Flow Visualization</CardTitle>
              <CardDescription>
                Interactive Sankey diagram showing how users move through your site
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sankeyData ? (
                <div className="w-full" style={{ height: '600px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <Sankey
                      data={sankeyData}
                      nodeWidth={10}
                      nodePadding={60}
                      linkCurvature={0.5}
                      iterations={32}
                    >
                      <Tooltip
                        content={({ payload }: any) => {
                          if (!payload?.[0]) return null;
                          const data = payload[0].payload;
                          return (
                            <div className="bg-background border rounded-lg shadow-lg p-3">
                              <p className="font-medium">{data.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {data.value?.toLocaleString()} sessions
                              </p>
                              {data.percentage && (
                                <p className="text-sm text-muted-foreground">
                                  {(data.percentage * 100).toFixed(1)}% of total
                                </p>
                              )}
                            </div>
                          );
                        }}
                      />
                    </Sankey>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex items-center justify-center h-96 text-muted-foreground">
                  No flow data available
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Path Analysis */}
        <TabsContent value="paths" className="space-y-4">
          {/* Search and Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search paths by page..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select defaultValue="all">
                  <SelectTrigger className="w-[180px]">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Paths</SelectItem>
                    <SelectItem value="converted">Converted Only</SelectItem>
                    <SelectItem value="abandoned">Abandoned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Path List */}
          <Card>
            <CardHeader>
              <CardTitle>Common User Paths</CardTitle>
              <CardDescription>
                Most frequent navigation patterns ({filteredPaths.length} paths found)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {filteredPaths.slice(0, 20).map((path) => (
                  <PathNode
                    key={path.id}
                    path={path.sequence}
                    count={path.count}
                    percentage={path.percentage}
                    conversionRate={path.conversionRate}
                    isExpanded={expandedPaths.has(path.id)}
                    onToggle={() => togglePathExpansion(path.id)}
                  />
                ))}
                {filteredPaths.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No paths found matching your criteria</p>
                    <p className="text-sm">Try adjusting your search or filters</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Drop-off Analysis */}
        <TabsContent value="dropoff" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Entry Pages */}
            <Card>
              <CardHeader>
                <CardTitle>Top Entry Pages</CardTitle>
                <CardDescription>Where users start their journey</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pathAnalysis?.commonEntryPages.slice(0, 10).map((entry, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0">
                          <LogIn className="w-4 h-4 text-green-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{entry.page}</p>
                          <p className="text-sm text-muted-foreground">
                            {entry.count.toLocaleString()} entries ({(entry.percentage * 100).toFixed(1)}%)
                          </p>
                        </div>
                      </div>
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Exit Pages */}
            <Card>
              <CardHeader>
                <CardTitle>Top Exit Pages</CardTitle>
                <CardDescription>Where users leave your site</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pathAnalysis?.commonExitPages.slice(0, 10).map((exit, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center flex-shrink-0">
                          <LogOut className="w-4 h-4 text-orange-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{exit.page}</p>
                          <p className="text-sm text-muted-foreground">
                            {exit.count.toLocaleString()} exits ({(exit.percentage * 100).toFixed(1)}%)
                          </p>
                        </div>
                      </div>
                      <XCircle className="w-5 h-5 text-orange-500 flex-shrink-0" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Drop-off Points */}
          <Card>
            <CardHeader>
              <CardTitle>Critical Drop-off Points</CardTitle>
              <CardDescription>Pages with highest abandonment rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pathAnalysis?.dropOffPoints.map((dropoff, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 border rounded-lg border-red-200 bg-red-50/50"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 text-red-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{dropoff.page}</p>
                        <p className="text-sm text-muted-foreground">
                          {dropoff.count.toLocaleString()} users dropped off
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-red-500">
                        {(dropoff.dropOffRate * 100).toFixed(1)}%
                      </p>
                      <p className="text-xs text-muted-foreground">Drop-off Rate</p>
                    </div>
                  </div>
                ))}
                {(!pathAnalysis?.dropOffPoints || pathAnalysis.dropOffPoints.length === 0) && (
                  <div className="text-center py-12 text-muted-foreground">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500 opacity-50" />
                    <p>No significant drop-off points detected</p>
                    <p className="text-sm">Your user journeys are flowing smoothly!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Journey Details Modal/Panel could go here */}
    </div>
  );
}
