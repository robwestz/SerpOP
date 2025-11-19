/**
 * ScheduleHistory Component - Execution history and status
 */

'use client';

import React from 'react';
import { CheckCircle, XCircle, Clock, Download, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useExecutions, useRetryExecution } from '../../hooks/use-schedules';
import { ExecutionStatus } from '../../types';

const STATUS_ICONS = {
  [ExecutionStatus.SUCCESS]: <CheckCircle className="h-4 w-4 text-green-600" />,
  [ExecutionStatus.FAILED]: <XCircle className="h-4 w-4 text-red-600" />,
  [ExecutionStatus.RUNNING]: <Clock className="h-4 w-4 text-blue-600 animate-spin" />,
  [ExecutionStatus.PENDING]: <Clock className="h-4 w-4 text-gray-600" />,
  [ExecutionStatus.CANCELLED]: <XCircle className="h-4 w-4 text-gray-600" />,
};

interface ScheduleHistoryProps {
  scheduleId?: string;
  reportId?: string;
}

export function ScheduleHistory({ scheduleId, reportId }: ScheduleHistoryProps) {
  const { data, isLoading } = useExecutions({ scheduleId, reportId, limit: 50 });
  const retryExecution = useRetryExecution();

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading history...</div>;
  }

  if (!data?.executions.length) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">No execution history yet</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Status</TableHead>
            <TableHead>Started</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Recipients</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.executions.map((execution) => (
            <TableRow key={execution.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {STATUS_ICONS[execution.status]}
                  <Badge variant={execution.status === ExecutionStatus.SUCCESS ? 'default' : 'destructive'}>
                    {execution.status}
                  </Badge>
                </div>
              </TableCell>
              <TableCell>{new Date(execution.startedAt).toLocaleString()}</TableCell>
              <TableCell>{execution.duration ? `${execution.duration}s` : '-'}</TableCell>
              <TableCell>{execution.result?.recipientsNotified?.length || 0}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {execution.status === ExecutionStatus.FAILED && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => retryExecution.mutate(execution.id)}
                      disabled={retryExecution.isPending}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  )}
                  {execution.result?.reportsGenerated?.map((report, idx) => (
                    <Button key={idx} size="sm" variant="ghost" asChild>
                      <a href={report.fileUrl} download>
                        <Download className="h-4 w-4" />
                      </a>
                    </Button>
                  ))}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
