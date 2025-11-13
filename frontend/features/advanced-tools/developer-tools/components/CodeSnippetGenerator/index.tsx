/**
 * Code Snippet Generator Component
 * Generate code snippets for API requests in multiple languages
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Code,
  Copy,
  CheckCircle,
  Download,
  Settings,
  Play,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import Editor from '@monaco-editor/react';
import { developerAPIService } from '../../services/developer-api.service';
import type { CodeLanguage, HTTPMethod, CodeSnippetConfig } from '../../types';

// ============================================================================
// Language Selector Component
// ============================================================================

const languages: { value: CodeLanguage; label: string; icon: string }[] = [
  { value: 'curl', label: 'cURL', icon: '🔧' },
  { value: 'javascript', label: 'JavaScript', icon: '🟨' },
  { value: 'typescript', label: 'TypeScript', icon: '🔵' },
  { value: 'python', label: 'Python', icon: '🐍' },
  { value: 'php', label: 'PHP', icon: '🐘' },
  { value: 'ruby', label: 'Ruby', icon: '💎' },
  { value: 'go', label: 'Go', icon: '🐹' },
  { value: 'java', label: 'Java', icon: '☕' },
  { value: 'csharp', label: 'C#', icon: '🔷' },
];

// ============================================================================
// Parameter Editor Component
// ============================================================================

const ParameterEditor: React.FC<{
  parameters: Record<string, any>;
  onChange: (params: Record<string, any>) => void;
}> = ({ parameters, onChange }) => {
  const [paramList, setParamList] = useState<Array<{ key: string; value: string }>>(
    Object.entries(parameters).map(([key, value]) => ({
      key,
      value: String(value),
    }))
  );

  const updateParam = (index: number, field: 'key' | 'value', value: string) => {
    const newParams = [...paramList];
    newParams[index][field] = value;
    setParamList(newParams);

    const paramsObj = newParams
      .filter((p) => p.key && p.value)
      .reduce((acc, p) => ({ ...acc, [p.key]: p.value }), {});
    onChange(paramsObj);
  };

  const addParam = () => {
    setParamList([...paramList, { key: '', value: '' }]);
  };

  const removeParam = (index: number) => {
    const newParams = paramList.filter((_, i) => i !== index);
    setParamList(newParams);

    const paramsObj = newParams
      .filter((p) => p.key && p.value)
      .reduce((acc, p) => ({ ...acc, [p.key]: p.value }), {});
    onChange(paramsObj);
  };

  return (
    <div className="space-y-2">
      {paramList.map((param, index) => (
        <div key={index} className="flex gap-2">
          <Input
            placeholder="Parameter name"
            value={param.key}
            onChange={(e) => updateParam(index, 'key', e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Value"
            value={param.value}
            onChange={(e) => updateParam(index, 'value', e.target.value)}
            className="flex-1"
          />
          <Button size="icon" variant="ghost" onClick={() => removeParam(index)}>
            ✕
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addParam} className="w-full">
        + Add Parameter
      </Button>
    </div>
  );
};

// ============================================================================
// Generated Snippet Display Component
// ============================================================================

const SnippetDisplay: React.FC<{
  code: string;
  language: CodeLanguage;
  onCopy: () => void;
  onDownload: () => void;
}> = ({ code, language, onCopy, onDownload }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy();
    } catch (error) {
      toast.error('Failed to copy');
    }
  };

  return (
    <div className="relative group">
      <div className="absolute top-2 right-2 z-10 flex gap-2">
        <Button size="sm" variant="secondary" onClick={handleCopy}>
          {copied ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
        <Button size="sm" variant="secondary" onClick={onDownload}>
          <Download className="h-4 w-4" />
        </Button>
      </div>
      <SyntaxHighlighter
        language={language}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          borderRadius: '0.5rem',
          fontSize: '0.875rem',
          minHeight: '400px',
        }}
        showLineNumbers
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};

// ============================================================================
// Quick Templates Component
// ============================================================================

const QuickTemplates: React.FC<{
  onSelect: (config: Partial<CodeSnippetConfig>) => void;
}> = ({ onSelect }) => {
  const templates = [
    {
      name: 'Get Keywords',
      config: {
        endpoint: '/api/v3/keywords',
        method: 'GET' as HTTPMethod,
        parameters: { limit: '10', page: '1' },
      },
    },
    {
      name: 'Create Project',
      config: {
        endpoint: '/api/v3/projects',
        method: 'POST' as HTTPMethod,
        body: {
          name: 'My Project',
          domain: 'example.com',
        },
      },
    },
    {
      name: 'Get Rankings',
      config: {
        endpoint: '/api/v3/rankings',
        method: 'GET' as HTTPMethod,
        parameters: { project_id: '123', keyword_id: '456' },
      },
    },
    {
      name: 'Run Audit',
      config: {
        endpoint: '/api/v3/audits',
        method: 'POST' as HTTPMethod,
        body: {
          url: 'https://example.com',
          options: {
            mobile: true,
            desktop: true,
          },
        },
      },
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {templates.map((template) => (
        <Button
          key={template.name}
          variant="outline"
          onClick={() => onSelect(template.config)}
          className="h-auto py-3 flex flex-col items-start"
        >
          <div className="font-medium">{template.name}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {template.config.method} {template.config.endpoint}
          </div>
        </Button>
      ))}
    </div>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function CodeSnippetGenerator() {
  const [config, setConfig] = useState<CodeSnippetConfig>({
    endpoint: '/api/v3/keywords',
    method: 'GET',
    parameters: {},
    headers: {
      'Content-Type': 'application/json',
    },
    authType: 'api-key',
    language: 'curl',
  });

  const [bodyJson, setBodyJson] = useState('{}');
  const [generatedCode, setGeneratedCode] = useState<string>('');

  // Generate snippet mutation
  const generateSnippet = useMutation({
    mutationFn: async () => {
      let body;
      try {
        body = bodyJson ? JSON.parse(bodyJson) : undefined;
      } catch (e) {
        throw new Error('Invalid JSON in request body');
      }

      return developerAPIService.generateCodeSnippet({
        ...config,
        body,
      });
    },
    onSuccess: (data) => {
      setGeneratedCode(data.code);
      toast.success('Code snippet generated');
    },
    onError: (error: Error) => {
      toast.error('Failed to generate snippet', {
        description: error.message,
      });
    },
  });

  // Auto-generate on config change
  useEffect(() => {
    if (config.endpoint) {
      generateSnippet.mutate();
    }
  }, [config.endpoint, config.method, config.language, config.authType]);

  const handleGenerate = () => {
    generateSnippet.mutate();
  };

  const handleCopy = () => {
    toast.success('Copied to clipboard');
  };

  const handleDownload = () => {
    const extensions: Record<CodeLanguage, string> = {
      curl: 'sh',
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      php: 'php',
      ruby: 'rb',
      go: 'go',
      java: 'java',
      csharp: 'cs',
      bash: 'sh',
      shell: 'sh',
    };

    const ext = extensions[config.language] || 'txt';
    const blob = new Blob([generatedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snippet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success('Downloaded snippet');
  };

  const handleTemplateSelect = (templateConfig: Partial<CodeSnippetConfig>) => {
    setConfig((prev) => ({ ...prev, ...templateConfig }));
    if (templateConfig.body) {
      setBodyJson(JSON.stringify(templateConfig.body, null, 2));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Code className="h-6 w-6" />
          <h1 className="text-3xl font-bold">Code Snippet Generator</h1>
        </div>
        <p className="text-muted-foreground">
          Generate ready-to-use code snippets for API requests in your favorite language
        </p>
      </div>

      {/* Quick Templates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Quick Templates
          </CardTitle>
          <CardDescription>Start with a common API request</CardDescription>
        </CardHeader>
        <CardContent>
          <QuickTemplates onSelect={handleTemplateSelect} />
        </CardContent>
      </Card>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Language */}
              <div className="space-y-2">
                <Label>Language</Label>
                <Select
                  value={config.language}
                  onValueChange={(value) =>
                    setConfig({ ...config, language: value as CodeLanguage })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.value} value={lang.value}>
                        <span className="flex items-center gap-2">
                          <span>{lang.icon}</span>
                          <span>{lang.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              {/* Method & Endpoint */}
              <div className="space-y-2">
                <Label>HTTP Method</Label>
                <Select
                  value={config.method}
                  onValueChange={(value) =>
                    setConfig({ ...config, method: value as HTTPMethod })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Endpoint</Label>
                <Input
                  value={config.endpoint}
                  onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
                  placeholder="/api/v3/..."
                />
              </div>

              <Separator />

              {/* Authentication */}
              <div className="space-y-2">
                <Label>Authentication</Label>
                <Select
                  value={config.authType}
                  onValueChange={(value) =>
                    setConfig({
                      ...config,
                      authType: value as 'api-key' | 'bearer-token',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="api-key">API Key</SelectItem>
                    <SelectItem value="bearer-token">Bearer Token</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Parameters & Body */}
          <Card>
            <Tabs defaultValue="parameters">
              <CardHeader>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="parameters">Parameters</TabsTrigger>
                  <TabsTrigger value="body">Body</TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent>
                <TabsContent value="parameters" className="mt-0">
                  <ParameterEditor
                    parameters={config.parameters || {}}
                    onChange={(params) => setConfig({ ...config, parameters: params })}
                  />
                </TabsContent>

                <TabsContent value="body" className="mt-0">
                  <div className="space-y-2">
                    <Label>Request Body (JSON)</Label>
                    <Editor
                      height="200px"
                      defaultLanguage="json"
                      value={bodyJson}
                      onChange={(value) => setBodyJson(value || '{}')}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        scrollBeyondLastLine: false,
                      }}
                    />
                  </div>
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={generateSnippet.isPending}
            className="w-full"
            size="lg"
          >
            <Play className="h-4 w-4 mr-2" />
            {generateSnippet.isPending ? 'Generating...' : 'Generate Snippet'}
          </Button>
        </div>

        {/* Generated Code Panel */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Generated Code</CardTitle>
                  <CardDescription className="mt-1">
                    {languages.find((l) => l.value === config.language)?.label} snippet for{' '}
                    <Badge variant="outline" className="ml-1">
                      {config.method}
                    </Badge>
                    <code className="ml-1 text-xs">{config.endpoint}</code>
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopy()}
                    disabled={!generatedCode}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownload()}
                    disabled={!generatedCode}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {generatedCode ? (
                <SnippetDisplay
                  code={generatedCode}
                  language={config.language}
                  onCopy={handleCopy}
                  onDownload={handleDownload}
                />
              ) : (
                <div className="h-[400px] flex items-center justify-center text-muted-foreground border rounded-lg">
                  <div className="text-center">
                    <Code className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Configure your request and generate a snippet</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Use quick templates to get started with common API requests</li>
            <li>• Code snippets are automatically generated as you configure the request</li>
            <li>• Copy the generated code directly to your project</li>
            <li>• Download snippets as files for offline use</li>
            <li>• All snippets include proper authentication and error handling</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
