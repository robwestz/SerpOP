/**
 * Readability Optimizer Component
 * Advanced readability analysis and optimization
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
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
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Info,
  Lightbulb,
  TrendingUp,
} from 'lucide-react';
import {
  useAnalyzeReadability,
  useReadabilitySuggestions,
} from '../hooks';

interface ReadabilityOptimizerProps {
  projectId: string;
}

export function ReadabilityOptimizer({ projectId }: ReadabilityOptimizerProps) {
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState('general');

  const { mutate: analyzeReadability, data: readabilityData, isPending: analyzing } =
    useAnalyzeReadability(projectId);

  const { mutate: getSuggestions, data: suggestionsData, isPending: loadingSuggestions } =
    useReadabilitySuggestions(projectId);

  const handleAnalyze = () => {
    analyzeReadability({
      content,
      targetAudience,
    });
    getSuggestions(content);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getGradeLevel = (grade: number) => {
    if (grade <= 6) return 'Elementary';
    if (grade <= 9) return 'Middle School';
    if (grade <= 12) return 'High School';
    if (grade <= 16) return 'College';
    return 'Graduate';
  };

  const readabilityScores = useMemo(() => {
    if (!readabilityData) return [];

    return [
      { name: 'Flesch Reading Ease', score: readabilityData.fleschReadingEase },
      { name: 'Flesch-Kincaid Grade', score: 100 - (readabilityData.fleschKincaidGrade * 5) },
      { name: 'Gunning Fog', score: 100 - (readabilityData.gunningFog * 5) },
      { name: 'SMOG Index', score: 100 - (readabilityData.smogIndex * 5) },
      { name: 'ARI', score: 100 - (readabilityData.automatedReadabilityIndex * 5) },
      { name: 'Coleman-Liau', score: 100 - (readabilityData.colemanLiauIndex * 5) },
    ];
  }, [readabilityData]);

  const metricsData = useMemo(() => {
    if (!readabilityData) return [];

    return [
      { metric: 'Words/Sentence', value: readabilityData.metrics.averageWordsPerSentence, target: 20 },
      { metric: 'Syllables/Word', value: readabilityData.metrics.averageSyllablesPerWord, target: 1.5 },
      { metric: 'Sentences/Paragraph', value: readabilityData.metrics.averageSentencesPerParagraph, target: 5 },
    ];
  }, [readabilityData]);

  const issuesBySeverity = useMemo(() => {
    if (!readabilityData) return { error: 0, warning: 0, info: 0 };

    return readabilityData.issues.reduce(
      (acc, issue) => {
        acc[issue.severity]++;
        return acc;
      },
      { error: 0, warning: 0, info: 0 } as Record<string, number>
    );
  }, [readabilityData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Readability Optimizer</h2>
        <p className="text-gray-600 mt-1">
          Analyze and improve content readability for your target audience
        </p>
      </div>

      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle>Analyze Content Readability</CardTitle>
          <CardDescription>
            Enter your content to get comprehensive readability insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Content</label>
            <Textarea
              placeholder="Paste your content here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={12}
              className="font-mono text-sm"
            />
          </div>

          <div className="flex items-center gap-4">
            <Button onClick={handleAnalyze} disabled={analyzing || !content}>
              <BookOpen className="w-4 h-4 mr-2" />
              {analyzing ? 'Analyzing...' : 'Analyze Readability'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {readabilityData && (
        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="issues">Issues ({readabilityData.issues.length})</TabsTrigger>
            <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Overall Readability */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  Overall Readability Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    <div className={`text-7xl font-bold ${getScoreColor(readabilityData.overall)}`}>
                      {readabilityData.overall}
                    </div>
                    <div className="text-gray-500 mt-2">
                      {getGradeLevel(readabilityData.fleschKincaidGrade)} Level
                    </div>
                    <Progress
                      value={readabilityData.overall}
                      className="w-64 h-4 mt-4"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Reading Ease</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${getScoreColor(readabilityData.fleschReadingEase)}`}>
                    {readabilityData.fleschReadingEase.toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Flesch Score
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Grade Level</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {readabilityData.fleschKincaidGrade.toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {getGradeLevel(readabilityData.fleschKincaidGrade)}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Passive Voice</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${
                    readabilityData.metrics.passiveVoicePercentage > 10
                      ? 'text-red-600'
                      : 'text-green-600'
                  }`}>
                    {readabilityData.metrics.passiveVoicePercentage.toFixed(1)}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Target: &lt; 10%
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Issues Found</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {readabilityData.issues.length}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="destructive" className="text-xs">
                      {issuesBySeverity.error} errors
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {issuesBySeverity.warning} warnings
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Readability Scores Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Readability Scores</CardTitle>
                <CardDescription>
                  Multiple readability formulas for comprehensive analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={readabilityScores}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Metrics Tab */}
          <TabsContent value="metrics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Content Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm text-gray-600">Total Words</div>
                    <div className="text-3xl font-bold mt-1">
                      {readabilityData.metrics.totalWords}
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm text-gray-600">Total Sentences</div>
                    <div className="text-3xl font-bold mt-1">
                      {readabilityData.metrics.totalSentences}
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm text-gray-600">Total Paragraphs</div>
                    <div className="text-3xl font-bold mt-1">
                      {readabilityData.metrics.totalParagraphs}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Average Metrics vs Targets</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={metricsData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="metric" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="value" fill="#3b82f6" name="Current" />
                    <Bar dataKey="target" fill="#10b981" name="Target" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Word Complexity</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Complex Words</span>
                    <span className="font-medium">{readabilityData.metrics.complexWords}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Avg Syllables/Word</span>
                    <span className="font-medium">
                      {readabilityData.metrics.averageSyllablesPerWord.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Adverbs</span>
                    <span className="font-medium">{readabilityData.metrics.adverbs}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Sentence & Paragraph Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Avg Words/Sentence</span>
                    <span className="font-medium">
                      {readabilityData.metrics.averageWordsPerSentence.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Avg Sentences/Paragraph</span>
                    <span className="font-medium">
                      {readabilityData.metrics.averageSentencesPerParagraph.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transition Words</span>
                    <span className="font-medium">{readabilityData.metrics.transitionWords}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Issues Tab */}
          <TabsContent value="issues" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Identified Issues</CardTitle>
                <CardDescription>
                  Problems that affect readability with specific suggestions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead>Sentence</TableHead>
                      <TableHead>Suggestion</TableHead>
                      <TableHead>Line</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {readabilityData.issues.map((issue, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">
                          {issue.type.replace(/_/g, ' ')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              issue.severity === 'error'
                                ? 'destructive'
                                : issue.severity === 'warning'
                                ? 'secondary'
                                : 'outline'
                            }
                          >
                            {issue.severity}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {issue.sentence}
                        </TableCell>
                        <TableCell className="max-w-xs">
                          {issue.suggestion}
                        </TableCell>
                        <TableCell>{issue.lineNumber}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Suggestions Tab */}
          <TabsContent value="suggestions" className="space-y-4">
            {readabilityData.suggestions.map((suggestion, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-yellow-600 mt-1" />
                    <div className="flex-1">
                      <CardTitle className="text-lg">{suggestion.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {suggestion.description}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">
                      Priority: {suggestion.priority}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <h5 className="font-semibold mb-2">Examples:</h5>
                  <ul className="space-y-2">
                    {suggestion.examples.map((example, exIdx) => (
                      <li key={exIdx} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" />
                        <span>{example}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}

            {suggestionsData && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    AI-Powered Suggestions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {suggestionsData.suggestions.map((suggestion, idx) => (
                      <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <Badge variant="outline" className="mb-2">
                              {suggestion.type}
                            </Badge>
                            <p className="text-sm font-medium mb-1">
                              Original: {suggestion.sentence}
                            </p>
                            <p className="text-sm text-green-600">
                              Suggested: {suggestion.suggestion}
                            </p>
                          </div>
                          <Badge className="bg-blue-100 text-blue-800">
                            +{suggestion.impact}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}

      {!readabilityData && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Enter your content above and click "Analyze Readability" to get comprehensive
            readability insights and optimization suggestions.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
