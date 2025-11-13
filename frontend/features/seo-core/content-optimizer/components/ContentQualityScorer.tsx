/**
 * Content Quality Scorer Component
 * Comprehensive content quality analysis and scoring
 */

'use client';

import React, { useState } from 'react';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  BarChart,
  Bar,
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
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Award,
  Target,
  Sparkles,
} from 'lucide-react';
import {
  useAnalyzeContent,
  useCompareWithCompetitors,
} from '../hooks';
import { QualityFactor } from '../types';

interface ContentQualityScorerProps {
  projectId: string;
}

export function ContentQualityScorer({ projectId }: ContentQualityScorerProps) {
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [competitorUrls, setCompetitorUrls] = useState('');

  const { mutate: analyzeContent, data: analysisData, isPending: analyzing } =
    useAnalyzeContent(projectId);

  const { mutate: compareCompetitors, data: comparisonData, isPending: comparing } =
    useCompareWithCompetitors(projectId);

  const handleAnalyze = () => {
    analyzeContent({
      url: url || undefined,
      content: content || undefined,
      targetKeyword: targetKeyword || undefined,
    });
  };

  const handleCompareCompetitors = () => {
    if (!content || !targetKeyword || !competitorUrls) {
      return;
    }

    const urls = competitorUrls.split('\n').map((u) => u.trim()).filter(Boolean);

    compareCompetitors({
      content,
      competitorUrls: urls,
      keyword: targetKeyword,
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'excellent':
        return <Badge className="bg-green-100 text-green-800">Excellent</Badge>;
      case 'good':
        return <Badge className="bg-blue-100 text-blue-800">Good</Badge>;
      case 'needs_improvement':
        return <Badge className="bg-yellow-100 text-yellow-800">Needs Improvement</Badge>;
      case 'poor':
        return <Badge className="bg-red-100 text-red-800">Poor</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const radarData = analysisData?.qualityScore.factors.map((factor) => ({
    factor: factor.name,
    score: factor.score,
    target: 100,
  })) || [];

  const breakdownData = analysisData ? [
    { name: 'Readability', score: analysisData.qualityScore.breakdown.readability },
    { name: 'Keywords', score: analysisData.qualityScore.breakdown.keywordUsage },
    { name: 'Structure', score: analysisData.qualityScore.breakdown.contentStructure },
    { name: 'Internal Links', score: analysisData.qualityScore.breakdown.internalLinks },
    { name: 'External Links', score: analysisData.qualityScore.breakdown.externalLinks },
    { name: 'Images', score: analysisData.qualityScore.breakdown.images },
    { name: 'Headings', score: analysisData.qualityScore.breakdown.headings },
    { name: 'Meta', score: analysisData.qualityScore.breakdown.metaOptimization },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Content Quality Scorer</h2>
        <p className="text-gray-600 mt-1">
          Analyze and improve your content quality score
        </p>
      </div>

      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle>Analyze Your Content</CardTitle>
          <CardDescription>
            Enter your content or URL to get a comprehensive quality analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">URL (optional)</label>
              <Input
                placeholder="https://example.com/article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Target Keyword</label>
              <Input
                placeholder="seo optimization"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Content</label>
            <Textarea
              placeholder="Paste your content here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              className="font-mono text-sm"
            />
          </div>

          <Button onClick={handleAnalyze} disabled={analyzing || (!content && !url)}>
            <Sparkles className="w-4 h-4 mr-2" />
            {analyzing ? 'Analyzing...' : 'Analyze Content'}
          </Button>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analysisData && (
        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="factors">Quality Factors</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="comparison">Competitor Comparison</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Overall Score */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-600" />
                  Overall Quality Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    <div className={`text-7xl font-bold ${getScoreColor(analysisData.qualityScore.overall)}`}>
                      {analysisData.qualityScore.overall}
                    </div>
                    <div className="text-gray-500 mt-2">Out of 100</div>
                    <Progress
                      value={analysisData.qualityScore.overall}
                      className="w-64 h-4 mt-4"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Score Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Score Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={breakdownData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Readability Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${getScoreColor(analysisData.readability.overall)}`}>
                    {analysisData.readability.overall}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Flesch Reading Ease
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Keyword Count</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {analysisData.keywords.reduce((sum, kw) => sum + kw.frequency, 0)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {analysisData.keywords.length} unique keywords
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Structure Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${getScoreColor(analysisData.qualityScore.breakdown.contentStructure)}`}>
                    {analysisData.qualityScore.breakdown.contentStructure}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {analysisData.structure.headings.length} headings
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Quality Factors Tab */}
          <TabsContent value="factors" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Radar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Quality Factor Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <RadarChart data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="factor" />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} />
                      <Radar
                        name="Score"
                        dataKey="score"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.6}
                      />
                      <Radar
                        name="Target"
                        dataKey="target"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.2}
                      />
                      <Legend />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Factor Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Factor Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analysisData.qualityScore.factors.map((factor) => (
                      <div key={factor.name} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">{factor.name}</h4>
                          {getStatusBadge(factor.status)}
                        </div>
                        <Progress value={factor.score} className="h-2 mb-2" />
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Score: {factor.score}/100</span>
                          <span className="text-gray-600">Weight: {(factor.weight * 100).toFixed(0)}%</span>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">{factor.details}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations" className="space-y-4">
            {analysisData.qualityScore.recommendations.map((rec) => (
              <Card key={rec.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge
                          variant={
                            rec.priority === 'critical'
                              ? 'destructive'
                              : rec.priority === 'high'
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {rec.priority}
                        </Badge>
                        <Badge variant="outline">{rec.category}</Badge>
                      </div>
                      <CardTitle className="flex items-center gap-2">
                        {rec.priority === 'critical' ? (
                          <AlertCircle className="w-5 h-5 text-red-600" />
                        ) : (
                          <CheckCircle2 className="w-5 h-5 text-blue-600" />
                        )}
                        {rec.title}
                      </CardTitle>
                      <CardDescription className="mt-2">
                        {rec.description}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">Impact</div>
                      <div className="text-2xl font-bold text-green-600">
                        +{rec.impact}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Current Value:</span>
                      <span className="ml-2 font-medium">{rec.currentValue}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Target Value:</span>
                      <span className="ml-2 font-medium">{rec.targetValue}</span>
                    </div>
                  </div>
                  <div>
                    <h5 className="font-semibold mb-2">Implementation Steps</h5>
                    <ul className="space-y-1">
                      {rec.implementation.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <span className="text-blue-600 mt-1">•</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Competitor Comparison Tab */}
          <TabsContent value="comparison" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Compare with Competitors</CardTitle>
                <CardDescription>
                  Enter competitor URLs (one per line) to see how your content stacks up
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="https://competitor1.com/article&#10;https://competitor2.com/article&#10;https://competitor3.com/article"
                  value={competitorUrls}
                  onChange={(e) => setCompetitorUrls(e.target.value)}
                  rows={5}
                />
                <Button onClick={handleCompareCompetitors} disabled={comparing || !content || !targetKeyword}>
                  <Target className="w-4 h-4 mr-2" />
                  {comparing ? 'Comparing...' : 'Compare with Competitors'}
                </Button>
              </CardContent>
            </Card>

            {comparisonData && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Card className="border-2 border-blue-600">
                    <CardHeader>
                      <CardTitle className="text-lg">Your Content</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={`text-4xl font-bold ${getScoreColor(comparisonData.yourScore.overall)}`}>
                        {comparisonData.yourScore.overall}
                      </div>
                      <p className="text-sm text-gray-600 mt-2">Quality Score</p>
                    </CardContent>
                  </Card>

                  {comparisonData.competitors.map((comp, idx) => (
                    <Card key={idx}>
                      <CardHeader>
                        <CardTitle className="text-lg truncate">{comp.url}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className={`text-4xl font-bold ${getScoreColor(comp.score.overall)}`}>
                          {comp.score.overall}
                        </div>
                        <p className="text-sm text-gray-600 mt-2">Quality Score</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Key Insights</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {comparisonData.insights.map((insight, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-blue-600 mt-1" />
                          <span>{insight}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}

      {!analysisData && (
        <Alert>
          <AlertDescription>
            Enter your content above and click "Analyze Content" to get started with a
            comprehensive quality assessment.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
