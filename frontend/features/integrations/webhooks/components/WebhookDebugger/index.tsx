/**
 * WebhookDebugger Component - Test and debug webhook deliveries with detailed request/response inspection
 */

'use client';

import React, { useState } from 'react';
import { Play, RefreshCw, Copy, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useWebhooks } from '../../hooks/use-webhooks';
import { useWebhookLogs } from '../../hooks/use-webhook-logs';
import { WEBHOOK_EVENT_CATEGORIES } from '../../types';
import type { WebhookDebuggerProps, WebhookEvent } from '../../types';

export default function WebhookDebugger({ webhookId }: WebhookDebuggerProps) {
  const { webhooks, testWebhook } = useWebhooks();
  const { logs, deliveries, refetch, retryDelivery } = useWebhookLogs(webhookId);
  const [selectedEvent, setSelectedEvent] = useState<WebhookEvent | ''>('');
  const [testResult, setTestResult] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const webhook = webhooks.find(w => w.id === webhookId);

  const handleTest = async () => {
    if (!selectedEvent) return;
    setIsTesting(true);
    try {
      const result = await testWebhook(webhookId, selectedEvent);
      setTestResult(result);
    } catch (err) {
      setTestResult({ success: false, error: 'Test failed' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleRetry = async (deliveryId: string) => {
    try {
      await retryDelivery(deliveryId);
      await refetch();
    } catch (err) {
      console.error('Retry failed:', err);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!webhook) {
    return <Card><CardContent className="p-12 text-center">Webhook not found</CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Webhook Debugger</CardTitle>
          <CardDescription>Test and inspect webhook deliveries for {webhook.name}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Select value={selectedEvent} onValueChange={(v) => setSelectedEvent(v as WebhookEvent)}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select event to test" />
              </SelectTrigger>
              <SelectContent>
                {WEBHOOK_EVENT_CATEGORIES.map(category => (
                  <div key={category.name}>
                    <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{category.name}</div>
                    {category.events.filter(e => webhook.events.includes(e)).map(event => (
                      <SelectItem key={event} value={event}>{event}</SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleTest} disabled={!selectedEvent || isTesting}>
              <Play className="h-4 w-4 mr-2" />
              {isTesting ? 'Testing...' : 'Send Test'}
            </Button>
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>

          {testResult && (
            <Alert variant={testResult.success ? 'default' : 'destructive'}>
              <AlertDescription>
                {testResult.success
                  ? `✓ Test successful! Status: ${testResult.statusCode}, Response time: ${testResult.responseTime}ms`
                  : `✗ Test failed: ${testResult.error}`}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="deliveries">
        <TabsList>
          <TabsTrigger value="deliveries">Recent Deliveries</TabsTrigger>
          <TabsTrigger value="logs">Delivery Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="deliveries" className="space-y-4">
          {deliveries.map(delivery => (
            <Card key={delivery.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={delivery.status === 'success' ? 'default' : delivery.status === 'failed' ? 'destructive' : 'secondary'}>
                        {delivery.status}
                      </Badge>
                      <span className="text-sm font-mono">{delivery.event}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Attempt {delivery.attemptNumber}/{delivery.maxAttempts}
                      {delivery.responseTime && ` • ${delivery.responseTime}ms`}
                      {delivery.statusCode && ` • ${delivery.statusCode}`}
                    </p>
                  </div>
                  {delivery.status === 'failed' && (
                    <Button variant="outline" size="sm" onClick={() => handleRetry(delivery.id)}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Retry
                    </Button>
                  )}
                </div>

                <Tabs defaultValue="request" className="mt-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="request">Request</TabsTrigger>
                    <TabsTrigger value="response">Response</TabsTrigger>
                  </TabsList>
                  <TabsContent value="request" className="space-y-2">
                    <div className="relative">
                      <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                        {JSON.stringify(delivery.payload, null, 2)}
                      </pre>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => copyToClipboard(JSON.stringify(delivery.payload, null, 2), delivery.id)}
                      >
                        {copiedId === delivery.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  </TabsContent>
                  <TabsContent value="response" className="space-y-2">
                    {delivery.responseBody ? (
                      <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                        {delivery.responseBody}
                      </pre>
                    ) : delivery.error ? (
                      <Alert variant="destructive">
                        <AlertDescription>{delivery.error}</AlertDescription>
                      </Alert>
                    ) : (
                      <p className="text-sm text-muted-foreground">No response data available</p>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ))}

          {deliveries.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <p className="text-muted-foreground">No deliveries yet. Send a test to see delivery details.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-2">
                {logs.map(log => (
                  <div key={log.id} className="flex items-center justify-between border-b pb-2">
                    <div className="flex items-center gap-3">
                      <Badge variant={log.status === 'success' ? 'default' : 'destructive'}>
                        {log.status}
                      </Badge>
                      <span className="text-sm">{new Date(log.timestamp).toLocaleString()}</span>
                      {log.response && (
                        <span className="text-xs text-muted-foreground">
                          {log.response.statusCode} • {log.response.duration}ms
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {logs.length === 0 && (
                <p className="text-center text-muted-foreground py-8">No logs available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
