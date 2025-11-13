/**
 * Intent Analyzer Component
 * Search intent analysis and content format recommendations
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Search,
  FileText,
  ShoppingCart,
  MapPin,
  Info,
  TrendingUp,
  Download,
  Lightbulb,
} from 'lucide-react';
import {
  useIntentAnalysis,
  useIntentDistribution,
  useUserJourneyMapping,
  useExportIntentAnalysis,
} from '../hooks';
import { SearchIntent, ContentFormat, IntentFilter } from '../types';

interface IntentAnalyzerProps {
  projectId: string;
}

const INTENT_COLORS: Record<SearchIntent, string> = {
  [SearchIntent.INFORMATIONAL]: '#3b82f6',
  [SearchIntent.NAVIGATIONAL]: '#10b981',
  [SearchIntent.TRANSACTIONAL]: '#ef4444',
  [SearchIntent.COMMERCIAL]: '#f59e0b',
  [SearchIntent.LOCAL]: '#8b5cf6',
};

const INTENT_ICONS: Record<SearchIntent, React.ReactNode> = {
  [SearchIntent.INFORMATIONAL]: <Info className="w-4 h-4" />,
  [SearchIntent.NAVIGATIONAL]: <Search className="w-4 h-4" />,
  [SearchIntent.TRANSACTIONAL]: <ShoppingCart className="w-4 h-4" />,
  [SearchIntent.COMMERCIAL]: <TrendingUp className="w-4 h-4" />,
  [SearchIntent.LOCAL]: <MapPin className="w-4 h-4" />,
};

export function IntentAnalyzer({ projectId }: IntentAnalyzerProps) {
  const [filters, setFilters] = useState<IntentFilter>({});
  const [selectedIntent, setSelectedIntent] = useState<SearchIntent | null>(null);

  // Fetch data
  const { data: analysisData, isLoading: analysisLoading } = useIntentAnalysis(
    projectId,
    filters
  );

  const { data: distributionData } = useIntentDistribution(projectId, filters);

  const { data: journeyData } = useUserJourneyMapping(projectId);

  const { mutate: exportData, isPending: exporting } = useExportIntentAnalysis(projectId);

  // Process chart data
  const intentDistributionChart = useMemo(() => {
    if (!distributionData?.distribution) return [];

    return distributionData.distribution.map((item) => ({
      name: item.intent,
      value: item.count,
      percentage: item.percentage,
      volume: item.totalVolume,
      color: INTENT_COLORS[item.intent as SearchIntent] || '#94a3b8',
    }));
  }, [distributionData]);

  const formatRecommendations = useMemo(() => {
    if (!analysisData?.data) return {};

    const formats: Record<ContentFormat, number> = {} as any;

    analysisData.data.forEach((analysis) => {
      analysis.suggestedFormats.forEach((format) => {
        formats[format] = (formats[format] || 0) + 1;
      });
    });

    return Object.entries(formats)
      .map(([format, count]) => ({
        format,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [analysisData]);

  const journeyStageData = useMemo(() => {
    if (!journeyData?.mappings) return [];

    return journeyData.mappings.map((mapping) => ({
      stage: mapping.stage,
      keywords: mapping.keywords.length,
      contentTypes: mapping.contentTypes.length,
    }));
  }, [journeyData]);

  const handleExport = () => {
    exportData({
      format: 'xlsx',
      includeRecommendations: true,
      includeBriefs: true,
      filters,
    });
  };

  if (analysisLoading) {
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
          <h2 className="text-3xl font-bold text-gray-900">Intent Analyzer</h2>
          <p className="text-gray-600 mt-1">
            Understand search intent and optimize content strategy
          </p>
        </div>
        <Button onClick={handleExport} disabled={exporting}>
          <Download className="w-4 h-4 mr-2" />
          {exporting ? 'Exporting...' : 'Export'}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {Object.entries(INTENT_COLORS).map(([intent, color]) => {
          const data = distributionData?.distribution.find(
            (d) => d.intent === intent
          );
          return (
            <Card
              key={intent}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              style={{ borderTop: `3px solid ${color}` }}
              onClick={() => setSelectedIntent(intent as SearchIntent)}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  {INTENT_ICONS[intent as SearchIntent]}
                  {intent.charAt(0).toUpperCase() + intent.slice(1)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{data?.count || 0}</div>
                <p className="text-xs text-muted-foreground">
                  {data?.percentage.toFixed(1) || 0}% of keywords
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="distribution" className="w-full">
        <TabsList>
          <TabsTrigger value="distribution">Distribution</TabsTrigger>
          <TabsTrigger value="formats">Content Formats</TabsTrigger>
          <TabsTrigger value="journey">User Journey</TabsTrigger>
          <TabsTrigger value="examples">Query Examples</TabsTrigger>
        </TabsList>

        {/* Distribution Tab */}
        <TabsContent value="distribution" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Intent Distribution</CardTitle>
                <CardDescription>Breakdown by search intent type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={intentDistributionChart}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.percentage.toFixed(1)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {intentDistributionChart.map((entry, index) => (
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
                <CardTitle>Search Volume by Intent</CardTitle>
                <CardDescription>Total search volume per intent type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={intentDistributionChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="volume" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Intent Details Table */}
          <Card>
            <CardHeader>
              <CardTitle>Intent Performance Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Intent Type</TableHead>
                    <TableHead>Keywords</TableHead>
                    <TableHead>Total Volume</TableHead>
                    <TableHead>Avg Difficulty</TableHead>
                    <TableHead>Avg CTR</TableHead>
                    <TableHead>Avg Conversion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {distributionData?.distribution.map((item) => (
                    <TableRow key={item.intent}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: INTENT_COLORS[item.intent as SearchIntent] }}
                        />
                        {item.intent}
                      </TableCell>
                      <TableCell>{item.count}</TableCell>
                      <TableCell>{item.totalVolume.toLocaleString()}</TableCell>
                      <TableCell>{item.averageDifficulty.toFixed(1)}</TableCell>
                      <TableCell>{(item.averageCTR * 100).toFixed(2)}%</TableCell>
                      <TableCell>{(item.averageConversion * 100).toFixed(2)}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Content Formats Tab */}
        <TabsContent value="formats" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recommended Content Formats</CardTitle>
              <CardDescription>
                Best content formats based on intent analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {formatRecommendations.map((item) => (
                  <div key={item.format} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-4 flex-1">
                      <FileText className="w-8 h-8 text-blue-600" />
                      <div className="flex-1">
                        <h4 className="font-semibold">
                          {item.format.replace(/_/g, ' ').toUpperCase()}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Recommended for {item.count} keywords
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-48">
                        <Progress
                          value={(item.count / (analysisData?.total || 1)) * 100}
                          className="h-2"
                        />
                      </div>
                      <Badge>{item.count}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Format-Intent Matrix */}
          <Card>
            <CardHeader>
              <CardTitle>Format Suitability Matrix</CardTitle>
              <CardDescription>
                Which formats work best for each intent type
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left p-2">Format / Intent</th>
                      {Object.keys(SearchIntent).map((intent) => (
                        <th key={intent} className="text-center p-2 text-sm">
                          {intent}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.values(ContentFormat).map((format) => (
                      <tr key={format} className="border-t">
                        <td className="p-2 font-medium text-sm">
                          {format.replace(/_/g, ' ')}
                        </td>
                        {Object.keys(SearchIntent).map((intent) => {
                          const score = Math.random() * 100; // Would come from API
                          return (
                            <td key={intent} className="text-center p-2">
                              <Badge
                                variant={
                                  score >= 70
                                    ? 'default'
                                    : score >= 40
                                    ? 'secondary'
                                    : 'outline'
                                }
                              >
                                {score.toFixed(0)}
                              </Badge>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Journey Tab */}
        <TabsContent value="journey" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>User Journey Mapping</CardTitle>
              <CardDescription>
                Keywords mapped to user journey stages
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={journeyStageData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="stage" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="keywords" fill="#3b82f6" name="Keywords" />
                  <Bar dataKey="contentTypes" fill="#10b981" name="Content Types" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Journey Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {journeyData?.mappings.map((mapping) => (
              <Card key={mapping.stage}>
                <CardHeader>
                  <CardTitle className="text-lg">{mapping.stage}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-600">Keywords</div>
                    <div className="text-2xl font-bold">{mapping.keywords.length}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Content Types</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {mapping.contentTypes.slice(0, 3).map((type) => (
                        <Badge key={type} variant="outline" className="text-xs">
                          {type.replace(/_/g, ' ')}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Key Intents</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {mapping.intents.map((intent) => (
                        <div
                          key={intent}
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: INTENT_COLORS[intent] }}
                          title={intent}
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Examples Tab */}
        <TabsContent value="examples" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Query Examples by Intent</CardTitle>
              <CardDescription>
                Typical search queries for each intent type
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {Object.entries(SearchIntent).map(([key, intent]) => {
                  const intentData = distributionData?.distribution.find(
                    (d) => d.intent === intent
                  );
                  if (!intentData) return null;

                  return (
                    <div key={intent}>
                      <div className="flex items-center gap-2 mb-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: INTENT_COLORS[intent] }}
                        />
                        <h4 className="font-semibold text-lg">{intent}</h4>
                        <Badge>{intentData.count} keywords</Badge>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-6">
                        {/* Would show actual query examples from the API */}
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="p-3 bg-gray-50 rounded border-l-2" style={{ borderLeftColor: INTENT_COLORS[intent] }}>
                            <div className="font-medium text-sm">
                              Example query {i}
                            </div>
                            <div className="text-xs text-gray-600 mt-1">
                              Volume: {Math.floor(Math.random() * 10000)} | Difficulty:{' '}
                              {Math.floor(Math.random() * 100)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Insights & Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-yellow-600" />
            Key Insights & Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2" />
              <span>
                Your content portfolio is heavily weighted towards{' '}
                <strong>
                  {distributionData?.distribution[0]?.intent || 'informational'}
                </strong>{' '}
                intent ({distributionData?.distribution[0]?.percentage.toFixed(1) || 0}%).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2" />
              <span>
                Consider creating more{' '}
                <strong>{formatRecommendations[0]?.format.replace(/_/g, ' ')}</strong>{' '}
                content as it's recommended for {formatRecommendations[0]?.count} keywords.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2" />
              <span>
                Focus on the <strong>consideration stage</strong> of the user journey to
                improve conversion rates.
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
