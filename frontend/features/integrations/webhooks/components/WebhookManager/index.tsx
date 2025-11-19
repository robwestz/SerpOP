/**
 * WebhookManager Component
 * Complete webhook management interface with CRUD operations, event selection, and testing
 */

'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Power, PowerOff, Play, Copy, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useWebhooks } from '../../hooks/use-webhooks';
import { webhookApiService } from '../../services/webhook-api.service';
import { WEBHOOK_EVENT_CATEGORIES, DEFAULT_RETRY_POLICY } from '../../types';
import type { WebhookConfig, WebhookEvent, WebhookManagerProps } from '../../types';

export default function WebhookManager({ onWebhookCreate, onWebhookUpdate, onWebhookDelete }: WebhookManagerProps) {
  const { webhooks, isLoading, error, createWebhook, updateWebhook, deleteWebhook, toggleWebhook, testWebhook, refetch } = useWebhooks();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [config, setConfig] = useState<Partial<WebhookConfig>>({
    name: '',
    url: '',
    events: [],
    isActive: true,
    retryPolicy: DEFAULT_RETRY_POLICY,
  });

  const handleCreate = async () => {
    if (!config.name || !config.url || !config.events?.length) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const webhook = await createWebhook(config as WebhookConfig);
      onWebhookCreate?.(webhook);
      setIsCreateOpen(false);
      setConfig({ name: '', url: '', events: [], isActive: true, retryPolicy: DEFAULT_RETRY_POLICY });
    } catch (err) {
      console.error('Failed to create webhook:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return;
    try {
      await deleteWebhook(id);
      onWebhookDelete?.(id);
    } catch (err) {
      console.error('Failed to delete webhook:', err);
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      const updated = await toggleWebhook(id, !isActive);
      onWebhookUpdate?.(updated);
    } catch (err) {
      console.error('Failed to toggle webhook:', err);
    }
  };

  const handleTest = async (id: string) => {
    try {
      const webhook = webhooks.find(w => w.id === id);
      if (!webhook) return;
      const result = await testWebhook(id, webhook.events[0]);
      alert(result.success ? `Test successful! Status: ${result.statusCode}` : `Test failed: ${result.error}`);
    } catch (err) {
      alert('Test failed');
    }
  };

  const handleGenerateSecret = async () => {
    try {
      const secret = await webhookApiService.generateSecret();
      setConfig(prev => ({ ...prev, secret }));
    } catch (err) {
      console.error('Failed to generate secret:', err);
    }
  };

  const toggleEvent = (event: WebhookEvent) => {
    setConfig(prev => ({
      ...prev,
      events: prev.events?.includes(event)
        ? prev.events.filter(e => e !== event)
        : [...(prev.events || []), event],
    }));
  };

  if (isLoading) {
    return <Card><CardContent className="p-12 text-center">Loading webhooks...</CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Webhook Management</h2>
          <p className="text-muted-foreground">Configure webhooks for real-time event notifications</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Create Webhook</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Webhook</DialogTitle>
              <DialogDescription>Configure a webhook to receive real-time event notifications</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input placeholder="My Webhook" value={config.name} onChange={(e) => setConfig(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Endpoint URL</Label>
                <Input placeholder="https://example.com/webhook" value={config.url} onChange={(e) => setConfig(prev => ({ ...prev, url: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Secret Key</Label>
                  <Button variant="outline" size="sm" onClick={handleGenerateSecret}>Generate</Button>
                </div>
                <Input type="password" placeholder="Auto-generated" value={config.secret || ''} onChange={(e) => setConfig(prev => ({ ...prev, secret: e.target.value }))} />
              </div>
              <Separator />
              <div className="space-y-3">
                <Label>Events to Subscribe</Label>
                {WEBHOOK_EVENT_CATEGORIES.map(category => (
                  <div key={category.name} className="border rounded-lg p-3">
                    <h4 className="font-medium mb-2">{category.name}</h4>
                    <div className="space-y-2">
                      {category.events.map(event => (
                        <div key={event} className="flex items-center gap-2">
                          <Checkbox checked={config.events?.includes(event)} onCheckedChange={() => toggleEvent(event)} />
                          <Label className="text-sm font-normal">{webhookApiService.formatEvent(event)}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch checked={config.isActive} onCheckedChange={(checked) => setConfig(prev => ({ ...prev, isActive: checked }))} />
              </div>
              <Button onClick={handleCreate} className="w-full">Create Webhook</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3"><CardDescription>Total Webhooks</CardDescription></CardHeader>
          <CardContent><div className="text-3xl font-bold">{webhooks.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardDescription>Active</CardDescription></CardHeader>
          <CardContent><div className="text-3xl font-bold text-green-600">{webhooks.filter(w => w.isActive).length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardDescription>Total Deliveries</CardDescription></CardHeader>
          <CardContent><div className="text-3xl font-bold">{webhooks.reduce((sum, w) => sum + w.statistics.totalDeliveries, 0)}</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Webhooks</CardTitle>
          <CardDescription>Manage your webhook endpoints and event subscriptions</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Events</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Success Rate</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {webhooks.map(webhook => (
                <TableRow key={webhook.id}>
                  <TableCell className="font-medium">{webhook.name}</TableCell>
                  <TableCell className="font-mono text-xs">{webhook.url.substring(0, 40)}...</TableCell>
                  <TableCell><Badge variant="outline">{webhook.events.length} events</Badge></TableCell>
                  <TableCell>
                    <Badge variant={webhook.isActive ? 'default' : 'secondary'}>
                      {webhook.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>{webhook.statistics.successRate.toFixed(1)}%</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleTest(webhook.id)}>
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleToggle(webhook.id, webhook.isActive)}>
                        {webhook.isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(webhook.id)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {webhooks.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No webhooks configured yet</p>
              <Button onClick={() => setIsCreateOpen(true)}>Create Your First Webhook</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
