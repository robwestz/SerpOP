'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Loader2, Sparkles, CheckCircle, AlertCircle, Copy, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

interface GeneratedContent {
  job_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  content?: string;
  quality_score?: number;
  serp_alignment_score?: number;
  matched_publisher?: {
    domain: string;
    writing_style: string;
    tone: string;
  };
  recommendations?: string[];
  metadata?: {
    word_count: number;
    character_count: number;
    keyword: string;
  };
  generated_at?: string;
  error?: string;
}

export default function BacoPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [formData, setFormData] = useState({
    targetUrl: '',
    targetKeyword: '',
    contentType: 'article',
    wordCount: 800,
    tone: 'professional',
    includeExamples: true,
    serpOptimization: true,
  });

  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Mutation for content generation
  const generateMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch(
        `/api/projects/${projectId}/bacowr/generate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            targetUrl: data.targetUrl,
            targetKeyword: data.targetKeyword,
            contentType: data.contentType,
            wordCount: data.wordCount,
            tone: data.tone,
            includeExamples: data.includeExamples,
            serpOptimization: data.serpOptimization,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Generation failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast.success('Content generation started!');
      setGeneratedContent(data);
      // Start polling for status
      pollStatus(data.job_id);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to start content generation');
    },
  });

  // Poll for generation status
  const pollStatus = async (jobId: string) => {
    setIsPolling(true);
    const maxAttempts = 60; // 3 minutes (60 * 3 seconds)
    let attempts = 0;

    const interval = setInterval(async () => {
      attempts++;

      try {
        const response = await fetch(
          `/api/projects/${projectId}/bacowr/status/${jobId}`,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
          }
        );

        if (!response.ok) throw new Error('Failed to check status');

        const data = await response.json();
        setGeneratedContent(data);

        if (data.status === 'completed') {
          clearInterval(interval);
          setIsPolling(false);
          toast.success('Content generated successfully!');
        } else if (data.status === 'failed') {
          clearInterval(interval);
          setIsPolling(false);
          toast.error(data.error || 'Content generation failed');
        } else if (attempts >= maxAttempts) {
          clearInterval(interval);
          setIsPolling(false);
          toast.error('Generation timed out. Please try again.');
        }
      } catch (error) {
        clearInterval(interval);
        setIsPolling(false);
        toast.error('Failed to check generation status');
      }
    }, 3000); // Poll every 3 seconds
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generateMutation.mutate(formData);
  };

  const handleCopy = () => {
    if (generatedContent?.content) {
      navigator.clipboard.writeText(generatedContent.content);
      toast.success('Content copied to clipboard!');
    }
  };

  const getStatusBadge = (status: GeneratedContent['status']) => {
    const variants = {
      pending: { variant: 'secondary' as const, text: 'Pending', icon: Loader2 },
      processing: { variant: 'default' as const, text: 'Processing...', icon: Loader2 },
      completed: { variant: 'success' as const, text: 'Completed', icon: CheckCircle },
      failed: { variant: 'destructive' as const, text: 'Failed', icon: AlertCircle },
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className={`h-3 w-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
        {config.text}
      </Badge>
    );
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-8 w-8 text-purple-600" />
          <h1 className="text-3xl font-bold">AI Content Generation</h1>
          <Badge variant="default" className="ml-2">KILLER USP</Badge>
        </div>
        <p className="text-muted-foreground">
          Generate SEO-optimized backlink content powered by Claude AI with our proprietary Next-A1 Framework
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle>Content Parameters</CardTitle>
            <CardDescription>
              Configure your AI-generated content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Target URL */}
              <div className="space-y-2">
                <Label htmlFor="targetUrl">Target URL *</Label>
                <Input
                  id="targetUrl"
                  type="url"
                  placeholder="https://example.com/page"
                  value={formData.targetUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, targetUrl: e.target.value })
                  }
                  required
                />
                <p className="text-xs text-muted-foreground">
                  The page you want to create backlink content for
                </p>
              </div>

              {/* Target Keyword */}
              <div className="space-y-2">
                <Label htmlFor="targetKeyword">Target Keyword *</Label>
                <Input
                  id="targetKeyword"
                  placeholder="seo best practices"
                  value={formData.targetKeyword}
                  onChange={(e) =>
                    setFormData({ ...formData, targetKeyword: e.target.value })
                  }
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Primary keyword to optimize for
                </p>
              </div>

              {/* Content Type */}
              <div className="space-y-2">
                <Label htmlFor="contentType">Content Type</Label>
                <Select
                  value={formData.contentType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, contentType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="article">Article</SelectItem>
                    <SelectItem value="blog_post">Blog Post</SelectItem>
                    <SelectItem value="guest_post">Guest Post</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Word Count */}
              <div className="space-y-2">
                <Label htmlFor="wordCount">Word Count: {formData.wordCount}</Label>
                <Input
                  id="wordCount"
                  type="range"
                  min={300}
                  max={3000}
                  step={100}
                  value={formData.wordCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      wordCount: parseInt(e.target.value),
                    })
                  }
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>300 words</span>
                  <span>3000 words</span>
                </div>
              </div>

              {/* Tone */}
              <div className="space-y-2">
                <Label htmlFor="tone">Writing Tone</Label>
                <Select
                  value={formData.tone}
                  onValueChange={(value) =>
                    setFormData({ ...formData, tone: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Options */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="includeExamples">Include Examples</Label>
                    <p className="text-xs text-muted-foreground">
                      Add real-world examples
                    </p>
                  </div>
                  <Switch
                    id="includeExamples"
                    checked={formData.includeExamples}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, includeExamples: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="serpOptimization">SERP Optimization</Label>
                    <p className="text-xs text-muted-foreground">
                      Optimize for search intent
                    </p>
                  </div>
                  <Switch
                    id="serpOptimization"
                    checked={formData.serpOptimization}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, serpOptimization: checked })
                    }
                  />
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full"
                disabled={generateMutation.isPending || isPolling}
                size="lg"
              >
                {generateMutation.isPending || isPolling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isPolling ? 'Generating...' : 'Starting...'}
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Content
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Generated Content */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Generated Content</CardTitle>
                <CardDescription>
                  AI-powered backlink content appears here
                </CardDescription>
              </div>
              {generatedContent && getStatusBadge(generatedContent.status)}
            </div>
          </CardHeader>
          <CardContent>
            {!generatedContent && (
              <div className="text-center text-muted-foreground py-12">
                <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>Your generated content will appear here</p>
                <p className="text-sm mt-2">Fill out the form and click Generate Content</p>
              </div>
            )}

            {generatedContent && generatedContent.status === 'completed' && (
              <div className="space-y-4">
                {/* Quality Scores */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <TrendingUp className="h-4 w-4" />
                      Quality Score
                    </div>
                    <div className="text-2xl font-bold text-green-600">
                      {generatedContent.quality_score
                        ? (generatedContent.quality_score * 100).toFixed(1)
                        : '0'}%
                    </div>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <TrendingUp className="h-4 w-4" />
                      SERP Alignment
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                      {generatedContent.serp_alignment_score
                        ? (generatedContent.serp_alignment_score * 100).toFixed(1)
                        : '0'}%
                    </div>
                  </div>
                </div>

                {/* Metadata */}
                {generatedContent.metadata && (
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>Words: {generatedContent.metadata.word_count}</span>
                    <span>•</span>
                    <span>Characters: {generatedContent.metadata.character_count}</span>
                  </div>
                )}

                {/* Recommendations */}
                {generatedContent.recommendations && generatedContent.recommendations.length > 0 && (
                  <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>
                      <div className="font-semibold mb-2">Recommendations:</div>
                      <ul className="list-disc list-inside space-y-1">
                        {generatedContent.recommendations.map((rec: string, i: number) => (
                          <li key={i} className="text-sm">{rec}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Content */}
                <div className="border rounded-lg overflow-hidden">
                  <Textarea
                    value={generatedContent.content}
                    readOnly
                    className="min-h-[400px] font-mono text-sm border-0 focus-visible:ring-0"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleCopy}
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Copy to Clipboard
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setGeneratedContent(null);
                      setFormData({
                        targetUrl: '',
                        targetKeyword: '',
                        contentType: 'article',
                        wordCount: 800,
                        tone: 'professional',
                        includeExamples: true,
                        serpOptimization: true,
                      });
                    }}
                  >
                    Generate New
                  </Button>
                </div>
              </div>
            )}

            {generatedContent && generatedContent.status === 'failed' && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {generatedContent.error || 'Content generation failed. Please try again.'}
                </AlertDescription>
              </Alert>
            )}

            {generatedContent && (generatedContent.status === 'pending' || generatedContent.status === 'processing') && (
              <div className="text-center py-12">
                <Loader2 className="h-12 w-12 mx-auto mb-4 animate-spin text-purple-600" />
                <p className="font-medium">Generating your content...</p>
                <p className="text-sm text-muted-foreground mt-2">
                  This may take 15-30 seconds
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
