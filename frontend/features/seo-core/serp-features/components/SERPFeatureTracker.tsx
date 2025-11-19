/**
 * SERP Feature Tracker Component
 * Comprehensive SERP feature tracking dashboard with analytics
 */

'use client';

import React, { useState, useMemo } from 'react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  TrendingUp,
  TrendingDown,
  Award,
  Eye,
  MousePointer,
  Download,
  Filter,
  Search,
  BarChart3,
  Target,
} from 'lucide-react';
import {
  useSERPFeatures,
  useSERPFeatureTracking,
  useSERPOpportunities,
  useCompetitorComparison,
  useExportFeatures,
} from '../hooks';
import { SERPFeatureType, SERPFeatureFilter } from '../types';

interface SERPFeatureTrackerProps {
  projectId: string;
  keywordId?: string;
}

const FEATURE_COLORS: Record<string, string> = {
  featured_snippet: '#3b82f6',
  knowledge_panel: '#8b5cf6',
  people_also_ask: '#10b981',
  local_pack: '#f59e0b',
  image_pack: '#ec4899',
  video_carousel: '#ef4444',
  news_results: '#14b8a6',
  shopping_results: '#f97316',
  sitelinks: '#6366f1',
  reviews: '#84cc16',
  top_stories: '#06b6d4',
  twitter_cards: '#0ea5e9',
  knowledge_graph: '#a855f7',
  related_searches: '#22c55e',
  ads: '#64748b',
};

export function SERPFeatureTracker({ projectId, keywordId }: SERPFeatureTrackerProps) {
  const [filters, setFilters] = useState<SERPFeatureFilter>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFeatureType, setSelectedFeatureType] = useState<SERPFeatureType | 'all'>('all');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [competitorDomains, setCompetitorDomains] = useState<string[]>([]);

  // Fetch data
  const { data: featuresData, isLoading: featuresLoading } = useSERPFeatures(
    projectId,
    filters
  );

  const { data: opportunitiesData, isLoading: opportunitiesLoading } =
    useSERPOpportunities(projectId, filters);

  const { data: comparisonData, isLoading: comparisonLoading } =
    useCompetitorComparison(projectId, competitorDomains, filters, competitorDomains.length > 0);

  const { mutate: exportFeatures, isPending: exporting } = useExportFeatures(projectId);

  // Process data for charts
  const featureTimeSeriesData = useMemo(() => {
    if (!featuresData?.data) return [];

    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i));
      return {
        date: date.toISOString().split('T')[0],
        totalFeatures: 0,
        ownedFeatures: 0,
        competitorFeatures: 0,
      };
    });

    featuresData.data.forEach((feature) => {
      const featureDate = new Date(feature.detectedAt).toISOString().split('T')[0];
      const dayData = last30Days.find((d) => d.date === featureDate);
      if (dayData) {
        dayData.totalFeatures++;
        if (feature.isOwned) {
          dayData.ownedFeatures++;
        } else {
          dayData.competitorFeatures++;
        }
      }
    });

    return last30Days;
  }, [featuresData]);

  const featureDistributionData = useMemo(() => {
    if (!featuresData?.data) return [];

    const distribution = Object.values(SERPFeatureType).map((type) => {
      const count = featuresData.data.filter((f) => f.type === type).length;
      const ownedCount = featuresData.data.filter((f) => f.type === type && f.isOwned).length;

      return {
        name: type.replace(/_/g, ' '),
        value: count,
        ownedValue: ownedCount,
        percentage: (count / featuresData.data.length) * 100,
        color: FEATURE_COLORS[type] || '#94a3b8',
      };
    });

    return distribution.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  }, [featuresData]);

  const topFeaturesByImpressions = useMemo(() => {
    if (!featuresData?.data) return [];

    return [...featuresData.data]
      .filter((f) => f.impressions && f.impressions > 0)
      .sort((a, b) => (b.impressions || 0) - (a.impressions || 0))
      .slice(0, 10);
  }, [featuresData]);

  const topOpportunities = useMemo(() => {
    if (!opportunitiesData?.data) return [];

    return [...opportunitiesData.data]
      .sort((a, b) => b.opportunityScore - a.opportunityScore)
      .slice(0, 10);
  }, [opportunitiesData]);

  const handleExport = () => {
    exportFeatures({
      format: 'xlsx',
      includeHistory: true,
      includeRecommendations: true,
      includeCompetitors: true,
      dateRange: {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        end: new Date(),
      },
      filters,
    });
  };

  const handleFilterChange = (key: keyof SERPFeatureFilter, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const filteredFeatures = useMemo(() => {
    if (!featuresData?.data) return [];

    return featuresData.data.filter((feature) => {
      if (searchTerm && !feature.keyword.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
      if (selectedFeatureType !== 'all' && feature.type !== selectedFeatureType) {
        return false;
      }
      return true;
    });
  }, [featuresData, searchTerm, selectedFeatureType]);

  if (featuresLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">SERP Feature Tracker</h2>
          <p className="text-gray-600 mt-1">
            Track and optimize your presence in SERP features
          </p>
        </div>
        <Button onClick={handleExport} disabled={exporting}>
          <Download className="w-4 h-4 mr-2" />
          {exporting ? 'Exporting...' : 'Export Data'}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Features</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{featuresData?.total || 0}</div>
            <p className="text-xs text-muted-foreground">
              Across all tracked keywords
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Owned Features</CardTitle>
            <Award className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {featuresData?.data?.filter((f) => f.isOwned).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              {(
                ((featuresData?.data?.filter((f) => f.isOwned).length || 0) /
                  (featuresData?.total || 1)) *
                100
              ).toFixed(1)}
              % of total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Opportunities</CardTitle>
            <Target className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {opportunitiesData?.total || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              {opportunitiesData?.totalEstimatedTraffic.toLocaleString() || 0} potential traffic
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Impressions</CardTitle>
            <Eye className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {featuresData?.data
                ?.reduce((sum, f) => sum + (f.impressions || 0), 0)
                .toLocaleString() || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Last 30 days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={selectedFeatureType}
              onValueChange={(value: any) => setSelectedFeatureType(value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Feature Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Features</SelectItem>
                {Object.values(SERPFeatureType).map((type) => (
                  <SelectItem key={type} value={type}>
                    {type.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              More Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="distribution">Distribution</TabsTrigger>
          <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
          <TabsTrigger value="competitors">Competitors</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Feature Presence Over Time */}
          <Card>
            <CardHeader>
              <CardTitle>Feature Presence Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={featureTimeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="ownedFeatures"
                    stackId="1"
                    stroke="#10b981"
                    fill="#10b981"
                    name="Owned Features"
                  />
                  <Area
                    type="monotone"
                    dataKey="competitorFeatures"
                    stackId="1"
                    stroke="#ef4444"
                    fill="#ef4444"
                    name="Competitor Features"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Top Features by Impressions */}
          <Card>
            <CardHeader>
              <CardTitle>Top Features by Impressions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Keyword</TableHead>
                    <TableHead>Feature Type</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Impressions</TableHead>
                    <TableHead>Clicks</TableHead>
                    <TableHead>CTR</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topFeaturesByImpressions.map((feature) => (
                    <TableRow key={feature.id}>
                      <TableCell className="font-medium">{feature.keyword}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {feature.type.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>{feature.position}</TableCell>
                      <TableCell>{feature.impressions?.toLocaleString()}</TableCell>
                      <TableCell>{feature.clicks?.toLocaleString()}</TableCell>
                      <TableCell>
                        {feature.ctr ? `${(feature.ctr * 100).toFixed(2)}%` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {feature.isOwned ? (
                          <Badge className="bg-green-100 text-green-800">Owned</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-800">Competitor</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Distribution Tab */}
        <TabsContent value="distribution" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Feature Type Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={featureDistributionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {featureDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Bar Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Owned vs Competitor Features</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={featureDistributionData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="ownedValue" fill="#10b981" name="Owned" />
                    <Bar
                      dataKey={(entry) => entry.value - entry.ownedValue}
                      fill="#ef4444"
                      name="Competitor"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Opportunities Tab */}
        <TabsContent value="opportunities" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Top SERP Feature Opportunities</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Keyword</TableHead>
                    <TableHead>Feature Type</TableHead>
                    <TableHead>Opportunity Score</TableHead>
                    <TableHead>Search Volume</TableHead>
                    <TableHead>Est. Traffic</TableHead>
                    <TableHead>Difficulty</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topOpportunities.map((opp) => (
                    <TableRow key={opp.id}>
                      <TableCell className="font-medium">{opp.keyword}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {opp.featureType.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${opp.opportunityScore}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">
                            {opp.opportunityScore}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{opp.searchVolume.toLocaleString()}</TableCell>
                      <TableCell>{opp.estimatedTraffic.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            opp.difficulty < 30
                              ? 'default'
                              : opp.difficulty < 60
                              ? 'secondary'
                              : 'destructive'
                          }
                        >
                          {opp.difficulty}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline">
                          Optimize
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Competitors Tab */}
        <TabsContent value="competitors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Competitor SERP Feature Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Input
                  placeholder="Add competitor domains (comma-separated)"
                  onBlur={(e) => {
                    const domains = e.target.value.split(',').map((d) => d.trim());
                    setCompetitorDomains(domains);
                  }}
                />
                {comparisonLoading ? (
                  <div className="text-center py-8">Loading comparison...</div>
                ) : comparisonData ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Domain</TableHead>
                        <TableHead>Total Features</TableHead>
                        <TableHead>Shared Keywords</TableHead>
                        <TableHead>Unique Features</TableHead>
                        <TableHead>Avg Position</TableHead>
                        <TableHead>Est. Traffic</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {comparisonData.competitors.map((comp) => (
                        <TableRow key={comp.domain}>
                          <TableCell className="font-medium">{comp.domain}</TableCell>
                          <TableCell>{comp.totalFeatures}</TableCell>
                          <TableCell>{comp.sharedKeywords}</TableCell>
                          <TableCell>{comp.uniqueFeatures}</TableCell>
                          <TableCell>{comp.averagePosition.toFixed(1)}</TableCell>
                          <TableCell>{comp.estimatedTraffic.toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Add competitor domains to see comparison
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
