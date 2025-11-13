/**
 * Webhook Tester Component
 * Interactive tool for testing webhooks with payload editor and response viewer
 */

'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Send,
  History,
  Copy,
  CheckCircle,
  AlertCircle,
  Clock,
  Zap,
  Plus,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import Editor from '@monaco-editor/react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { format } from 'date-fns';
import { developerAPIService } from '../../services/developer-api.service';
import type { WebhookTest, WebhookTestResponse, WebhookEventType, WebhookHistory } from '../../types';

// ============================================================================
// Status Badge Component
// ============================================================================

const StatusBadge: React.FC<{ statusCode: number }> = ({ statusCode }) => {
  const getVariant = () => {
    if (statusCode >= 200 && statusCode < 300) return 'default';
    if (statusCode >= 400 && statusCode < 500) return 'destructive';
    if (statusCode >= 500) return 'destructive';
    return 'secondary';
  };

  const getIcon = () => {
    if (statusCode >= 200 && statusCode < 300) return CheckCircle;
    return AlertCircle;
  };

  const Icon = getIcon();

  return (
    <Badge variant={getVariant()}>
      <Icon className="h-3 w-3 mr-1" />
      {statusCode}
    </Badge>
  );
};

// ============================================================================
// Event Type Selector
// ============================================================================

const eventTypes: { value: WebhookEventType; label: string; category: string }[] = [
  { value: 'keyword.created', label: 'Keyword Created', category: 'Keywords' },
  { value: 'keyword.updated', label: 'Keyword Updated', category: 'Keywords' },
  { value: 'keyword.deleted', label: 'Keyword Deleted', category: 'Keywords' },
  { value: 'ranking.updated', label: 'Ranking Updated', category: 'Rankings' },
  { value: 'audit.completed', label: 'Audit Completed', category: 'Audit' },
  { value: 'backlink.discovered', label: 'Backlink Discovered', category: 'Backlinks' },
  { value: 'backlink.lost', label: 'Backlink Lost', category: 'Backlinks' },
  { value: 'project.created', label: 'Project Created', category: 'Projects' },
  { value: 'project.updated', label: 'Project Updated', category: 'Projects' },
  { value: 'alert.triggered', label: 'Alert Triggered', category: 'Alerts' },
  { value: 'report.generated', label: 'Report Generated', category: 'Reports' },
  { value: 'subscription.updated', label: 'Subscription Updated', category: 'Subscription' },
  { value: 'user.created', label: 'User Created', category: 'Users' },
];

// ============================================================================
// Headers Editor Component
// ============================================================================

const HeadersEditor: React.FC<{
  headers: Record<string, string>;
  onChange: (headers: Record<string, string>) => void;
}> = ({ headers, onChange }) => {
  const [headersList, setHeadersList] = useState<Array<{ key: string; value: string }>>(
    Object.entries(headers).map(([key, value]) => ({ key, value }))
  );

  const addHeader = () => {
    setHeadersList([...headersList, { key: '', value: '' }]);
  };

  const removeHeader = (index: number) => {
    const newHeaders = headersList.filter((_, i) => i !== index);
    setHeadersList(newHeaders);
    updateHeaders(newHeaders);
  };

  const updateHeader = (index: number, field: 'key' | 'value', value: string) => {
    const newHeaders = [...headersList];
    newHeaders[index][field] = value;
    setHeadersList(newHeaders);
    updateHeaders(newHeaders);
  };

  const updateHeaders = (newHeaders: Array<{ key: string; value: string }>) => {
    const headersObj = newHeaders
      .filter((h) => h.key && h.value)
      .reduce((acc, h) => ({ ...acc, [h.key]: h.value }), {});
    onChange(headersObj);
  };

  return (
    <div className="space-y-2">
      {headersList.map((header, index) => (
        <div key={index} className="flex gap-2">
          <Input
            placeholder="Header name"
            value={header.key}
            onChange={(e) => updateHeader(index, 'key', e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Header value"
            value={header.value}
            onChange={(e) => updateHeader(index, 'value', e.target.value)}
            className="flex-1"
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={() => removeHeader(index)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addHeader} className="w-full">
        <Plus className="h-4 w-4 mr-2" />
        Add Header
      </Button>
    </div>
  );
};

// ============================================================================
// History Item Component
// ============================================================================

const HistoryItem: React.FC<{
  item: WebhookHistory;
  onSelect: () => void;
}> = ({ item, onSelect }) => {
  return (
    <button
      onClick={onSelect}
      className="w-full text-left p-3 rounded-lg border hover:bg-muted/50 transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <StatusBadge statusCode={item.response.statusCode} />
          <Badge variant="outline">{item.eventType}</Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          {format(new Date(item.timestamp), 'MMM d, HH:mm:ss')}
        </span>
      </div>
      <code className="text-xs text-muted-foreground line-clamp-1">{item.url}</code>
      <div className="text-xs text-muted-foreground mt-1">
        Response time: {item.response.responseTime}ms
      </div>
    </button>
  );
};

// ============================================================================
// Response Viewer Component
// ============================================================================

const ResponseViewer: React.FC<{ response: WebhookTestResponse | null }> = ({ response }) => {
  const [copied, setCopied] = useState(false);

  const copyResponse = async () => {
    if (!response) return;

    try {
      await navigator.clipboard.writeText(JSON.stringify(response.body, null, 2));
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
          <Zap className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Send a test request to see response</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusBadge statusCode={response.statusCode} />
          {response.success ? (
            <span className="text-sm text-green-500">Success</span>
          ) : (
            <span className="text-sm text-red-500">Failed</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{response.responseTime}ms</span>
        </div>
      </div>

      {/* Headers */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Response Headers</Label>
        </div>
        <div className="bg-muted rounded-lg p-3 text-xs font-mono">
          {Object.entries(response.headers).map(([key, value]) => (
            <div key={key} className="py-1">
              <span className="text-muted-foreground">{key}:</span> {value}
            </div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Response Body</Label>
          <Button size="sm" variant="ghost" onClick={copyResponse}>
            {copied ? (
              <CheckCircle className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
        <SyntaxHighlighter
          language="json"
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            maxHeight: '400px',
          }}
        >
          {JSON.stringify(response.body, null, 2)}
        </SyntaxHighlighter>
      </div>

      {/* Error */}
      {response.error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <span className="font-medium text-sm">Error</span>
          </div>
          <p className="text-sm text-muted-foreground">{response.error}</p>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function WebhookTester() {
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState<'POST' | 'PUT'>('POST');
  const [eventType, setEventType] = useState<WebhookEventType>('keyword.created');
  const [headers, setHeaders] = useState<Record<string, string>>({
    'Content-Type': 'application/json',
  });
  const [payload, setPayload] = useState<string>(`{
  "eventType": "keyword.created",
  "data": {
    "id": "kw_12345",
    "keyword": "seo platform",
    "searchVolume": 1200,
    "difficulty": 45,
    "project": {
      "id": "proj_67890",
      "name": "Main Website"
    }
  },
  "timestamp": "${new Date().toISOString()}"
}`);
  const [response, setResponse] = useState<WebhookTestResponse | null>(null);

  // Fetch history
  const { data: historyData, refetch: refetchHistory } = useQuery({
    queryKey: ['webhook-history'],
    queryFn: () => developerAPIService.getWebhookHistory({ page: 1, limit: 20 }),
  });

  // Test webhook mutation
  const testWebhook = useMutation({
    mutationFn: async () => {
      let parsedPayload;
      try {
        parsedPayload = JSON.parse(payload);
      } catch (e) {
        throw new Error('Invalid JSON in payload');
      }

      return developerAPIService.testWebhook({
        url,
        method,
        eventType,
        headers,
        payload: parsedPayload,
      });
    },
    onSuccess: (data) => {
      setResponse(data);
      refetchHistory();

      if (data.success) {
        toast.success('Webhook test successful');
      } else {
        toast.error('Webhook test failed');
      }
    },
    onError: (error: Error) => {
      toast.error('Failed to send webhook', {
        description: error.message,
      });
    },
  });

  const handleSend = () => {
    if (!url) {
      toast.error('Please enter a webhook URL');
      return;
    }

    testWebhook.mutate();
  };

  const loadHistoryItem = (item: WebhookHistory) => {
    setUrl(item.url);
    setEventType(item.eventType);
    setHeaders(item.request.headers);
    setPayload(JSON.stringify(item.request.payload, null, 2));
    setResponse({
      success: item.success,
      statusCode: item.response.statusCode,
      headers: item.response.headers,
      body: item.response.body,
      responseTime: item.response.responseTime,
      error: item.error,
    });
  };

  const loadSamplePayload = async () => {
    try {
      const example = await developerAPIService.getWebhookPayloadExamples(eventType);
      setPayload(JSON.stringify(example, null, 2));
      toast.success('Sample payload loaded');
    } catch (error) {
      toast.error('Failed to load sample payload');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Zap className="h-6 w-6" />
          <h1 className="text-3xl font-bold">Webhook Tester</h1>
        </div>
        <p className="text-muted-foreground">
          Test your webhook endpoints with custom payloads and event types
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration */}
        <div className="lg:col-span-2 space-y-6">
          {/* URL and Method */}
          <Card>
            <CardHeader>
              <CardTitle>Request Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Select value={method} onValueChange={(v) => setMethod(v as 'POST' | 'PUT')}>
                  <SelectTrigger className="w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="https://your-webhook-url.com/endpoint"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="flex-1"
                />
              </div>

              <div className="space-y-2">
                <Label>Event Type</Label>
                <Select value={eventType} onValueChange={(v) => setEventType(v as WebhookEventType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.reduce((acc, event) => {
                      const category = event.category;
                      if (!acc.find((item) => item.category === category)) {
                        acc.push({ category, events: [] });
                      }
                      acc.find((item) => item.category === category)?.events.push(event);
                      return acc;
                    }, [] as Array<{ category: string; events: typeof eventTypes }>).map((group) => (
                      <div key={group.category}>
                        <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">
                          {group.category}
                        </div>
                        {group.events.map((event) => (
                          <SelectItem key={event.value} value={event.value}>
                            {event.label}
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Card>
            <Tabs defaultValue="payload">
              <CardHeader>
                <TabsList>
                  <TabsTrigger value="payload">Payload</TabsTrigger>
                  <TabsTrigger value="headers">Headers</TabsTrigger>
                  <TabsTrigger value="response">Response</TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent>
                <TabsContent value="payload" className="mt-0 space-y-4">
                  <div className="flex justify-between items-center">
                    <Label>Request Payload (JSON)</Label>
                    <Button size="sm" variant="outline" onClick={loadSamplePayload}>
                      Load Sample
                    </Button>
                  </div>
                  <Editor
                    height="400px"
                    defaultLanguage="json"
                    value={payload}
                    onChange={(value) => setPayload(value || '')}
                    theme="vs-dark"
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                    }}
                  />
                </TabsContent>

                <TabsContent value="headers" className="mt-0 space-y-4">
                  <Label>Custom Headers</Label>
                  <HeadersEditor headers={headers} onChange={setHeaders} />
                </TabsContent>

                <TabsContent value="response" className="mt-0">
                  <ResponseViewer response={response} />
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>

          {/* Send Button */}
          <Button
            onClick={handleSend}
            disabled={testWebhook.isPending}
            className="w-full"
            size="lg"
          >
            <Send className="h-4 w-4 mr-2" />
            {testWebhook.isPending ? 'Sending...' : 'Send Test Request'}
          </Button>
        </div>

        {/* History Sidebar */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Request History
              </CardTitle>
              <CardDescription>Recent webhook tests</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <div className="space-y-2">
                  {historyData?.data.map((item) => (
                    <HistoryItem
                      key={item.id}
                      item={item}
                      onSelect={() => loadHistoryItem(item)}
                    />
                  ))}
                  {(!historyData || historyData.data.length === 0) && (
                    <div className="text-center py-12 text-muted-foreground">
                      <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No history yet</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
