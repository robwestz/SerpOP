/**
 * Topic Analyzer Component
 * Topic identification, authority scoring, and content gap analysis
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  TrendingUp,
  Award,
  AlertTriangle,
  FileText,
  Target,
  BarChart3,
  Users,
  ChevronRight,
} from 'lucide-react';
import {
  useTopics,
  useTopicMapping,
  useContentGaps,
  useTopicalAuthority,
} from '../hooks';
import { Topic, TopicFilter } from '../types';

interface TopicAnalyzerProps {
  projectId: string;
}

export function TopicAnalyzer({ projectId }: TopicAnalyzerProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [filters, setFilters] = useState<TopicFilter>({});

  // Fetch data
  const { data: topicsData, isLoading: topicsLoading } = useTopics(projectId, filters);

  const { data: topicMapping } = useTopicMapping(
    projectId,
    selectedTopicId || '',
    !!selectedTopicId
  );

  const { data: contentGaps } = useContentGaps(projectId);

  const { data: authorityData } = useTopicalAuthority(
    projectId,
    selectedTopicId || '',
    !!selectedTopicId
  );

  // Sort topics by different metrics
  const topicsByAuthority = useMemo(() => {
    if (!topicsData?.data) return [];
    return [...topicsData.data].sort((a, b) => b.topicalAuthority - a.topicalAuthority);
  }, [topicsData]);

  const topicsByOpportunity = useMemo(() => {
    if (!topicsData?.data) return [];
    return [...topicsData.data].sort((a, b) => b.opportunityScore - a.opportunityScore);
  }, [topicsData]);

  const topicTrendData = useMemo(() => {
    if (!selectedTopicId || !topicsData?.data) return [];

    const topic = topicsData.data.find((t) => t.id === selectedTopicId);
    if (!topic) return [];

    return topic.trends.map((trend) => ({
      date: new Date(trend.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      volume: trend.searchVolume,
      interest: trend.interest,
      seasonality: trend.seasonality,
    }));
  }, [selectedTopicId, topicsData]);

  const authorityRadarData = useMemo(() => {
    if (!authorityData) return [];

    return authorityData.factors.map((factor) => ({
      factor: factor.name,
      current: factor.current,
      target: factor.target,
    }));
  }, [authorityData]);

  const getAuthorityColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getOpportunityBadge = (score: number) => {
    if (score >= 80) return 'destructive';
    if (score >= 60) return 'default';
    if (score >= 40) return 'secondary';
    return 'outline';
  };

  if (topicsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Topic Analyzer</h2>
        <p className="text-gray-600 mt-1">
          Identify topics, measure authority, and discover content gaps
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Topics</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{topicsData?.total || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Authority</CardTitle>
            <Award className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {topicsData?.analytics?.coverageScore || 0}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Content Gaps</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {contentGaps?.total || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Diversity Score</CardTitle>
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {topicsData?.analytics?.diversityScore || 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="authority">Topic Authority</TabsTrigger>
          <TabsTrigger value="gaps">Content Gaps</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Topics by Authority */}
            <Card>
              <CardHeader>
                <CardTitle>Topics by Authority</CardTitle>
                <CardDescription>Highest topical authority scores</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {topicsByAuthority.slice(0, 5).map((topic) => (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100"
                      onClick={() => setSelectedTopicId(topic.id)}
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{topic.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">
                            {topic.keywords.length} keywords
                          </Badge>
                          <Badge variant="secondary">
                            {topic.totalSearchVolume.toLocaleString()} vol
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-2xl font-bold ${getAuthorityColor(topic.topicalAuthority)}`}>
                          {topic.topicalAuthority}
                        </div>
                        <div className="text-xs text-gray-500">Authority</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Topics by Opportunity */}
            <Card>
              <CardHeader>
                <CardTitle>Topics by Opportunity</CardTitle>
                <CardDescription>Highest opportunity scores</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {topicsByOpportunity.slice(0, 5).map((topic) => (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100"
                      onClick={() => setSelectedTopicId(topic.id)}
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{topic.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">
                            {topic.keywords.length} keywords
                          </Badge>
                          <Badge variant={getOpportunityBadge(topic.opportunityScore)}>
                            {topic.competitionLevel}% competition
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-orange-600">
                          {topic.opportunityScore}
                        </div>
                        <div className="text-xs text-gray-500">Opportunity</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* All Topics Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Topics</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Topic Name</TableHead>
                    <TableHead>Keywords</TableHead>
                    <TableHead>Search Volume</TableHead>
                    <TableHead>Authority</TableHead>
                    <TableHead>Coverage</TableHead>
                    <TableHead>Opportunity</TableHead>
                    <TableHead>Competition</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topicsData?.data.map((topic) => (
                    <TableRow key={topic.id}>
                      <TableCell className="font-medium">{topic.name}</TableCell>
                      <TableCell>{topic.keywords.length}</TableCell>
                      <TableCell>{topic.totalSearchVolume.toLocaleString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={topic.topicalAuthority} className="w-16 h-2" />
                          <span className={`text-sm font-medium ${getAuthorityColor(topic.topicalAuthority)}`}>
                            {topic.topicalAuthority}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Progress value={topic.contentCoverage} className="w-16 h-2" />
                      </TableCell>
                      <TableCell>
                        <Badge variant={getOpportunityBadge(topic.opportunityScore)}>
                          {topic.opportunityScore}
                        </Badge>
                      </TableCell>
                      <TableCell>{topic.competitionLevel}%</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedTopicId(topic.id)}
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
        </TabsContent>

        {/* Topic Authority Tab */}
        <TabsContent value="authority" className="space-y-6">
          {!selectedTopicId ? (
            <Alert>
              <AlertDescription>
                Please select a topic from the Overview tab to see authority analysis
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {/* Authority Score */}
              <Card>
                <CardHeader>
                  <CardTitle>Topical Authority Score</CardTitle>
                  <CardDescription>
                    Overall authority for {topicsData?.data.find((t) => t.id === selectedTopicId)?.name}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center py-8">
                    <div className="text-center">
                      <div className={`text-6xl font-bold ${getAuthorityColor(authorityData?.score || 0)}`}>
                        {authorityData?.score || 0}
                      </div>
                      <div className="text-gray-500 mt-2">Authority Score</div>
                      <Progress value={authorityData?.score || 0} className="w-64 h-3 mt-4" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Authority Factors */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Authority Factors</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <RadarChart data={authorityRadarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="factor" />
                        <PolarRadiusAxis angle={90} domain={[0, 100]} />
                        <Radar
                          name="Current"
                          dataKey="current"
                          stroke="#3b82f6"
                          fill="#3b82f6"
                          fillOpacity={0.6}
                        />
                        <Radar
                          name="Target"
                          dataKey="target"
                          stroke="#10b981"
                          fill="#10b981"
                          fillOpacity={0.3}
                        />
                        <Legend />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Factor Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {authorityData?.factors.map((factor) => (
                        <div key={factor.name}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="font-medium">{factor.name}</span>
                            <span className="text-gray-500">
                              {factor.current} / {factor.target}
                            </span>
                          </div>
                          <Progress
                            value={(factor.current / factor.target) * 100}
                            className="h-2"
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {authorityData?.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <ChevronRight className="w-5 h-5 text-blue-600 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Content Gaps Tab */}
        <TabsContent value="gaps" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Content Gap Analysis</CardTitle>
              <CardDescription>
                Identify missing content opportunities
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Topic</TableHead>
                    <TableHead>Missing Keywords</TableHead>
                    <TableHead>Competitor Coverage</TableHead>
                    <TableHead>Opportunity Score</TableHead>
                    <TableHead>Est. Traffic</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contentGaps?.gaps.map((gap) => (
                    <TableRow key={gap.topicId}>
                      <TableCell className="font-medium">{gap.topicName}</TableCell>
                      <TableCell>{gap.missingKeywords}</TableCell>
                      <TableCell>
                        <Progress value={gap.competitorCoverage} className="w-16 h-2" />
                      </TableCell>
                      <TableCell>
                        <Badge variant={getOpportunityBadge(gap.opportunityScore)}>
                          {gap.opportunityScore}
                        </Badge>
                      </TableCell>
                      <TableCell>{gap.estimatedTraffic.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            gap.priority === 'critical'
                              ? 'destructive'
                              : gap.priority === 'high'
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {gap.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline">
                          Create Content
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          {!selectedTopicId ? (
            <Alert>
              <AlertDescription>
                Please select a topic from the Overview tab to see trends
              </AlertDescription>
            </Alert>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Topic Trends</CardTitle>
                <CardDescription>
                  Search volume and interest over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={topicTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="volume"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Search Volume"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="interest"
                      stroke="#10b981"
                      strokeWidth={2}
                      name="Interest"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Keyword Mapping */}
      {selectedTopicId && topicMapping && (
        <Card>
          <CardHeader>
            <CardTitle>Keyword Mapping</CardTitle>
            <CardDescription>
              Keywords mapped to this topic
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {topicMapping.keywords.map((kw, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                  <div className="font-medium">{kw.keyword}</div>
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                    <Users className="w-3 h-3" />
                    {kw.searchVolume.toLocaleString()}
                    <Badge variant="outline" className="ml-2">
                      {kw.difficulty}
                    </Badge>
                  </div>
                  {kw.clusterName && (
                    <Badge variant="secondary" className="mt-2">
                      {kw.clusterName}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
