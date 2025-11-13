/**
 * API Key Manager Component
 * Comprehensive interface for managing API keys with creation, rotation, and usage tracking
 */

'use client';

import React, { useState } from 'react';
import {
  Plus,
  Key,
  Copy,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Settings,
  TrendingUp,
  Calendar,
  Shield,
  AlertCircle,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { useAPIKeys, useCopyAPIKey, useAPIKeyFormatting } from '../../hooks/use-api-keys';
import type { APIKey, APIKeyScope, CreateAPIKeyRequest } from '../../types';

// ============================================================================
// Status Badge Component
// ============================================================================

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const variants = {
    active: { variant: 'default' as const, icon: CheckCircle, color: 'text-green-500' },
    inactive: { variant: 'secondary' as const, icon: Clock, color: 'text-gray-500' },
    revoked: { variant: 'destructive' as const, icon: AlertCircle, color: 'text-red-500' },
    expired: { variant: 'outline' as const, icon: AlertCircle, color: 'text-orange-500' },
  };

  const config = variants[status as keyof typeof variants] || variants.inactive;
  const Icon = config.icon;

  return (
    <Badge variant={config.variant}>
      <Icon className={`h-3 w-3 mr-1 ${config.color}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

// ============================================================================
// Create API Key Dialog
// ============================================================================

const CreateAPIKeyDialog: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (data: CreateAPIKeyRequest) => void;
}> = ({ open, onOpenChange, onCreate }) => {
  const [formData, setFormData] = useState<CreateAPIKeyRequest>({
    name: '',
    description: '',
    scopes: [],
    rateLimit: {
      requestsPerHour: 1000,
      requestsPerDay: 10000,
      requestsPerMonth: 100000,
    },
  });

  const availableScopes: { value: APIKeyScope; label: string; category: string }[] = [
    { value: 'keywords:read', label: 'Read Keywords', category: 'Keywords' },
    { value: 'keywords:write', label: 'Write Keywords', category: 'Keywords' },
    { value: 'rankings:read', label: 'Read Rankings', category: 'Rankings' },
    { value: 'rankings:write', label: 'Write Rankings', category: 'Rankings' },
    { value: 'audit:read', label: 'Read Audits', category: 'Audit' },
    { value: 'audit:write', label: 'Write Audits', category: 'Audit' },
    { value: 'backlinks:read', label: 'Read Backlinks', category: 'Backlinks' },
    { value: 'backlinks:write', label: 'Write Backlinks', category: 'Backlinks' },
    { value: 'projects:read', label: 'Read Projects', category: 'Projects' },
    { value: 'projects:write', label: 'Write Projects', category: 'Projects' },
    { value: 'analytics:read', label: 'Read Analytics', category: 'Analytics' },
    { value: 'reports:read', label: 'Read Reports', category: 'Reports' },
    { value: 'reports:write', label: 'Write Reports', category: 'Reports' },
  ];

  const scopesByCategory = availableScopes.reduce((acc, scope) => {
    if (!acc[scope.category]) {
      acc[scope.category] = [];
    }
    acc[scope.category].push(scope);
    return acc;
  }, {} as Record<string, typeof availableScopes>);

  const toggleScope = (scope: APIKeyScope) => {
    setFormData((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scope)
        ? prev.scopes.filter((s) => s !== scope)
        : [...prev.scopes, scope],
    }));
  };

  const handleSubmit = () => {
    onCreate(formData);
    setFormData({
      name: '',
      description: '',
      scopes: [],
      rateLimit: {
        requestsPerHour: 1000,
        requestsPerDay: 10000,
        requestsPerMonth: 100000,
      },
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create API Key</DialogTitle>
          <DialogDescription>
            Create a new API key with specific permissions and rate limits
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              placeholder="My API Key"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe the purpose of this API key..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          {/* Scopes */}
          <div className="space-y-2">
            <Label>Permissions (Scopes) *</Label>
            <div className="border rounded-lg p-4 space-y-4 max-h-[300px] overflow-y-auto">
              {Object.entries(scopesByCategory).map(([category, scopes]) => (
                <div key={category}>
                  <h4 className="font-medium mb-2">{category}</h4>
                  <div className="space-y-2 ml-4">
                    {scopes.map((scope) => (
                      <div key={scope.value} className="flex items-center space-x-2">
                        <Checkbox
                          id={scope.value}
                          checked={formData.scopes.includes(scope.value)}
                          onCheckedChange={() => toggleScope(scope.value)}
                        />
                        <Label htmlFor={scope.value} className="font-normal cursor-pointer">
                          {scope.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rate Limits */}
          <div className="space-y-2">
            <Label>Rate Limits</Label>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="hourly" className="text-xs">
                  Hourly
                </Label>
                <Input
                  id="hourly"
                  type="number"
                  value={formData.rateLimit?.requestsPerHour || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rateLimit: {
                        ...formData.rateLimit!,
                        requestsPerHour: parseInt(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="daily" className="text-xs">
                  Daily
                </Label>
                <Input
                  id="daily"
                  type="number"
                  value={formData.rateLimit?.requestsPerDay || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rateLimit: {
                        ...formData.rateLimit!,
                        requestsPerDay: parseInt(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="monthly" className="text-xs">
                  Monthly
                </Label>
                <Input
                  id="monthly"
                  type="number"
                  value={formData.rateLimit?.requestsPerMonth || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rateLimit: {
                        ...formData.rateLimit!,
                        requestsPerMonth: parseInt(e.target.value),
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Expiration */}
          <div className="space-y-2">
            <Label htmlFor="expires">Expiration Date (Optional)</Label>
            <Input
              id="expires"
              type="date"
              value={formData.expiresAt ? format(formData.expiresAt, 'yyyy-MM-dd') : ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  expiresAt: e.target.value ? new Date(e.target.value) : undefined,
                })
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!formData.name || formData.scopes.length === 0}>
            Create API Key
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================================================
// API Key Row Component
// ============================================================================

const APIKeyRow: React.FC<{
  apiKey: APIKey;
  onRotate: () => void;
  onRevoke: () => void;
  onCopy: () => void;
}> = ({ apiKey, onRotate, onRevoke, onCopy }) => {
  const [showKey, setShowKey] = useState(false);
  const { maskAPIKey, formatUsagePercentage } = useAPIKeyFormatting();

  const usagePercentage = formatUsagePercentage(
    apiKey.usage.requestsThisMonth,
    apiKey.rateLimit.requestsPerMonth
  );

  return (
    <TableRow>
      {/* Name & Description */}
      <TableCell>
        <div>
          <div className="font-medium">{apiKey.name}</div>
          {apiKey.description && (
            <div className="text-sm text-muted-foreground">{apiKey.description}</div>
          )}
        </div>
      </TableCell>

      {/* API Key */}
      <TableCell>
        <div className="flex items-center gap-2">
          <code className="text-xs bg-muted px-2 py-1 rounded">
            {showKey ? apiKey.key : maskAPIKey(apiKey.key)}
          </code>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowKey(!showKey)}
          >
            {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCopy}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>

      {/* Status */}
      <TableCell>
        <StatusBadge status={apiKey.status} />
      </TableCell>

      {/* Usage */}
      <TableCell>
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span>{apiKey.usage.requestsThisMonth.toLocaleString()}</span>
            <span className="text-muted-foreground">
              {apiKey.rateLimit.requestsPerMonth.toLocaleString()}
            </span>
          </div>
          <Progress value={usagePercentage} className="h-1" />
        </div>
      </TableCell>

      {/* Last Used */}
      <TableCell>
        {apiKey.usage.lastUsedAt ? (
          <div className="text-sm">
            {format(new Date(apiKey.usage.lastUsedAt), 'MMM d, yyyy')}
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">Never</span>
        )}
      </TableCell>

      {/* Created */}
      <TableCell>
        <div className="text-sm">{format(new Date(apiKey.createdAt), 'MMM d, yyyy')}</div>
      </TableCell>

      {/* Actions */}
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onRotate}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Rotate Key
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onRevoke} className="text-destructive">
              <Trash2 className="h-4 w-4 mr-2" />
              Revoke Key
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function APIKeyManager() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { apiKeys, isLoading, createAPIKey, rotateAPIKey, revokeAPIKey } = useAPIKeys();
  const { copyToClipboard } = useCopyAPIKey();

  const stats = {
    total: apiKeys.length,
    active: apiKeys.filter((k) => k.status === 'active').length,
    totalRequests: apiKeys.reduce((sum, k) => sum + k.usage.totalRequests, 0),
    requestsThisMonth: apiKeys.reduce((sum, k) => sum + k.usage.requestsThisMonth, 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Key className="h-6 w-6" />
            <h1 className="text-3xl font-bold">API Key Manager</h1>
          </div>
          <p className="text-muted-foreground">
            Manage your API keys, track usage, and configure permissions
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create API Key
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Keys</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Keys</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{stats.active}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Requests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRequests.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>This Month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.requestsThisMonth.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      {/* API Keys Table */}
      <Card>
        <CardHeader>
          <CardTitle>API Keys</CardTitle>
          <CardDescription>
            {apiKeys.length} {apiKeys.length === 1 ? 'key' : 'keys'} configured
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading API keys...</p>
            </div>
          ) : apiKeys.length === 0 ? (
            <div className="text-center py-12">
              <Key className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No API keys yet</p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First API Key
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>API Key</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Last Used</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apiKeys.map((apiKey) => (
                    <APIKeyRow
                      key={apiKey.id}
                      apiKey={apiKey}
                      onRotate={() => rotateAPIKey(apiKey.id)}
                      onRevoke={() => revokeAPIKey(apiKey.id)}
                      onCopy={() => copyToClipboard(apiKey.key, apiKey.name)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <CreateAPIKeyDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onCreate={createAPIKey}
      />
    </div>
  );
}
