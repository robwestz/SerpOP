/**
 * CostTracker Component - Track and visualize API costs across all third-party providers
 */
'use client';
import React, { useState, useMemo } from 'react';
import { DollarSign, TrendingUp, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useThirdPartyIntegrations } from '../../hooks/use-third-party-integrations';
import type { CostTrackerProps } from '../../types';

const COLORS = ['#3b82f6', '#f59e0b', '#10b981'];

export default function CostTracker({ budgetLimit = 1000 }: CostTrackerProps) {
  const { connections, isLoading } = useThirdPartyIntegrations();

  const costSummary = useMemo(() => {
    const totalSpend = connections.reduce((sum, c) => sum + c.costTracking.totalSpend, 0);
    const totalCalls = connections.reduce((sum, c) => sum + c.costTracking.apiCallsThisMonth, 0);
    const avgCostPerCall = totalCalls > 0 ? totalSpend / totalCalls : 0;
    const budgetUsed = budgetLimit > 0 ? (totalSpend / budgetLimit) * 100 : 0;

    return { totalSpend, totalCalls, avgCostPerCall, budgetUsed };
  }, [connections, budgetLimit]);

  const providerCosts = connections.map(c => ({
    name: c.provider,
    cost: c.costTracking.totalSpend,
    calls: c.costTracking.apiCallsThisMonth,
  }));

  const costDistribution = connections.map((c, i) => ({
    name: c.provider.toUpperCase(),
    value: c.costTracking.totalSpend,
    color: COLORS[i % COLORS.length],
  }));

  if (isLoading) {
    return <Card><CardContent className="p-12 text-center">Loading cost data...</CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Total Spend</CardDescription>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${costSummary.totalSpend.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>API Calls</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{costSummary.totalCalls.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">Total this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Avg Cost/Call</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${costSummary.avgCostPerCall.toFixed(4)}</div>
            <p className="text-xs text-muted-foreground mt-1">Across all providers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Budget Usage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{costSummary.budgetUsed.toFixed(1)}%</div>
            <Progress value={costSummary.budgetUsed} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">of ${budgetLimit} limit</p>
          </CardContent>
        </Card>
      </div>

      {costSummary.budgetUsed > 80 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="flex items-center gap-3 pt-6">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            <p className="text-sm font-medium">Budget Alert: You've used {costSummary.budgetUsed.toFixed(1)}% of your monthly budget</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Cost Distribution</CardTitle>
            <CardDescription>Spend by provider</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={costDistribution} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name}: $${value.toFixed(2)}`} outerRadius={80} fill="#8884d8" dataKey="value">
                  {costDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Calls by Provider</CardTitle>
            <CardDescription>Monthly usage comparison</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={providerCosts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="calls" fill="#3b82f6" name="API Calls" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Provider Cost Breakdown</CardTitle>
          <CardDescription>Detailed cost analysis by provider</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead className="text-right">API Calls</TableHead>
                <TableHead className="text-right">Total Cost</TableHead>
                <TableHead className="text-right">Cost/Call</TableHead>
                <TableHead className="text-right">% of Budget</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {connections.map((conn) => (
                <TableRow key={conn.id}>
                  <TableCell className="font-medium capitalize">{conn.provider}</TableCell>
                  <TableCell className="text-right">{conn.costTracking.apiCallsThisMonth.toLocaleString()}</TableCell>
                  <TableCell className="text-right">${conn.costTracking.totalSpend.toFixed(2)}</TableCell>
                  <TableCell className="text-right">${conn.costTracking.costPerApiCall.toFixed(4)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">
                      {((conn.costTracking.totalSpend / budgetLimit) * 100).toFixed(1)}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
