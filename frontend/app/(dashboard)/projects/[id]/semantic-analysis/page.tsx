'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Brain, Globe, Target, Sparkles, TrendingUp, Users, MapPin, Building2, Calendar } from 'lucide-react';
import { toast } from 'sonner';

const SUPPORTED_LANGUAGES = [
  { code: 'sv', name: 'Swedish', flag: '🇸🇪' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
  { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
  { code: 'pl', name: 'Polish', flag: '🇵🇱' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
];

interface AnalysisResult {
  language: string;
  word_count: number;
  embeddings?: {
    vector_size: number;
    model: string;
  };
  intent?: {
    primary_intent: string;
    confidence: number;
    scores: Record<string, number>;
    secondary_intents: string[];
  };
  entities?: {
    persons: string[];
    organizations: string[];
    locations: string[];
    dates: string[];
    all_entities: string[];
  };
  quality?: {
    overall_score: number;
    semantic_richness: number;
    coherence_score: number;
    depth_score: number;
    recommendations: string[];
  };
  keyword_relevance?: {
    score: number;
    keyword_density: number;
    semantic_score: number;
    is_relevant: boolean;
    keyword_count: number;
  };
}

export default function SemanticAnalysisPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [content, setContent] = useState('');
  const [language, setLanguage] = useState('en');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [analyzeIntent, setAnalyzeIntent] = useState(true);
  const [analyzeEntities, setAnalyzeEntities] = useState(true);
  const [analyzeQuality, setAnalyzeQuality] = useState(true);
  const [results, setResults] = useState<AnalysisResult | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(
        `http://localhost:8002/analyze`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content,
            language,
            target_keyword: targetKeyword || undefined,
            analyze_intent: analyzeIntent,
            analyze_entities: analyzeEntities,
            analyze_quality: analyzeQuality,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      setResults(data);
      toast.success('Analysis complete!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Analysis failed');
    },
  });

  const getIntentBadgeVariant = (intent: string) => {
    const variants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
      informational: 'default',
      navigational: 'secondary',
      commercial: 'outline',
      transactional: 'destructive',
    };
    return variants[intent] || 'default';
  };

  const getIntentDescription = (intent: string) => {
    const descriptions: Record<string, string> = {
      informational: 'Users want to learn and understand',
      navigational: 'Users searching for specific pages',
      commercial: 'Users researching before buying',
      transactional: 'Users ready to convert',
    };
    return descriptions[intent] || '';
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Brain className="h-8 w-8 text-purple-600" />
          <h1 className="text-3xl font-bold">Semantic Intelligence</h1>
          <Badge variant="outline" className="ml-2">
            <Globe className="h-3 w-3 mr-1" />
            11 Languages
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Advanced multi-language semantic analysis with ML-powered insights
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Content Analysis</CardTitle>
              <CardDescription>
                Analyze content with state-of-the-art NLP models
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Language Selection */}
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <SelectItem key={lang.code} value={lang.code}>
                        <span className="flex items-center gap-2">
                          <span>{lang.flag}</span>
                          <span>{lang.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Content Input */}
              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  placeholder="Enter content to analyze..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-[300px] font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  {content.split(/\s+/).filter(Boolean).length} words • {content.length} characters
                </p>
              </div>

              {/* Target Keyword (Optional) */}
              <div className="space-y-2">
                <Label htmlFor="keyword">Target Keyword (Optional)</Label>
                <Input
                  id="keyword"
                  type="text"
                  placeholder="e.g., seo optimization"
                  value={targetKeyword}
                  onChange={(e) => setTargetKeyword(e.target.value)}
                />
              </div>

              <Separator />

              {/* Analysis Options */}
              <div className="space-y-4">
                <Label>Analysis Options</Label>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="intent">Intent Classification</Label>
                    <p className="text-xs text-muted-foreground">
                      Classify search intent
                    </p>
                  </div>
                  <Switch
                    id="intent"
                    checked={analyzeIntent}
                    onCheckedChange={setAnalyzeIntent}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="entities">Entity Extraction</Label>
                    <p className="text-xs text-muted-foreground">
                      Extract named entities
                    </p>
                  </div>
                  <Switch
                    id="entities"
                    checked={analyzeEntities}
                    onCheckedChange={setAnalyzeEntities}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="quality">Quality Scoring</Label>
                    <p className="text-xs text-muted-foreground">
                      Calculate content quality
                    </p>
                  </div>
                  <Switch
                    id="quality"
                    checked={analyzeQuality}
                    onCheckedChange={setAnalyzeQuality}
                  />
                </div>
              </div>

              {/* Analyze Button */}
              <Button
                onClick={() => analyzeMutation.mutate()}
                disabled={!content || analyzeMutation.isPending}
                className="w-full"
                size="lg"
              >
                {analyzeMutation.isPending ? (
                  <>
                    <Brain className="mr-2 h-4 w-4 animate-pulse" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze Content
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Results */}
        <div className="space-y-4">
          {!results && (
            <Card>
              <CardContent className="text-center text-muted-foreground py-12">
                <Brain className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>Analysis results will appear here</p>
                <p className="text-sm mt-2">Configure options and click Analyze Content</p>
              </CardContent>
            </Card>
          )}

          {results && (
            <>
              {/* Quality Score */}
              {results.quality && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                      Content Quality
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <div className="text-4xl font-bold text-green-600 mb-2">
                        {(results.quality.overall_score * 100).toFixed(1)}%
                      </div>
                      <p className="text-sm text-muted-foreground">Overall Quality Score</p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Semantic Richness</span>
                          <span className="font-medium">
                            {(results.quality.semantic_richness * 100).toFixed(0)}%
                          </span>
                        </div>
                        <Progress value={results.quality.semantic_richness * 100} />
                      </div>

                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Coherence</span>
                          <span className="font-medium">
                            {(results.quality.coherence_score * 100).toFixed(0)}%
                          </span>
                        </div>
                        <Progress value={results.quality.coherence_score * 100} />
                      </div>

                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Depth</span>
                          <span className="font-medium">
                            {(results.quality.depth_score * 100).toFixed(0)}%
                          </span>
                        </div>
                        <Progress value={results.quality.depth_score * 100} />
                      </div>
                    </div>

                    {results.quality.recommendations.length > 0 && (
                      <div className="bg-muted/50 p-3 rounded-lg">
                        <p className="text-sm font-medium mb-2">Recommendations:</p>
                        <ul className="text-sm space-y-1">
                          {results.quality.recommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-purple-600 mt-0.5">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Intent Classification */}
              {results.intent && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-blue-600" />
                      Search Intent
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Badge variant={getIntentBadgeVariant(results.intent.primary_intent)} className="text-lg py-1 px-3">
                          {results.intent.primary_intent}
                        </Badge>
                        <p className="text-sm text-muted-foreground mt-2">
                          {getIntentDescription(results.intent.primary_intent)}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">
                          {(results.intent.confidence * 100).toFixed(0)}%
                        </div>
                        <p className="text-xs text-muted-foreground">Confidence</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {Object.entries(results.intent.scores).map(([intent, score]) => (
                        <div key={intent}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="capitalize">{intent}</span>
                            <span>{(score * 100).toFixed(0)}%</span>
                          </div>
                          <Progress value={score * 100} />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Named Entities */}
              {results.entities && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-orange-600" />
                      Named Entities
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {results.entities.persons.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Persons</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {results.entities.persons.map((person, i) => (
                            <Badge key={i} variant="outline">{person}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {results.entities.organizations.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Organizations</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {results.entities.organizations.map((org, i) => (
                            <Badge key={i} variant="outline">{org}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {results.entities.locations.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Locations</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {results.entities.locations.map((loc, i) => (
                            <Badge key={i} variant="outline">{loc}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {results.entities.all_entities.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No named entities found
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Keyword Relevance */}
              {results.keyword_relevance && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-purple-600" />
                      Keyword Relevance
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-2xl font-bold">
                          {(results.keyword_relevance.score * 100).toFixed(1)}%
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Relevance Score</p>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-2xl font-bold">
                          {results.keyword_relevance.keyword_count}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Keyword Count</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Keyword Density</span>
                        <span>{(results.keyword_relevance.keyword_density * 100).toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Semantic Score</span>
                        <span>{(results.keyword_relevance.semantic_score * 100).toFixed(0)}%</span>
                      </div>
                    </div>

                    {results.keyword_relevance.is_relevant && (
                      <Badge variant="default" className="w-full justify-center">
                        Content is relevant to target keyword
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Embeddings Info */}
              {results.embeddings && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Model Information</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground space-y-1">
                    <div>Model: {results.embeddings.model}</div>
                    <div>Vector Dimensions: {results.embeddings.vector_size}</div>
                    <div>Language: {SUPPORTED_LANGUAGES.find(l => l.code === results.language)?.name}</div>
                    <div>Words Analyzed: {results.word_count}</div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
