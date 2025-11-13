/**
 * GraphQL Playground Component
 * Interactive GraphQL query editor with schema exploration and execution
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Play,
  Copy,
  Download,
  Share2,
  History,
  BookOpen,
  Settings,
  ChevronRight,
  ChevronDown,
  FileJson,
  Code,
  CheckCircle,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { toast } from 'sonner';
import Editor from '@monaco-editor/react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { developerAPIService } from '../../services/developer-api.service';
import type { GraphQLSchema, GraphQLType, GraphQLQuery, GraphQLResponse } from '../../types';

// ============================================================================
// Schema Explorer Component
// ============================================================================

const SchemaExplorer: React.FC<{
  schema: GraphQLSchema | null;
  onSelectType: (type: GraphQLType) => void;
}> = ({ schema, onSelectType }) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['queries', 'mutations'])
  );

  if (!schema) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <BookOpen className="h-8 w-8 mx-auto mb-2" />
        <p>Loading schema...</p>
      </div>
    );
  }

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const SchemaSection: React.FC<{
    title: string;
    id: string;
    items: any[];
    icon?: React.ReactNode;
  }> = ({ title, id, items, icon }) => {
    const isExpanded = expandedSections.has(id);

    return (
      <div className="mb-2">
        <button
          onClick={() => toggleSection(id)}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted/50 transition-colors"
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
          {icon}
          <span className="font-medium text-sm">{title}</span>
          <Badge variant="secondary" className="ml-auto">
            {items.length}
          </Badge>
        </button>

        {isExpanded && (
          <div className="ml-6 mt-1 space-y-1">
            {items.map((item) => (
              <button
                key={item.name}
                className="w-full text-left px-2 py-1 rounded text-sm hover:bg-muted/50 transition-colors"
              >
                <code className="text-xs">{item.name}</code>
                {item.type && (
                  <span className="text-muted-foreground ml-2">: {item.type}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-2">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          Schema Explorer
        </h3>

        <SchemaSection
          title="Queries"
          id="queries"
          items={schema.queries}
          icon={<FileJson className="h-4 w-4" />}
        />

        <SchemaSection
          title="Mutations"
          id="mutations"
          items={schema.mutations}
          icon={<Code className="h-4 w-4" />}
        />

        {schema.subscriptions.length > 0 && (
          <SchemaSection
            title="Subscriptions"
            id="subscriptions"
            items={schema.subscriptions}
            icon={<Play className="h-4 w-4" />}
          />
        )}

        <Separator className="my-4" />

        <SchemaSection
          title="Types"
          id="types"
          items={schema.types.filter((t) => !t.name.startsWith('__'))}
        />
      </div>
    </ScrollArea>
  );
};

// ============================================================================
// Query History Component
// ============================================================================

const QueryHistory: React.FC<{
  history: GraphQLQuery[];
  onSelectQuery: (query: GraphQLQuery) => void;
  onClearHistory: () => void;
}> = ({ history, onSelectQuery, onClearHistory }) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold flex items-center gap-2">
          <History className="h-4 w-4" />
          Query History
        </h3>
        {history.length > 0 && (
          <Button size="sm" variant="ghost" onClick={onClearHistory}>
            Clear
          </Button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No query history yet</p>
        </div>
      ) : (
        <ScrollArea className="h-[300px]">
          <div className="space-y-2">
            {history.map((query, index) => (
              <button
                key={index}
                onClick={() => onSelectQuery(query)}
                className="w-full text-left p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="text-xs font-mono text-muted-foreground mb-1">
                  {new Date().toLocaleTimeString()}
                </div>
                <code className="text-xs line-clamp-2">{query.query}</code>
              </button>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};

// ============================================================================
// Response Viewer Component
// ============================================================================

const ResponseViewer: React.FC<{
  response: GraphQLResponse | null;
  responseTime?: number;
}> = ({ response, responseTime }) => {
  const [copied, setCopied] = useState(false);

  const copyResponse = async () => {
    if (!response) return;

    try {
      await navigator.clipboard.writeText(JSON.stringify(response, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Response copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy response');
    }
  };

  if (!response) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <FileJson className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Execute a query to see results</p>
        </div>
      </div>
    );
  }

  const hasErrors = response.errors && response.errors.length > 0;

  return (
    <div className="h-full flex flex-col">
      {/* Response Header */}
      <div className="flex items-center justify-between p-3 border-b">
        <div className="flex items-center gap-2">
          {hasErrors ? (
            <Badge variant="destructive">Error</Badge>
          ) : (
            <Badge variant="default">
              <CheckCircle className="h-3 w-3 mr-1" />
              Success
            </Badge>
          )}
          {responseTime && (
            <span className="text-xs text-muted-foreground">{responseTime}ms</span>
          )}
        </div>
        <Button size="sm" variant="ghost" onClick={copyResponse}>
          {copied ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Response Body */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <SyntaxHighlighter
            language="json"
            style={vscDarkPlus}
            customStyle={{
              margin: 0,
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
            }}
          >
            {JSON.stringify(response, null, 2)}
          </SyntaxHighlighter>
        </div>
      </ScrollArea>
    </div>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function GraphQLPlayground() {
  const [query, setQuery] = useState<string>(`# Welcome to GraphQL Playground
# Type your query here and press Execute (Ctrl/Cmd + Enter)

query GetKeywords {
  keywords(first: 10) {
    edges {
      node {
        id
        keyword
        searchVolume
        difficulty
      }
    }
  }
}`);

  const [variables, setVariables] = useState<string>('{}');
  const [headers, setHeaders] = useState<string>('{}');
  const [response, setResponse] = useState<GraphQLResponse | null>(null);
  const [responseTime, setResponseTime] = useState<number | undefined>();
  const [queryHistory, setQueryHistory] = useState<GraphQLQuery[]>([]);

  // Fetch schema
  const { data: schema, isLoading: isLoadingSchema } = useQuery({
    queryKey: ['graphql-schema'],
    queryFn: () => developerAPIService.getGraphQLSchema(),
  });

  // Execute query mutation
  const executeQuery = useMutation({
    mutationFn: async () => {
      let parsedVariables = {};
      try {
        parsedVariables = JSON.parse(variables);
      } catch (e) {
        throw new Error('Invalid JSON in variables');
      }

      const startTime = performance.now();
      const result = await developerAPIService.executeGraphQLQuery({
        query,
        variables: parsedVariables,
      });
      const endTime = performance.now();

      setResponseTime(Math.round(endTime - startTime));
      return result;
    },
    onSuccess: (data) => {
      setResponse(data);

      // Add to history
      setQueryHistory((prev) => [
        {
          query,
          variables: JSON.parse(variables),
        },
        ...prev.slice(0, 9), // Keep last 10
      ]);

      if (data.errors && data.errors.length > 0) {
        toast.error('Query executed with errors');
      } else {
        toast.success('Query executed successfully');
      }
    },
    onError: (error: Error) => {
      toast.error('Failed to execute query', {
        description: error.message,
      });
    },
  });

  const handleExecute = () => {
    executeQuery.mutate();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleExecute();
    }
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query, variables]);

  const exportQuery = () => {
    const exportData = {
      query,
      variables: JSON.parse(variables),
      headers: JSON.parse(headers),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'graphql-query.json';
    a.click();
    URL.revokeObjectURL(url);

    toast.success('Query exported');
  };

  const shareQuery = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?query=${encodeURIComponent(query)}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy share link');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Code className="h-6 w-6" />
            <h1 className="text-3xl font-bold">GraphQL Playground</h1>
          </div>
          <p className="text-muted-foreground">
            Interactive GraphQL query editor with schema exploration
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportQuery}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" onClick={shareQuery}>
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          <Button onClick={handleExecute} disabled={executeQuery.isPending}>
            <Play className="h-4 w-4 mr-2" />
            Execute
          </Button>
        </div>
      </div>

      {/* Main Layout */}
      <Card className="h-[calc(100vh-250px)]">
        <CardContent className="p-0 h-full">
          <ResizablePanelGroup direction="horizontal">
            {/* Schema Explorer Sidebar */}
            <ResizablePanel defaultSize={20} minSize={15}>
              <SchemaExplorer schema={schema || null} onSelectType={() => {}} />
            </ResizablePanel>

            <ResizableHandle />

            {/* Query Editor */}
            <ResizablePanel defaultSize={50} minSize={30}>
              <div className="h-full flex flex-col">
                {/* Editor Tabs */}
                <Tabs defaultValue="query" className="flex-1 flex flex-col">
                  <div className="border-b px-4">
                    <TabsList>
                      <TabsTrigger value="query">Query</TabsTrigger>
                      <TabsTrigger value="variables">Variables</TabsTrigger>
                      <TabsTrigger value="headers">Headers</TabsTrigger>
                      <TabsTrigger value="history">History</TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="query" className="flex-1 mt-0 border-0 p-0">
                    <Editor
                      height="100%"
                      defaultLanguage="graphql"
                      value={query}
                      onChange={(value) => setQuery(value || '')}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        lineNumbers: 'on',
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                      }}
                    />
                  </TabsContent>

                  <TabsContent value="variables" className="flex-1 mt-0 border-0 p-0">
                    <Editor
                      height="100%"
                      defaultLanguage="json"
                      value={variables}
                      onChange={(value) => setVariables(value || '{}')}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        lineNumbers: 'on',
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                      }}
                    />
                  </TabsContent>

                  <TabsContent value="headers" className="flex-1 mt-0 border-0 p-0">
                    <Editor
                      height="100%"
                      defaultLanguage="json"
                      value={headers}
                      onChange={(value) => setHeaders(value || '{}')}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        lineNumbers: 'on',
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                      }}
                    />
                  </TabsContent>

                  <TabsContent value="history" className="flex-1 mt-0 border-0 p-4">
                    <QueryHistory
                      history={queryHistory}
                      onSelectQuery={(q) => {
                        setQuery(q.query);
                        setVariables(JSON.stringify(q.variables || {}, null, 2));
                      }}
                      onClearHistory={() => setQueryHistory([])}
                    />
                  </TabsContent>
                </Tabs>
              </div>
            </ResizablePanel>

            <ResizableHandle />

            {/* Response Viewer */}
            <ResizablePanel defaultSize={30} minSize={20}>
              <ResponseViewer response={response} responseTime={responseTime} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </CardContent>
      </Card>

      {/* Quick Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Quick Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Press Ctrl/Cmd + Enter to execute the query</li>
            <li>• Use the Schema Explorer to browse available queries and types</li>
            <li>• Add variables in the Variables tab for parameterized queries</li>
            <li>• View your query history in the History tab</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
