/**
 * WebhookEventLog Component - Display webhook event history with filtering and search
 */

'use client';

import React, { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useWebhookLogs } from '../../hooks/use-webhook-logs';
import type { WebhookEventLogProps, DeliveryStatus } from '../../types';

export default function WebhookEventLog({ webhookId, limit = 50 }: WebhookEventLogProps) {
  const { logs, deliveries, isLoading } = useWebhookLogs(webhookId, limit);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>('all');

  const filteredLogs = logs.filter(log => {
    const matchesSearch = search === '' || log.id.includes(search) || log.webhookId.includes(search);
    const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusVariant = (status: DeliveryStatus) => {
    switch (status) {
      case 'success': return 'default';
      case 'failed': return 'destructive';
      case 'pending': return 'secondary';
      case 'retrying': return 'outline';
      default: return 'secondary';
    }
  };

  if (isLoading) {
    return <Card><CardContent className="p-12 text-center">Loading event log...</CardContent></Card>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Event Log</CardTitle>
        <CardDescription>Complete history of webhook deliveries and events</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as DeliveryStatus | 'all')}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="retrying">Retrying</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Status Code</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Error</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map(log => (
              <TableRow key={log.id}>
                <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                <TableCell>
                  <Badge variant={getStatusVariant(log.status)}>{log.status}</Badge>
                </TableCell>
                <TableCell>{log.response?.statusCode || '-'}</TableCell>
                <TableCell>{log.response?.duration ? `${log.response.duration}ms` : '-'}</TableCell>
                <TableCell className="max-w-xs truncate text-xs text-red-600">
                  {log.error || '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredLogs.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            {search || statusFilter !== 'all' ? 'No logs match your filters' : 'No events logged yet'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
