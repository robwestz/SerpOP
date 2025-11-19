/**
 * Content Gap Analyzer Component
 * Identifies content gaps and generates content briefs
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ZAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertTriangle,
  FileText,
  Target,
  TrendingUp,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  useContentGaps,
  useContentRecommendations,
  useCompetitorContentAnalysis,
  useGenerateContentBrief,
} from '../hooks';
import { ContentFormat, SearchIntent, IntentFilter } from '../types';

interface ContentGapAnalyzerProps {
  projectId: string;
}

export function ContentGapAnalyzer({ projectId }: ContentGapAnalyzerProps) {
  const [filters, setFilters] = useState<IntentFilter>({});
  const [selectedKeywordId, setSelectedKeywordId] = useState<string | null>(null);
  const [showBriefDialog, setShowBriefDialog] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);

  // Fetch data
  const { data: gapsData, isLoading: gapsLoading } = useContentGaps(projectId, filters);

  const { data: recommendationsData } = useContentRecommendations(projectId, filters);

  const { data: competitorData } = useCompetitorContentAnalysis(
    projectId,
    selectedKeywordId || '',
    !!selectedKeywordId
  );

  const { mutate: generateBrief, isPending: generatingBrief, data: generatedBrief } =
    useGenerateContentBrief(projectId);

  // Priority matrix data
  const priorityMatrixData = useMemo(() => {
    if (!gapsData?.gaps) return [];

    return gapsData.gaps.map((gap) => ({
      name: gap.intent,
      opportunity: gap.opportunityScore,
      traffic: gap.estimatedTraffic,
      competition: gap.competitorCoverage,
      priority: gap.priority,
    }));
  }, [gapsData]);

  // Competitor comparison
  const competitorComparisonData = useMemo(() => {
    if (!competitorData?.competitors) return [];

    return competitorData.competitors.map((comp) => ({
      domain: comp.domain,
      score: comp.score,
      wordCount: comp.wordCount,
    }));
  }, [competitorData]);

  const handleGenerateBrief = (keywordId: string) => {
    setSelectedKeywordId(keywordId);
    generateBrief(
      { keywordId },
      {
        onSuccess: () => {
          setShowBriefDialog(true);
        },
      }
    );
  };

  const handleCopyBrief = () => {
    if (!generatedBrief) return;

    const briefText = `
# ${generatedBrief.title}

${generatedBrief.metaDescription}

## Target Audience
${generatedBrief.targetAudience}

## Tone
${generatedBrief.tone}

## Keywords
- Primary: ${generatedBrief.keywords.primary}
- Secondary: ${generatedBrief.keywords.secondary.join(', ')}
- LSI: ${generatedBrief.keywords.lsi.join(', ')}

## Outline
${generatedBrief.outline.sections.map((section) => `
### ${section.heading}
${section.subheadings.map((sub) => `- ${sub}`).join('\n')}
`).join('\n')}

## Target Word Count
${generatedBrief.targetWordCount} words

## Unique Angle
${generatedBrief.uniqueAngle}
    `.trim();

    navigator.clipboard.writeText(briefText);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'destructive';
      case 'high':
        return 'default';
      case 'medium':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  if (gapsLoading) {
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
        <h2 className="text-3xl font-bold text-gray-900">Content Gap Analyzer</h2>
        <p className="text-gray-600 mt-1">
          Identify missing content opportunities and create strategic briefs
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Gaps</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{gapsData?.total || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Priority</CardTitle>
            <Target className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {gapsData?.gaps.filter((g) => g.priority === 'critical').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Potential Traffic</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {gapsData?.gaps
                .reduce((sum, gap) => sum + gap.estimatedTraffic, 0)
                .toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recommendations</CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {recommendationsData?.total || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="gaps" className="w-full">
        <TabsList>
          <TabsTrigger value="gaps">Content Gaps</TabsTrigger>
          <TabsTrigger value="matrix">Priority Matrix</TabsTrigger>
          <TabsTrigger value="competitors">Competitor Analysis</TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
        </TabsList>

        {/* Content Gaps Tab */}
        <TabsContent value="gaps" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Identified Content Gaps</CardTitle>
              <CardDescription>
                Missing content opportunities ranked by priority
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Intent</TableHead>
                    <TableHead>Format</TableHead>
                    <TableHead>Keywords</TableHead>
                    <TableHead>Search Volume</TableHead>
                    <TableHead>Competitor Coverage</TableHead>
                    <TableHead>Opportunity</TableHead>
                    <TableHead>Est. Traffic</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gapsData?.gaps.map((gap, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{gap.intent}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {gap.format.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>{gap.keywordCount}</TableCell>
                      <TableCell>{gap.totalVolume.toLocaleString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-red-600 h-2 rounded-full"
                              style={{ width: `${gap.competitorCoverage}%` }}
                            />
                          </div>
                          <span className="text-sm">{gap.competitorCoverage}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            gap.opportunityScore >= 80
                              ? 'default'
                              : gap.opportunityScore >= 60
                              ? 'secondary'
                              : 'outline'
                          }
                        >
                          {gap.opportunityScore}
                        </Badge>
                      </TableCell>
                      <TableCell>{gap.estimatedTraffic.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={getPriorityColor(gap.priority)}>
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

        {/* Priority Matrix Tab */}
        <TabsContent value="matrix" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Opportunity vs Competition Matrix</CardTitle>
              <CardDescription>
                Visualize gaps by opportunity score and competitive landscape
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid />
                  <XAxis
                    type="number"
                    dataKey="competition"
                    name="Competitor Coverage"
                    unit="%"
                  />
                  <YAxis
                    type="number"
                    dataKey="opportunity"
                    name="Opportunity Score"
                  />
                  <ZAxis type="number" dataKey="traffic" range={[50, 400]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter
                    data={priorityMatrixData}
                    fill="#3b82f6"
                    shape="circle"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>By Opportunity Score</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={priorityMatrixData.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="opportunity" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>By Estimated Traffic</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={priorityMatrixData.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="traffic" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Competitors Tab */}
        <TabsContent value="competitors" className="space-y-6">
          {selectedKeywordId && competitorData ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Competitor Content Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Domain</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Word Count</TableHead>
                        <TableHead>Format</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {competitorData.competitors.map((comp, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{comp.domain}</TableCell>
                          <TableCell className="max-w-xs truncate">
                            {comp.title}
                          </TableCell>
                          <TableCell>{comp.wordCount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{comp.format}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                comp.score >= 80
                                  ? 'default'
                                  : comp.score >= 60
                                  ? 'secondary'
                                  : 'outline'
                              }
                            >
                              {comp.score}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button size="sm" variant="ghost">
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Competitor Strengths</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {competitorData.competitors.flatMap((comp) =>
                        comp.strengths.slice(0, 2).map((strength, idx) => (
                          <li key={`${comp.domain}-${idx}`} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-green-600 mt-0.5" />
                            <span className="text-sm">{strength}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Opportunities to Differentiate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {competitorData.competitors.flatMap((comp) =>
                        comp.weaknesses.slice(0, 2).map((weakness, idx) => (
                          <li key={`${comp.domain}-${idx}`} className="flex items-start gap-2">
                            <Target className="w-4 h-4 text-orange-600 mt-0.5" />
                            <span className="text-sm">{weakness}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Key Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {competitorData.insights.map((insight, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-blue-600 rounded-full mt-2" />
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-gray-500">
                Select a keyword from the Recommendations tab to see competitor analysis
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            {recommendationsData?.data.map((rec) => (
              <Card key={rec.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant={getPriorityColor(rec.priority)}>
                          {rec.priority}
                        </Badge>
                        <Badge variant="outline">{rec.intent}</Badge>
                        <Badge variant="secondary">
                          {rec.format.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <CardTitle>{rec.title}</CardTitle>
                      <CardDescription className="mt-2">
                        {rec.description}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">Impact</div>
                      <div className="text-2xl font-bold text-green-600">
                        +{rec.estimatedImpact}%
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Key Elements</h4>
                    <div className="flex flex-wrap gap-2">
                      {rec.keyElements.map((element, idx) => (
                        <Badge key={idx} variant="outline">
                          {element}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">
                      Target: {rec.targetWordCount} words
                    </h4>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        handleGenerateBrief(rec.keywordId);
                      }}
                      disabled={generatingBrief}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      {generatingBrief ? 'Generating...' : 'Generate Brief'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setSelectedKeywordId(rec.keywordId)}
                    >
                      View Competitors
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Content Brief Dialog */}
      <Dialog open={showBriefDialog} onOpenChange={setShowBriefDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Content Brief</DialogTitle>
          </DialogHeader>
          {generatedBrief && (
            <div className="space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-bold">{generatedBrief.title}</h3>
                  <p className="text-gray-600 mt-2">{generatedBrief.metaDescription}</p>
                </div>
                <Button onClick={handleCopyBrief} variant="outline">
                  {copiedBrief ? (
                    <Check className="w-4 h-4 mr-2" />
                  ) : (
                    <Copy className="w-4 h-4 mr-2" />
                  )}
                  {copiedBrief ? 'Copied!' : 'Copy Brief'}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-1">Target Audience</h4>
                  <p className="text-sm text-gray-600">{generatedBrief.targetAudience}</p>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Tone</h4>
                  <p className="text-sm text-gray-600">{generatedBrief.tone}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Keywords</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <strong>Primary:</strong> {generatedBrief.keywords.primary}
                  </div>
                  <div>
                    <strong>Secondary:</strong>{' '}
                    {generatedBrief.keywords.secondary.join(', ')}
                  </div>
                  <div>
                    <strong>LSI:</strong> {generatedBrief.keywords.lsi.join(', ')}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Content Outline</h4>
                <div className="space-y-3">
                  {generatedBrief.outline.sections.map((section, idx) => (
                    <div key={idx} className="border-l-2 border-blue-600 pl-4">
                      <h5 className="font-medium">{section.heading}</h5>
                      <ul className="mt-1 space-y-1">
                        {section.subheadings.map((sub, subIdx) => (
                          <li key={subIdx} className="text-sm text-gray-600">
                            {sub}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Unique Angle</h4>
                <p className="text-sm">{generatedBrief.uniqueAngle}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
