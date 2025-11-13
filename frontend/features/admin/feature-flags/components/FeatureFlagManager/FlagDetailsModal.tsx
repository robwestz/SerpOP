/**
 * Flag Details Modal
 * Detailed view of feature flag information and statistics
 */

'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useFeatureFlag, useFeatureFlagStats } from '../../hooks/use-feature-flags';
import { formatDistanceToNow, format } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Flag, TrendingUp, Users, Percent } from 'lucide-react';

interface FlagDetailsModalProps {
  flagId: string;
  open: boolean;
  onClose: () => void;
}

export function FlagDetailsModal({ flagId, open, onClose }: FlagDetailsModalProps) {
  const { data: flag, isLoading } = useFeatureFlag(flagId);
  const { data: stats } = useFeatureFlagStats(flagId);

  if (!flag && !isLoading) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Feature Flag Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center">Loading...</div>
        ) : flag ? (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="rollout">Rollout</TabsTrigger>
              <TabsTrigger value="stats">Statistics</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Key
                      </div>
                      <code className="text-sm bg-muted px-2 py-1 rounded">
                        {flag.key}
                      </code>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Name
                      </div>
                      <div className="text-base font-semibold">{flag.name}</div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Type
                      </div>
                      <Badge variant="default">{flag.type}</Badge>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Status
                      </div>
                      <Badge variant={flag.enabled ? 'default' : 'outline'}>
                        {flag.enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </div>

                    <div className="col-span-2">
                      <div className="text-sm font-medium text-muted-foreground">
                        Description
                      </div>
                      <div className="text-base">
                        {flag.description || 'No description'}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Created
                      </div>
                      <div className="text-base">
                        {format(new Date(flag.createdAt), 'PPP')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        by {flag.createdBy}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Last Updated
                      </div>
                      <div className="text-base">
                        {formatDistanceToNow(new Date(flag.updatedAt), {
                          addSuffix: true,
                        })}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        by {flag.updatedBy}
                      </div>
                    </div>
                  </div>

                  {flag.tags && flag.tags.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground mb-2">
                        Tags
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {flag.tags.map((tag) => (
                          <Badge key={tag} variant="outline">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Rollout Tab */}
            <TabsContent value="rollout" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Rollout Strategy</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Strategy Type
                      </div>
                      <Badge variant="default" className="mt-1">
                        {flag.rolloutStrategy.type}
                      </Badge>
                    </div>

                    {flag.rolloutStrategy.percentage !== undefined && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Rollout Percentage
                        </div>
                        <div className="text-2xl font-bold">
                          {flag.rolloutStrategy.percentage}%
                        </div>
                      </div>
                    )}
                  </div>

                  {flag.rolloutStrategy.userIds && flag.rolloutStrategy.userIds.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground mb-2">
                        Targeted Users
                      </div>
                      <div className="text-sm bg-muted p-3 rounded">
                        {flag.rolloutStrategy.userIds.length} user(s) targeted
                      </div>
                    </div>
                  )}

                  {flag.rolloutStrategy.tenantIds && flag.rolloutStrategy.tenantIds.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground mb-2">
                        Targeted Tenants
                      </div>
                      <div className="text-sm bg-muted p-3 rounded">
                        {flag.rolloutStrategy.tenantIds.length} tenant(s) targeted
                      </div>
                    </div>
                  )}

                  {flag.rolloutStrategy.startDate && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Start Date
                        </div>
                        <div className="text-base">
                          {format(new Date(flag.rolloutStrategy.startDate), 'PPP')}
                        </div>
                      </div>

                      {flag.rolloutStrategy.endDate && (
                        <div>
                          <div className="text-sm font-medium text-muted-foreground">
                            End Date
                          </div>
                          <div className="text-base">
                            {format(new Date(flag.rolloutStrategy.endDate), 'PPP')}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Targeting Rules</CardTitle>
                </CardHeader>
                <CardContent>
                  {flag.targeting.rules.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No targeting rules configured
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {flag.targeting.rules.map((rule) => (
                        <div
                          key={rule.id}
                          className="flex items-center justify-between p-3 border rounded"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant={rule.enabled ? 'default' : 'outline'}>
                              {rule.enabled ? 'Active' : 'Inactive'}
                            </Badge>
                            <div>
                              <div className="font-medium">{rule.attribute}</div>
                              <div className="text-sm text-muted-foreground">
                                {rule.operator} {String(rule.value)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Statistics Tab */}
            <TabsContent value="stats" className="space-y-4">
              {stats ? (
                <>
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                          Evaluations
                        </CardTitle>
                        <Flag className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {stats.evaluations.toLocaleString()}
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                          Unique Users
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {stats.uniqueUsers.toLocaleString()}
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                          Enabled Rate
                        </CardTitle>
                        <Percent className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {stats.enabledPercentage.toFixed(1)}%
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {stats.trend && stats.trend.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Evaluation Trend</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                          <LineChart data={stats.trend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                              dataKey="date"
                              tickFormatter={(value) => format(new Date(value), 'MMM dd')}
                            />
                            <YAxis />
                            <Tooltip
                              labelFormatter={(value) => format(new Date(value), 'PPP')}
                            />
                            <Line
                              type="monotone"
                              dataKey="value"
                              stroke="#8884d8"
                              strokeWidth={2}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No statistics available yet
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
