/**
 * ThirdPartyHub Component
 *
 * Central dashboard for managing all third-party SEO tool integrations
 * Supports: Ahrefs, SEMrush, Moz
 *
 * Features:
 * - Connection management for all providers
 * - Quota monitoring and alerts
 * - Cost tracking dashboard
 * - Failover configuration
 * - Data sync status
 * - Provider comparison
 */

'use client';

import React, { useState } from 'react';
import {
  Database,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Settings,
  TrendingUp,
  Activity,
  Plus,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useThirdPartyIntegrations, useFailoverConfig } from '../../hooks/use-third-party-integrations';
import type { ThirdPartyProvider, ThirdPartyConnectionConfig } from '../../types';

const PROVIDER_ICONS: Record<ThirdPartyProvider, string> = {
  ahrefs: '🔗',
  semrush: '📊',
  moz: '🦎',
};

const PROVIDER_COLORS: Record<ThirdPartyProvider, string> = {
  ahrefs: 'bg-blue-100 text-blue-700 border-blue-200',
  semrush: 'bg-orange-100 text-orange-700 border-orange-200',
  moz: 'bg-green-100 text-green-700 border-green-200',
};

export default function ThirdPartyHub() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ThirdPartyProvider | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  const {
    connections,
    isLoading,
    error,
    addConnection,
    removeConnection,
    testConnection,
    refetch,
  } = useThirdPartyIntegrations();

  const { config: failoverConfig, updateConfig: updateFailoverConfig } = useFailoverConfig();

  // Calculate aggregate statistics
  const stats = {
    totalConnections: connections.length,
    activeConnections: connections.filter((c) => c.isActive).length,
    totalQuotaUsed: connections.reduce((sum, c) => sum + c.quotaInfo.quotaPercentUsed, 0) / connections.length || 0,
    totalCost: connections.reduce((sum, c) => sum + c.costTracking.totalSpend, 0),
    healthyConnections: connections.filter((c) => c.healthStatus === 'healthy').length,
  };

  // Get connections by provider
  const connectionsByProvider = {
    ahrefs: connections.find((c) => c.provider === 'ahrefs'),
    semrush: connections.find((c) => c.provider === 'semrush'),
    moz: connections.find((c) => c.provider === 'moz'),
  };

  // Handle add connection
  const handleAddConnection = async () => {
    if (!selectedProvider || !apiKey) return;

    try {
      const config: ThirdPartyConnectionConfig = {
        provider: selectedProvider,
        apiKey,
        isPrimary,
        enableCostTracking: true,
        enableQuotaAlerts: true,
        quotaAlertThreshold: 80,
        failoverEnabled: true,
      };

      await addConnection(config);
      setIsAddDialogOpen(false);
      setSelectedProvider(null);
      setApiKey('');
      setIsPrimary(false);
    } catch (err) {
      console.error('Failed to add connection:', err);
    }
  };

  // Handle remove connection
  const handleRemoveConnection = async (connectionId: string) => {
    if (!confirm('Are you sure you want to remove this connection?')) return;

    try {
      await removeConnection(connectionId);
    } catch (err) {
      console.error('Failed to remove connection:', err);
    }
  };

  // Handle test connection
  const handleTestConnection = async (connectionId: string) => {
    try {
      const result = await testConnection(connectionId);
      alert(result.success ? 'Connection successful!' : `Connection failed: ${result.message}`);
    } catch (err) {
      alert('Connection test failed');
    }
  };

  // Get health status badge
  const getHealthBadge = (status: string) => {
    const variants = {
      healthy: { variant: 'default' as const, icon: CheckCircle2, text: 'Healthy' },
      degraded: { variant: 'secondary' as const, icon: AlertTriangle, text: 'Degraded' },
      unhealthy: { variant: 'destructive' as const, icon: XCircle, text: 'Unhealthy' },
      quota_exceeded: { variant: 'destructive' as const, icon: AlertTriangle, text: 'Quota Exceeded' },
    };

    const config = variants[status as keyof typeof variants] || variants.unhealthy;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-1/4" />
                <div className="h-8 bg-muted rounded w-1/2" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Third-Party Integrations</h2>
          <p className="text-muted-foreground">
            Connect and manage Ahrefs, SEMrush, and Moz integrations
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Connection
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Third-Party Connection</DialogTitle>
              <DialogDescription>
                Connect a new SEO tool to expand your data sources
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Provider</Label>
                <Select
                  value={selectedProvider || ''}
                  onValueChange={(v) => setSelectedProvider(v as ThirdPartyProvider)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select provider" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ahrefs">🔗 Ahrefs</SelectItem>
                    <SelectItem value="semrush">📊 SEMrush</SelectItem>
                    <SelectItem value="moz">🦎 Moz</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>API Key</Label>
                <Input
                  type="password"
                  placeholder="Enter API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Set as Primary Provider</Label>
                  <p className="text-sm text-muted-foreground">
                    Use this provider as the default for data requests
                  </p>
                </div>
                <Switch checked={isPrimary} onCheckedChange={setIsPrimary} />
              </div>
              <Button onClick={handleAddConnection} className="w-full">
                Connect
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Total Connections</CardDescription>
              <Database className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalConnections}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.activeConnections} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Avg Quota Used</CardDescription>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalQuotaUsed.toFixed(1)}%</div>
            <Progress value={stats.totalQuotaUsed} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Total Spend</CardDescription>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${stats.totalCost.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Health Status</CardDescription>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.healthyConnections}/{stats.totalConnections}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Connections healthy
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="connections" className="space-y-6">
        <TabsList>
          <TabsTrigger value="connections">Connections</TabsTrigger>
          <TabsTrigger value="failover">Failover</TabsTrigger>
          <TabsTrigger value="comparison">Comparison</TabsTrigger>
        </TabsList>

        <TabsContent value="connections" className="space-y-4">
          {/* Connections Table */}
          <Card>
            <CardHeader>
              <CardTitle>Active Connections</CardTitle>
              <CardDescription>Manage your third-party SEO tool connections</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Provider</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Quota</TableHead>
                    <TableHead>Spend (Month)</TableHead>
                    <TableHead>Last Used</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {connections.map((connection) => (
                    <TableRow key={connection.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{PROVIDER_ICONS[connection.provider]}</span>
                          <div>
                            <div className="font-medium capitalize">{connection.provider}</div>
                            {connection.isPrimary && (
                              <Badge variant="outline" className="text-xs">Primary</Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getHealthBadge(connection.healthStatus)}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Progress value={connection.quotaInfo.quotaPercentUsed} className="h-2" />
                          <p className="text-xs text-muted-foreground">
                            {connection.quotaInfo.quotaUsed.toLocaleString()} / {connection.quotaInfo.quotaLimit.toLocaleString()}
                            {' '}
                            ({connection.quotaInfo.quotaPercentUsed.toFixed(1)}%)
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        ${connection.costTracking.totalSpend.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {connection.lastUsedAt
                          ? new Date(connection.lastUsedAt).toLocaleDateString()
                          : 'Never'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTestConnection(connection.id)}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveConnection(connection.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {connections.length === 0 && (
                <div className="text-center py-12">
                  <Database className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Connections</h3>
                  <p className="text-muted-foreground mb-4">
                    Add your first third-party connection to get started
                  </p>
                  <Button onClick={() => setIsAddDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Connection
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Provider Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['ahrefs', 'semrush', 'moz'] as ThirdPartyProvider[]).map((provider) => {
              const connection = connectionsByProvider[provider];
              return (
                <Card key={provider} className={connection ? PROVIDER_COLORS[provider] : ''}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{PROVIDER_ICONS[provider]}</span>
                        <CardTitle className="capitalize">{provider}</CardTitle>
                      </div>
                      {connection && getHealthBadge(connection.healthStatus)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {connection ? (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Quota:</span>
                          <span className="font-medium">
                            {connection.quotaInfo.quotaPercentUsed.toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">API Calls:</span>
                          <span className="font-medium">
                            {connection.costTracking.apiCallsThisMonth.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Cost:</span>
                          <span className="font-medium">
                            ${connection.costTracking.totalSpend.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <p className="text-sm text-muted-foreground mb-3">
                          Not connected
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedProvider(provider);
                            setIsAddDialogOpen(true);
                          }}
                        >
                          Connect
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="failover" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Failover Configuration</CardTitle>
              <CardDescription>
                Automatically switch between providers when quotas are exceeded or errors occur
              </CardDescription>
            </CardHeader>
            <CardContent>
              {failoverConfig && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">Enable Failover</h4>
                      <p className="text-sm text-muted-foreground">
                        Automatically switch to backup providers
                      </p>
                    </div>
                    <Switch
                      checked={failoverConfig.enabled}
                      onCheckedChange={(checked) =>
                        updateFailoverConfig({ enabled: checked })
                      }
                    />
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>Primary Provider</Label>
                    <Select
                      value={failoverConfig.primaryProvider}
                      onValueChange={(v) =>
                        updateFailoverConfig({ primaryProvider: v as ThirdPartyProvider })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ahrefs">🔗 Ahrefs</SelectItem>
                        <SelectItem value="semrush">📊 SEMrush</SelectItem>
                        <SelectItem value="moz">🦎 Moz</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">Auto Recovery</h4>
                      <p className="text-sm text-muted-foreground">
                        Automatically switch back when primary recovers
                      </p>
                    </div>
                    <Switch
                      checked={failoverConfig.autoRecovery}
                      onCheckedChange={(checked) =>
                        updateFailoverConfig({ autoRecovery: checked })
                      }
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comparison" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Provider Comparison</CardTitle>
              <CardDescription>Compare features and pricing across providers</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature</TableHead>
                    <TableHead>Ahrefs</TableHead>
                    <TableHead>SEMrush</TableHead>
                    <TableHead>Moz</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Data Freshness</TableCell>
                    <TableCell>15 minutes</TableCell>
                    <TableCell>Daily</TableCell>
                    <TableCell>Daily</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Backlink Database</TableCell>
                    <TableCell>26T+ links</TableCell>
                    <TableCell>43T+ links</TableCell>
                    <TableCell>40T+ links</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Keyword Database</TableCell>
                    <TableCell>10B+ keywords</TableCell>
                    <TableCell>20B+ keywords</TableCell>
                    <TableCell>500M+ keywords</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">API Cost (per call)</TableCell>
                    <TableCell>$0.01 - $0.05</TableCell>
                    <TableCell>$0.10</TableCell>
                    <TableCell>$0.01</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
