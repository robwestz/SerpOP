/**
 * ImportHistory Component
 * Display and manage import/export operation history
 */

'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  RefreshCw,
  Trash2,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import bulkApiService from '../../services/bulk-api.service';
import type { OperationHistory, HistoryFilters, OperationStatus, BulkEntityType } from '../../types';
import { toast } from 'sonner';

interface ImportHistoryProps {
  defaultFilters?: HistoryFilters;
  pageSize?: number;
}

export const ImportHistory: React.FC<ImportHistoryProps> = ({
  defaultFilters,
  pageSize = 20,
}) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<HistoryFilters>(defaultFilters || {});
  const [selectedOperation, setSelectedOperation] = useState<OperationHistory | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Fetch operation history
  const {
    data: historyData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['operation-history', filters, page, pageSize],
    queryFn: () => bulkApiService.getOperationHistory(filters, { page, pageSize }),
  });

  // Delete operation
  const deleteMutation = useMutation({
    mutationFn: (operationId: string) => bulkApiService.deleteOperation(operationId),
    onSuccess: () => {
      toast.success('Operation deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['operation-history'] });
    },
    onError: () => {
      toast.error('Failed to delete operation');
    },
  });

  // Retry operation
  const retryMutation = useMutation({
    mutationFn: (operationId: string) => bulkApiService.retryOperation(operationId),
    onSuccess: () => {
      toast.success('Operation retry initiated');
      queryClient.invalidateQueries({ queryKey: ['operation-history'] });
    },
    onError: () => {
      toast.error('Failed to retry operation');
    },
  });

  const handleViewDetails = async (operationId: string) => {
    const details = await bulkApiService.getOperationDetails(operationId);
    setSelectedOperation(details);
    setDetailsOpen(true);
  };

  const handleDownloadErrorReport = async (operationId: string) => {
    try {
      await bulkApiService.downloadErrorReport(operationId);
      toast.success('Error report downloaded');
    } catch (error) {
      toast.error('Failed to download error report');
    }
  };

  const getStatusIcon = (status: OperationStatus) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'partial_success':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusBadge = (status: OperationStatus) => {
    const variants: Record<OperationStatus, 'default' | 'destructive' | 'secondary'> = {
      completed: 'default',
      failed: 'destructive',
      partial_success: 'secondary',
      pending: 'secondary',
      uploading: 'secondary',
      processing: 'secondary',
      validating: 'secondary',
      mapping: 'secondary',
      importing: 'secondary',
      exporting: 'secondary',
      cancelled: 'secondary',
    };

    return (
      <Badge variant={variants[status]}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Operation History</h2>
          <p className="text-sm text-muted-foreground">
            View and manage your import/export operations
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Type</label>
              <Select
                value={filters.type || 'all'}
                onValueChange={(value) =>
                  setFilters({
                    ...filters,
                    type: value === 'all' ? undefined : (value as 'import' | 'export'),
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="import">Import</SelectItem>
                  <SelectItem value="export">Export</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Entity Type</label>
              <Select
                value={filters.entityType || 'all'}
                onValueChange={(value) =>
                  setFilters({
                    ...filters,
                    entityType: value === 'all' ? undefined : (value as BulkEntityType),
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Entities</SelectItem>
                  <SelectItem value="keywords">Keywords</SelectItem>
                  <SelectItem value="rankings">Rankings</SelectItem>
                  <SelectItem value="domains">Domains</SelectItem>
                  <SelectItem value="backlinks">Backlinks</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={
                  filters.status ? filters.status[0] : 'all'
                }
                onValueChange={(value) =>
                  setFilters({
                    ...filters,
                    status:
                      value === 'all' ? undefined : [value as OperationStatus],
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="partial_success">Partial Success</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Operations</CardTitle>
          <CardDescription>
            {historyData?.pagination.total || 0} total operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : historyData?.items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No operations found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>File</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Rows</TableHead>
                    <TableHead>Success</TableHead>
                    <TableHead>Failed</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historyData?.items.map((operation) => (
                    <TableRow key={operation.id}>
                      <TableCell>
                        <Badge variant="outline">{operation.type}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {operation.entityType}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm truncate max-w-[200px]">
                            {operation.fileName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(operation.status)}
                          {getStatusBadge(operation.status)}
                        </div>
                      </TableCell>
                      <TableCell>{operation.totalRows.toLocaleString()}</TableCell>
                      <TableCell className="text-green-600">
                        {operation.successCount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-red-600">
                        {operation.failureCount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(operation.createdAt), 'MMM dd, yyyy HH:mm')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetails(operation.id)}
                          >
                            Details
                          </Button>
                          {operation.failureCount > 0 && operation.errorReportUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadErrorReport(operation.id)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                          {operation.status === 'failed' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => retryMutation.mutate(operation.id)}
                            >
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteMutation.mutate(operation.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {historyData && historyData.pagination.totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={page === 1 ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>
            {Array.from({ length: historyData.pagination.totalPages }, (_, i) => i + 1)
              .filter((p) => {
                const current = page;
                return p === 1 || p === historyData.pagination.totalPages || Math.abs(p - current) <= 2;
              })
              .map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink onClick={() => setPage(p)} isActive={p === page}>
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
            <PaginationItem>
              <PaginationNext
                onClick={() =>
                  setPage((p) => Math.min(historyData.pagination.totalPages, p + 1))
                }
                className={
                  page === historyData.pagination.totalPages
                    ? 'pointer-events-none opacity-50'
                    : ''
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Operation Details</DialogTitle>
            <DialogDescription>
              Detailed information about the operation
            </DialogDescription>
          </DialogHeader>
          {selectedOperation && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Operation ID</label>
                  <p className="text-sm text-muted-foreground">{selectedOperation.id}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Type</label>
                  <p className="text-sm text-muted-foreground">{selectedOperation.type}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Entity Type</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedOperation.entityType}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Status</label>
                  <div className="mt-1">{getStatusBadge(selectedOperation.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">File Name</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedOperation.fileName}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">File Size</label>
                  <p className="text-sm text-muted-foreground">
                    {(selectedOperation.fileSize / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Total Rows</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedOperation.totalRows.toLocaleString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Success Count</label>
                  <p className="text-sm text-green-600">
                    {selectedOperation.successCount.toLocaleString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Failure Count</label>
                  <p className="text-sm text-red-600">
                    {selectedOperation.failureCount.toLocaleString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Duration</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedOperation.duration.toFixed(1)}s
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Created At</label>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(selectedOperation.createdAt), 'PPpp')}
                  </p>
                </div>
                {selectedOperation.completedAt && (
                  <div>
                    <label className="text-sm font-medium">Completed At</label>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(selectedOperation.completedAt), 'PPpp')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ImportHistory;
