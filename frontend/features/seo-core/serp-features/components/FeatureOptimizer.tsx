/**
 * Feature Optimizer Component
 * Provides feature-specific recommendations and optimization guidance
 */

'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Lightbulb,
  CheckCircle2,
  Circle,
  AlertCircle,
  Code,
  FileText,
  TrendingUp,
  Clock,
  Zap,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { useOptimizationRecommendations, useGenerateSchema } from '../hooks';
import {
  SERPFeatureType,
  OptimizationRecommendation,
  ActionItem,
  SchemaMarkup,
} from '../types';

interface FeatureOptimizerProps {
  projectId: string;
  keywordId: string;
  keyword: string;
  featureType: SERPFeatureType;
  currentPosition?: number;
  onImplement?: (recommendationId: string) => void;
}

export function FeatureOptimizer({
  projectId,
  keywordId,
  keyword,
  featureType,
  currentPosition,
  onImplement,
}: FeatureOptimizerProps) {
  const [completedActions, setCompletedActions] = useState<Set<string>>(new Set());
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [schemaData, setSchemaData] = useState<SchemaMarkup | null>(null);

  // Fetch recommendations
  const { data: recommendations, isLoading } = useOptimizationRecommendations(
    projectId,
    keywordId,
    featureType
  );

  const { mutate: generateSchema, isPending: generatingSchema } =
    useGenerateSchema(projectId);

  // Calculate success probability
  const successProbability = useMemo(() => {
    if (!recommendations || recommendations.length === 0) return 0;

    const completedCount = recommendations.filter((rec) =>
      rec.implementation.steps.every((step, idx) =>
        completedActions.has(`${rec.id}-${idx}`)
      )
    ).length;

    const baseScore = 40;
    const completionBonus = (completedCount / recommendations.length) * 40;
    const qualityBonus = recommendations.reduce(
      (sum, rec) => sum + rec.expectedImpact * 0.2,
      0
    );

    return Math.min(100, baseScore + completionBonus + qualityBonus);
  }, [recommendations, completedActions]);

  // Group recommendations by priority
  const groupedRecommendations = useMemo(() => {
    if (!recommendations) return { critical: [], high: [], medium: [], low: [] };

    return recommendations.reduce(
      (acc, rec) => {
        acc[rec.priority].push(rec);
        return acc;
      },
      { critical: [], high: [], medium: [], low: [] } as Record<
        string,
        OptimizationRecommendation[]
      >
    );
  }, [recommendations]);

  const handleActionToggle = (recommendationId: string, stepIndex: number) => {
    const actionId = `${recommendationId}-${stepIndex}`;
    setCompletedActions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(actionId)) {
        newSet.delete(actionId);
      } else {
        newSet.add(actionId);
      }
      return newSet;
    });
  };

  const handleCopyCode = (code: string, type: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(type);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleGenerateSchema = () => {
    generateSchema(
      {
        keywordId,
        featureType,
        contentData: {},
      },
      {
        onSuccess: (data) => {
          setSchemaData(data);
        },
      }
    );
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'high':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getEffortBadgeVariant = (effort: string) => {
    switch (effort) {
      case 'low':
        return 'default';
      case 'medium':
        return 'secondary';
      case 'high':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Feature Optimizer</h2>
        <p className="text-gray-600 mt-1">
          Optimize for <span className="font-semibold">{keyword}</span> -{' '}
          <span className="font-semibold">{featureType.replace(/_/g, ' ')}</span>
        </p>
      </div>

      {/* Success Probability Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Success Probability
          </CardTitle>
          <CardDescription>
            Estimated likelihood of achieving this SERP feature
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-blue-600">
                {successProbability.toFixed(0)}%
              </span>
              <Badge
                variant={
                  successProbability >= 70
                    ? 'default'
                    : successProbability >= 40
                    ? 'secondary'
                    : 'destructive'
                }
              >
                {successProbability >= 70
                  ? 'High'
                  : successProbability >= 40
                  ? 'Medium'
                  : 'Low'}
              </Badge>
            </div>
            <Progress value={successProbability} className="h-3" />
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-gray-500">Current Position</div>
                <div className="font-semibold">
                  {currentPosition ? `#${currentPosition}` : 'Not ranked'}
                </div>
              </div>
              <div>
                <div className="text-gray-500">Actions Completed</div>
                <div className="font-semibold">
                  {completedActions.size} / {recommendations?.reduce((sum, rec) => sum + rec.implementation.steps.length, 0) || 0}
                </div>
              </div>
              <div>
                <div className="text-gray-500">Recommendations</div>
                <div className="font-semibold">{recommendations?.length || 0}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">
            All ({recommendations?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="critical">
            Critical ({groupedRecommendations.critical.length})
          </TabsTrigger>
          <TabsTrigger value="high">
            High ({groupedRecommendations.high.length})
          </TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="technical">Technical</TabsTrigger>
          <TabsTrigger value="schema">Schema</TabsTrigger>
        </TabsList>

        {/* All Recommendations */}
        <TabsContent value="all" className="space-y-4">
          {recommendations?.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              completedActions={completedActions}
              onActionToggle={handleActionToggle}
              onCopyCode={handleCopyCode}
              copiedCode={copiedCode}
              onImplement={onImplement}
            />
          ))}
        </TabsContent>

        {/* Critical Recommendations */}
        <TabsContent value="critical" className="space-y-4">
          {groupedRecommendations.critical.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              completedActions={completedActions}
              onActionToggle={handleActionToggle}
              onCopyCode={handleCopyCode}
              copiedCode={copiedCode}
              onImplement={onImplement}
            />
          ))}
        </TabsContent>

        {/* High Priority */}
        <TabsContent value="high" className="space-y-4">
          {groupedRecommendations.high.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              completedActions={completedActions}
              onActionToggle={handleActionToggle}
              onCopyCode={handleCopyCode}
              copiedCode={copiedCode}
              onImplement={onImplement}
            />
          ))}
        </TabsContent>

        {/* Content Recommendations */}
        <TabsContent value="content" className="space-y-4">
          {recommendations
            ?.filter((rec) => rec.category === 'content')
            .map((rec) => (
              <RecommendationCard
                key={rec.id}
                recommendation={rec}
                completedActions={completedActions}
                onActionToggle={handleActionToggle}
                onCopyCode={handleCopyCode}
                copiedCode={copiedCode}
                onImplement={onImplement}
              />
            ))}
        </TabsContent>

        {/* Technical Recommendations */}
        <TabsContent value="technical" className="space-y-4">
          {recommendations
            ?.filter((rec) => rec.category === 'technical')
            .map((rec) => (
              <RecommendationCard
                key={rec.id}
                recommendation={rec}
                completedActions={completedActions}
                onActionToggle={handleActionToggle}
                onCopyCode={handleCopyCode}
                copiedCode={copiedCode}
                onImplement={onImplement}
              />
            ))}
        </TabsContent>

        {/* Schema Recommendations */}
        <TabsContent value="schema" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Schema Markup Generator</CardTitle>
              <CardDescription>
                Generate structured data to improve your chances
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleGenerateSchema} disabled={generatingSchema}>
                <Code className="w-4 h-4 mr-2" />
                {generatingSchema ? 'Generating...' : 'Generate Schema Markup'}
              </Button>

              {schemaData && (
                <div className="mt-4 space-y-4">
                  <div className="relative">
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                      {schemaData.code}
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-2 right-2"
                      onClick={() => handleCopyCode(schemaData.code, 'schema')}
                    >
                      {copiedCode === 'schema' ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>

                  {!schemaData.validation.isValid && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        {schemaData.validation.errors.join(', ')}
                      </AlertDescription>
                    </Alert>
                  )}

                  {schemaData.validation.warnings.length > 0 && (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        {schemaData.validation.warnings.join(', ')}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {recommendations
            ?.filter((rec) => rec.category === 'schema')
            .map((rec) => (
              <RecommendationCard
                key={rec.id}
                recommendation={rec}
                completedActions={completedActions}
                onActionToggle={handleActionToggle}
                onCopyCode={handleCopyCode}
                copiedCode={copiedCode}
                onImplement={onImplement}
              />
            ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Recommendation Card Component
interface RecommendationCardProps {
  recommendation: OptimizationRecommendation;
  completedActions: Set<string>;
  onActionToggle: (recommendationId: string, stepIndex: number) => void;
  onCopyCode: (code: string, type: string) => void;
  copiedCode: string | null;
  onImplement?: (recommendationId: string) => void;
}

function RecommendationCard({
  recommendation,
  completedActions,
  onActionToggle,
  onCopyCode,
  copiedCode,
  onImplement,
}: RecommendationCardProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const isCompleted = recommendation.implementation.steps.every((step, idx) =>
    completedActions.has(`${recommendation.id}-${idx}`)
  );

  return (
    <Card className={isCompleted ? 'border-green-200 bg-green-50' : ''}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={getPriorityColor(recommendation.priority)}>
                {recommendation.priority}
              </Badge>
              <Badge variant="outline">{recommendation.category}</Badge>
              <Badge variant={recommendation.effort === 'low' ? 'default' : recommendation.effort === 'medium' ? 'secondary' : 'destructive'}>
                {recommendation.effort} effort
              </Badge>
            </div>
            <CardTitle className="flex items-center gap-2">
              {isCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              ) : (
                <Circle className="w-5 h-5 text-gray-400" />
              )}
              {recommendation.title}
            </CardTitle>
            <CardDescription className="mt-2">
              {recommendation.description}
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Expected Impact</div>
            <div className="text-2xl font-bold text-blue-600">
              +{recommendation.expectedImpact}%
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Implementation Steps */}
        <div>
          <h4 className="font-semibold mb-2 flex items-center gap-2">
            <Lightbulb className="w-4 h-4" />
            Implementation Checklist
          </h4>
          <div className="space-y-2">
            {recommendation.implementation.steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <Checkbox
                  checked={completedActions.has(`${recommendation.id}-${idx}`)}
                  onCheckedChange={() => onActionToggle(recommendation.id, idx)}
                  className="mt-1"
                />
                <span
                  className={
                    completedActions.has(`${recommendation.id}-${idx}`)
                      ? 'line-through text-gray-500'
                      : ''
                  }
                >
                  {step}
                </span>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Code Examples */}
        {recommendation.implementation.codeExample && (
          <div>
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <Code className="w-4 h-4" />
              Code Example
            </h4>
            <div className="relative">
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                {recommendation.implementation.codeExample}
              </pre>
              <Button
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2 text-white hover:bg-gray-800"
                onClick={() =>
                  onCopyCode(recommendation.implementation.codeExample!, 'code')
                }
              >
                {copiedCode === 'code' ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Resources */}
        {recommendation.implementation.resources.length > 0 && (
          <div>
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Resources
            </h4>
            <div className="space-y-1">
              {recommendation.implementation.resources.map((resource, idx) => (
                <a
                  key={idx}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm"
                >
                  <ExternalLink className="w-3 h-3" />
                  {resource.title}
                </a>
              ))}
            </div>
          </div>
        )}

        <Separator />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {recommendation.implementation.estimatedTime}
            </div>
            <div className="flex items-center gap-1">
              <Zap className="w-4 h-4" />
              {recommendation.successProbability}% success rate
            </div>
          </div>
          {onImplement && (
            <Button
              onClick={() => onImplement(recommendation.id)}
              disabled={isCompleted}
            >
              {isCompleted ? 'Completed' : 'Mark as Implemented'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
