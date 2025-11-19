/**
 * GSC Index Status Monitor Component
 *
 * Monitors Google Search Console index status and coverage.
 * Displays errors, warnings, excluded pages, and crawl statistics.
 *
 * Features:
 * - Index coverage overview with charts
 * - Error list with severity levels
 * - Warning list with filtering
 * - Excluded pages breakdown
 * - Request indexing functionality
 * - Crawl stats display
 * - Auto-refresh capability
 */

'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { gscApiService } from '../../services/gsc-api.service';
import { gscKeys } from '../../hooks/use-gsc-connection';
import type { GSCIndexStatusMonitorProps, GSCIndexStatus } from '../../types';
import { toast } from '@/components/ui/use-toast';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  FileX,
  RefreshCw,
  Loader2,
  Search,
  TrendingUp,
  Clock,
  Server,
  Link,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

interface RequestIndexingState {
  urls: string;
  isSubmitting: boolean;
}

// ============================================================================
// Main Component
// ============================================================================

export default function GSCIndexStatusMonitor({
  connectionId,
  autoRefresh = false,
  showDetailedErrors = true,
}: GSCIndexStatusMonitorProps) {
  // State
  const [expandedErrors, setExpandedErrors] = useState<Set<string>>(new Set());
  const [requestIndexing, setRequestIndexing] = useState<RequestIndexingState>({
    urls: '',
    isSubmitting: false,
  });
  const [searchTerm, setSearchTerm] = useState('');

  // Queries
  const queryClient = useQueryClient();

  const indexStatusQuery = useQuery({
    queryKey: gscKeys.indexStatus(connectionId),
    queryFn: () => gscApiService.getIndexStatus(connectionId),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: autoRefresh ? 60 * 1000 : false, // 1 minute if auto-refresh enabled
  });

  const requestIndexingMutation = useMutation({
    mutationFn: (urls: string[]) => gscApiService.requestIndexing(connectionId, urls),
    onSuccess: (result) => {
      toast({
        title: 'Indexing requested',
        description: `Successfully requested indexing for ${result.success} URL(s). ${result.failed} failed.`,
      });
      setRequestIndexing({ urls: '', isSubmitting: false });
      queryClient.invalidateQueries({ queryKey: gscKeys.indexStatus(connectionId) });
    },
    onError: (error: Error) => {
      toast({
        title: 'Request failed',
        description: error.message,
        variant: 'destructive',
      });
      setRequestIndexing((prev) => ({ ...prev, isSubmitting: false }));
    },
  });

  // ============================================================================
  // Event Handlers
  // ============================================================================

  const handleRefresh = () => {
    indexStatusQuery.refetch();
  };

  const handleToggleError = (errorType: string) => {
    setExpandedErrors((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(errorType)) {
        newSet.delete(errorType);
      } else {
        newSet.add(errorType);
      }
      return newSet;
    });
  };

  const handleRequestIndexing = () => {
    const urls = requestIndexing.urls
      .split('\n')
      .map((url) => url.trim())
      .filter((url) => url.length > 0);

    if (urls.length === 0) {
      toast({
        title: 'No URLs provided',
        description: 'Please enter at least one URL to request indexing',
        variant: 'destructive',
      });
      return;
    }

    setRequestIndexing((prev) => ({ ...prev, isSubmitting: true }));
    requestIndexingMutation.mutate(urls);
  };

  // ============================================================================
  // Render Functions
  // ============================================================================

  const renderOverview = () => {
    if (!indexStatusQuery.data) return null;

    const data = indexStatusQuery.data;
    const coverageData = [
      { name: 'Indexed', value: data.totalIndexed, color: '#10b981' },
      { name: 'Errors', value: data.errors.reduce((sum, e) => sum + e.count, 0), color: '#ef4444' },
      {
        name: 'Warnings',
        value: data.warnings.reduce((sum, w) => sum + w.count, 0),
        color: '#f59e0b',
      },
      {
        name: 'Excluded',
        value: data.excluded.reduce((sum, e) => sum + e.count, 0),
        color: '#6b7280',
      },
    ];

    const stats = [
      {
        label: 'Total Indexed',
        value: data.totalIndexed.toLocaleString(),
        icon: CheckCircle2,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      {
        label: 'Valid Pages',
        value: data.validPages.toLocaleString(),
        icon: CheckCircle2,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      {
        label: 'Errors',
        value: data.errors.reduce((sum, e) => sum + e.count, 0).toLocaleString(),
        icon: XCircle,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
      },
      {
        label: 'Warnings',
        value: data.warnings.reduce((sum, w) => sum + w.count, 0).toLocaleString(),
        icon: AlertTriangle,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
      },
    ];

    return (
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Coverage Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Index Coverage</CardTitle>
            <CardDescription>Distribution of pages by index status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={coverageData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    outerRadius={80}
                    dataKey="value"
                  >
                    {coverageData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>

              <div className="space-y-3">
                {coverageData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold">{item.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Coverage Percentage */}
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Index Coverage</span>
                <span className="text-lg font-bold">{data.indexCoverage.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all"
                  style={{ width: `${data.indexCoverage}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Crawl Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Crawl Statistics</CardTitle>
            <CardDescription>Latest crawl activity and performance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Pages/Day</span>
                </div>
                <p className="text-2xl font-bold">{data.crawlStats.pagesPerDay.toLocaleString()}</p>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Server className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">KB Downloaded/Day</span>
                </div>
                <p className="text-2xl font-bold">
                  {(data.crawlStats.kbDownloadedPerDay / 1024).toFixed(1)} MB
                </p>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Avg Download Time</span>
                </div>
                <p className="text-2xl font-bold">{data.crawlStats.downloadTimeMs} ms</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between p-3 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <Link className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Robots.txt Status</span>
              </div>
              <Badge
                variant={data.crawlStats.robotsTxtStatus === 'accessible' ? 'default' : 'destructive'}
              >
                {data.crawlStats.robotsTxtStatus}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  const renderErrors = () => {
    if (!indexStatusQuery.data) return null;

    const errors = indexStatusQuery.data.errors;

    if (errors.length === 0) {
      return (
        <div className="text-center py-12">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <p className="text-lg font-medium">No errors found</p>
          <p className="text-sm text-muted-foreground">All pages are indexed successfully</p>
        </div>
      );
    }

    // Filter errors by search term
    const filteredErrors = errors.filter(
      (error) =>
        error.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        error.url.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
      <div className="space-y-4">
        {/* Search */}
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search errors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {/* Errors List */}
        <div className="space-y-2">
          {filteredErrors.map((error, index) => (
            <Card key={index} className="border-l-4 border-l-red-500">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleError(error.type)}
                        className="h-6 w-6 p-0"
                      >
                        {expandedErrors.has(error.type) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                      <CardTitle className="text-base">{error.type}</CardTitle>
                    </div>
                    <CardDescription className="mt-1 ml-8">{error.details}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive">{getSeverityLabel(error.severity)}</Badge>
                    <Badge variant="outline">{error.count} pages</Badge>
                  </div>
                </div>
              </CardHeader>

              {expandedErrors.has(error.type) && error.exampleUrls && (
                <CardContent>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Example URLs:</Label>
                    <div className="space-y-1">
                      {error.exampleUrls.slice(0, 5).map((url, urlIndex) => (
                        <div
                          key={urlIndex}
                          className="p-2 bg-muted rounded text-xs font-mono break-all"
                        >
                          {url}
                        </div>
                      ))}
                    </div>
                    {error.exampleUrls.length > 5 && (
                      <p className="text-xs text-muted-foreground">
                        And {error.exampleUrls.length - 5} more...
                      </p>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderWarnings = () => {
    if (!indexStatusQuery.data) return null;

    const warnings = indexStatusQuery.data.warnings;

    if (warnings.length === 0) {
      return (
        <div className="text-center py-12">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <p className="text-lg font-medium">No warnings</p>
          <p className="text-sm text-muted-foreground">Everything looks good!</p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {warnings.map((warning, index) => (
          <Card key={index} className="border-l-4 border-l-amber-500">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    {warning.type}
                  </CardTitle>
                  <CardDescription className="mt-1">{warning.details}</CardDescription>
                </div>
                <Badge variant="outline" className="text-amber-600 border-amber-600">
                  {warning.count} pages
                </Badge>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  };

  const renderExcluded = () => {
    if (!indexStatusQuery.data) return null;

    const excluded = indexStatusQuery.data.excluded;

    if (excluded.length === 0) {
      return (
        <div className="text-center py-12">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <p className="text-lg font-medium">No excluded pages</p>
          <p className="text-sm text-muted-foreground">All eligible pages are being indexed</p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {excluded.map((item, index) => (
          <Card key={index}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileX className="h-4 w-4 text-muted-foreground" />
                    {item.reason}
                  </CardTitle>
                  {item.exampleUrls && item.exampleUrls.length > 0 && (
                    <CardDescription className="mt-2 font-mono text-xs">
                      Example: {item.exampleUrls[0]}
                    </CardDescription>
                  )}
                </div>
                <Badge variant="secondary">{item.count} pages</Badge>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  };

  const renderRequestIndexing = () => (
    <Card>
      <CardHeader>
        <CardTitle>Request Indexing</CardTitle>
        <CardDescription>
          Submit URLs to Google for indexing. Enter one URL per line.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="urls">URLs to Index</Label>
          <textarea
            id="urls"
            className="w-full min-h-[200px] p-3 border rounded-md font-mono text-sm"
            placeholder="https://example.com/page1&#10;https://example.com/page2&#10;https://example.com/page3"
            value={requestIndexing.urls}
            onChange={(e) =>
              setRequestIndexing((prev) => ({ ...prev, urls: e.target.value }))
            }
          />
          <p className="text-xs text-muted-foreground">
            {requestIndexing.urls.split('\n').filter((url) => url.trim()).length} URL(s) entered
          </p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div className="text-sm text-blue-900 dark:text-blue-100">
              <p className="font-medium mb-1">Note</p>
              <p className="text-blue-700 dark:text-blue-300">
                Indexing requests are not guaranteed. Google will evaluate each URL and decide
                whether to index it based on their quality guidelines.
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={handleRequestIndexing}
          disabled={requestIndexing.isSubmitting || !requestIndexing.urls.trim()}
          className="w-full"
        >
          {requestIndexing.isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              Request Indexing
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );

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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Index Status Monitor</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track index coverage, errors, and warnings
          </p>
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={handleRefresh}
          disabled={indexStatusQuery.isLoading}
        >
          <RefreshCw
            className={`h-4 w-4 ${indexStatusQuery.isLoading ? 'animate-spin' : ''}`}
          />
        </Button>
      </div>

      {/* Loading State */}
      {indexStatusQuery.isLoading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Content */}
      {!indexStatusQuery.isLoading && indexStatusQuery.data && (
        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="errors">
              Errors
              {indexStatusQuery.data.errors.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {indexStatusQuery.data.errors.reduce((sum, e) => sum + e.count, 0)}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="warnings">
              Warnings
              {indexStatusQuery.data.warnings.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {indexStatusQuery.data.warnings.reduce((sum, w) => sum + w.count, 0)}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="excluded">Excluded</TabsTrigger>
            <TabsTrigger value="request">Request Indexing</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            {renderOverview()}
          </TabsContent>

          <TabsContent value="errors" className="mt-6">
            {renderErrors()}
          </TabsContent>

          <TabsContent value="warnings" className="mt-6">
            {renderWarnings()}
          </TabsContent>

          <TabsContent value="excluded" className="mt-6">
            {renderExcluded()}
          </TabsContent>

          <TabsContent value="request" className="mt-6">
            {renderRequestIndexing()}
          </TabsContent>
        </Tabs>
      )}

      {/* Error State */}
      {indexStatusQuery.isError && (
        <Card>
          <CardContent className="p-8">
            <div className="flex items-center gap-3 text-destructive">
              <XCircle className="h-6 w-6" />
              <div>
                <p className="font-medium">Failed to load index status</p>
                <p className="text-sm text-muted-foreground">
                  {indexStatusQuery.error?.message || 'Unknown error'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function getSeverityLabel(severity: string): string {
  const labels: Record<string, string> = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  };
  return labels[severity] || severity;
}
