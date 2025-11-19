/**
 * API Documentation Component
 * Interactive API documentation browser with endpoint explorer, examples, and try-it-out functionality
 */

'use client';

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  BookOpen,
  Code,
  Play,
  Copy,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Lock,
  Zap,
  FileJson,
  Terminal,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { developerAPIService } from '../../services/developer-api.service';
import type { APIEndpoint, APIEndpointCategory, APIVersion, CodeLanguage, HTTPMethod } from '../../types';

// ============================================================================
// Method Badge Component
// ============================================================================

const MethodBadge: React.FC<{ method: HTTPMethod }> = ({ method }) => {
  const colors = {
    GET: 'bg-green-500/10 text-green-500 hover:bg-green-500/20',
    POST: 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20',
    PUT: 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20',
    PATCH: 'bg-orange-500/10 text-orange-500 hover:bg-orange-500/20',
    DELETE: 'bg-red-500/10 text-red-500 hover:bg-red-500/20',
  };

  return (
    <Badge variant="outline" className={`font-mono font-bold ${colors[method]}`}>
      {method}
    </Badge>
  );
};

// ============================================================================
// Endpoint Item Component
// ============================================================================

const EndpointItem: React.FC<{
  endpoint: APIEndpoint;
  isSelected: boolean;
  onClick: () => void;
}> = ({ endpoint, isSelected, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
        isSelected
          ? 'bg-primary/10 border-l-2 border-primary'
          : 'hover:bg-muted/50 border-l-2 border-transparent'
      }`}
    >
      <div className="flex items-center gap-2 mb-1">
        <MethodBadge method={endpoint.method} />
        <span className="text-sm font-medium">{endpoint.title}</span>
      </div>
      <code className="text-xs text-muted-foreground">{endpoint.path}</code>
    </button>
  );
};

// ============================================================================
// Category Sidebar Component
// ============================================================================

const CategorySidebar: React.FC<{
  categories: APIEndpointCategory[];
  selectedEndpoint: APIEndpoint | null;
  onSelectEndpoint: (endpoint: APIEndpoint) => void;
}> = ({ categories, selectedEndpoint, onSelectEndpoint }) => {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(categories.map((c) => c.id))
  );

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  return (
    <ScrollArea className="h-[calc(100vh-200px)]">
      <div className="space-y-2 pr-4">
        {categories.map((category) => {
          const isExpanded = expandedCategories.has(category.id);

          return (
            <div key={category.id} className="space-y-1">
              <button
                onClick={() => toggleCategory(category.id)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                  <span className="font-medium">{category.name}</span>
                  <Badge variant="secondary">{category.endpoints.length}</Badge>
                </div>
              </button>

              {isExpanded && (
                <div className="ml-4 space-y-1">
                  {category.endpoints.map((endpoint) => (
                    <EndpointItem
                      key={endpoint.id}
                      endpoint={endpoint}
                      isSelected={selectedEndpoint?.id === endpoint.id}
                      onClick={() => onSelectEndpoint(endpoint)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
};

// ============================================================================
// Code Example Component
// ============================================================================

const CodeExample: React.FC<{
  code: string;
  language: CodeLanguage;
  title?: string;
}> = ({ code, language, title }) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy');
    }
  };

  return (
    <div className="relative group">
      {title && <p className="text-sm font-medium mb-2">{title}</p>}
      <div className="relative rounded-lg overflow-hidden">
        <Button
          size="sm"
          variant="ghost"
          className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={copyToClipboard}
        >
          {copied ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

// ============================================================================
// Try It Out Component
// ============================================================================

const TryItOut: React.FC<{ endpoint: APIEndpoint }> = ({ endpoint }) => {
  const [parameters, setParameters] = useState<Record<string, any>>({});
  const [body, setBody] = useState<string>('');
  const [headers, setHeaders] = useState<Record<string, string>>({});
  const [response, setResponse] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const executeRequest = async () => {
    setIsExecuting(true);
    try {
      const result = await developerAPIService.tryEndpoint(endpoint.id, {
        parameters,
        body: body ? JSON.parse(body) : undefined,
        headers,
      });
      setResponse(result);
      toast.success('Request executed successfully');
    } catch (error) {
      toast.error('Request failed');
      setResponse({
        statusCode: 500,
        body: { error: (error as Error).message },
      });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Parameters */}
      {endpoint.parameters.length > 0 && (
        <div>
          <h4 className="text-sm font-medium mb-2">Parameters</h4>
          <div className="space-y-2">
            {endpoint.parameters.map((param) => (
              <div key={param.name} className="flex items-center gap-2">
                <Input
                  placeholder={`${param.name} (${param.type})`}
                  value={parameters[param.name] || ''}
                  onChange={(e) =>
                    setParameters((prev) => ({ ...prev, [param.name]: e.target.value }))
                  }
                />
                {param.required && <Badge variant="destructive">Required</Badge>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Request Body */}
      {endpoint.requestBody && (
        <div>
          <h4 className="text-sm font-medium mb-2">Request Body (JSON)</h4>
          <textarea
            className="w-full h-32 p-2 font-mono text-sm border rounded-lg bg-muted"
            placeholder="Enter JSON body..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
      )}

      {/* Execute Button */}
      <Button onClick={executeRequest} disabled={isExecuting} className="w-full">
        <Play className="h-4 w-4 mr-2" />
        {isExecuting ? 'Executing...' : 'Execute Request'}
      </Button>

      {/* Response */}
      {response && (
        <div>
          <h4 className="text-sm font-medium mb-2">Response</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge
                variant={response.statusCode < 400 ? 'default' : 'destructive'}
              >
                {response.statusCode}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {response.responseTime}ms
              </span>
            </div>
            <CodeExample
              code={JSON.stringify(response.body, null, 2)}
              language="json"
            />
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Endpoint Detail Component
// ============================================================================

const EndpointDetail: React.FC<{ endpoint: APIEndpoint }> = ({ endpoint }) => {
  const [selectedLanguage, setSelectedLanguage] = useState<CodeLanguage>('curl');

  const availableLanguages: CodeLanguage[] = ['curl', 'javascript', 'python', 'php'];

  const getExampleForLanguage = (language: CodeLanguage) => {
    const example = endpoint.examples.find((ex) => ex.language === language);
    return example?.code || '// No example available';
  };

  return (
    <ScrollArea className="h-[calc(100vh-200px)]">
      <div className="space-y-6 pr-4">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <MethodBadge method={endpoint.method} />
            <Badge variant="outline">{endpoint.version}</Badge>
            {endpoint.deprecated && (
              <Badge variant="destructive">Deprecated</Badge>
            )}
          </div>
          <h2 className="text-2xl font-bold mb-2">{endpoint.title}</h2>
          <code className="text-sm bg-muted px-2 py-1 rounded">{endpoint.path}</code>
          <p className="mt-4 text-muted-foreground">{endpoint.description}</p>
        </div>

        <Separator />

        {/* Authentication */}
        {endpoint.authentication.required && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Authentication
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Type:</span>
                  <Badge>{endpoint.authentication.type}</Badge>
                </div>
                {endpoint.authentication.scopes && (
                  <div>
                    <span className="text-sm font-medium">Required Scopes:</span>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {endpoint.authentication.scopes.map((scope) => (
                        <Badge key={scope} variant="outline">
                          {scope}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Rate Limit */}
        {endpoint.rateLimit && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Rate Limit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                <span className="font-medium">{endpoint.rateLimit.limit}</span> requests per{' '}
                <span className="font-medium">{endpoint.rateLimit.window}</span>
              </p>
            </CardContent>
          </Card>
        )}

        {/* Tabs for Details */}
        <Tabs defaultValue="parameters">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="parameters">Parameters</TabsTrigger>
            <TabsTrigger value="request">Request</TabsTrigger>
            <TabsTrigger value="response">Response</TabsTrigger>
            <TabsTrigger value="examples">Examples</TabsTrigger>
          </TabsList>

          {/* Parameters Tab */}
          <TabsContent value="parameters" className="space-y-4">
            {endpoint.parameters.length > 0 ? (
              <div className="space-y-4">
                {endpoint.parameters.map((param) => (
                  <Card key={param.name}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <code className="text-sm font-mono font-bold">{param.name}</code>
                        <div className="flex gap-2">
                          <Badge variant="outline">{param.type}</Badge>
                          <Badge variant="secondary">{param.in}</Badge>
                          {param.required && (
                            <Badge variant="destructive">Required</Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {param.description}
                      </p>
                      {param.example && (
                        <div className="text-xs">
                          <span className="font-medium">Example:</span>{' '}
                          <code className="bg-muted px-1 py-0.5 rounded">
                            {JSON.stringify(param.example)}
                          </code>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No parameters required
              </p>
            )}
          </TabsContent>

          {/* Request Tab */}
          <TabsContent value="request" className="space-y-4">
            {endpoint.requestBody ? (
              <Card>
                <CardHeader>
                  <CardTitle>Request Body</CardTitle>
                  <CardDescription>{endpoint.requestBody.contentType}</CardDescription>
                </CardHeader>
                <CardContent>
                  <CodeExample
                    code={JSON.stringify(endpoint.requestBody.example || {}, null, 2)}
                    language="json"
                  />
                </CardContent>
              </Card>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No request body required
              </p>
            )}
          </TabsContent>

          {/* Response Tab */}
          <TabsContent value="response" className="space-y-4">
            {endpoint.responses.map((response) => (
              <Card key={response.statusCode}>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={response.statusCode < 400 ? 'default' : 'destructive'}
                    >
                      {response.statusCode}
                    </Badge>
                    <CardTitle className="text-base">{response.description}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {response.example && (
                    <CodeExample
                      code={JSON.stringify(response.example, null, 2)}
                      language="json"
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Examples Tab */}
          <TabsContent value="examples" className="space-y-4">
            <div className="flex justify-end mb-4">
              <Select
                value={selectedLanguage}
                onValueChange={(value) => setSelectedLanguage(value as CodeLanguage)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableLanguages.map((lang) => (
                    <SelectItem key={lang} value={lang}>
                      {lang.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <CodeExample
              code={getExampleForLanguage(selectedLanguage)}
              language={selectedLanguage}
            />
          </TabsContent>
        </Tabs>

        {/* Try It Out */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Terminal className="h-5 w-5" />
              Try It Out
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TryItOut endpoint={endpoint} />
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function APIDocumentation() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVersion, setSelectedVersion] = useState<APIVersion>('v3');
  const [selectedEndpoint, setSelectedEndpoint] = useState<APIEndpoint | null>(null);

  // Fetch categories
  const { data: categories, isLoading } = useQuery({
    queryKey: ['api-categories'],
    queryFn: () => developerAPIService.getAPICategories(),
  });

  // Filter endpoints by search and version
  const filteredCategories = useMemo(() => {
    if (!categories) return [];

    return categories
      .map((category) => ({
        ...category,
        endpoints: category.endpoints.filter(
          (endpoint) =>
            endpoint.version === selectedVersion &&
            (endpoint.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
              endpoint.path.toLowerCase().includes(searchQuery.toLowerCase()))
        ),
      }))
      .filter((category) => category.endpoints.length > 0);
  }, [categories, searchQuery, selectedVersion]);

  // Auto-select first endpoint
  React.useEffect(() => {
    if (filteredCategories.length > 0 && !selectedEndpoint) {
      setSelectedEndpoint(filteredCategories[0].endpoints[0]);
    }
  }, [filteredCategories, selectedEndpoint]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <BookOpen className="h-6 w-6" />
          <h1 className="text-3xl font-bold">API Documentation</h1>
        </div>
        <p className="text-muted-foreground">
          Explore our comprehensive API with interactive examples and try-it-out functionality
        </p>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search endpoints..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={selectedVersion}
              onValueChange={(value) => setSelectedVersion(value as APIVersion)}
            >
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="v1">v1</SelectItem>
                <SelectItem value="v2">v2</SelectItem>
                <SelectItem value="v3">v3</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Documentation Layout */}
      {isLoading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading documentation...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Endpoints</CardTitle>
              </CardHeader>
              <CardContent>
                <CategorySidebar
                  categories={filteredCategories}
                  selectedEndpoint={selectedEndpoint}
                  onSelectEndpoint={setSelectedEndpoint}
                />
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="pt-6">
                {selectedEndpoint ? (
                  <EndpointDetail endpoint={selectedEndpoint} />
                ) : (
                  <div className="text-center py-12">
                    <FileJson className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">Select an endpoint to view details</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
