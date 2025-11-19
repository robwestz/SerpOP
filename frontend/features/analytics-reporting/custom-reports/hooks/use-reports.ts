/**
 * useReports Hook
 *
 * Comprehensive React Query hooks for report management.
 * Handles CRUD operations, caching, and real-time updates.
 */

import { useMutation, useQuery, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { useCallback } from 'react';
import { reportAPIService } from '../services/report-api.service';
import type {
  Report,
  CreateReportRequest,
  UpdateReportRequest,
  ListReportsRequest,
  ListReportsResponse,
  ExecuteReportRequest,
  ExecuteReportResponse,
  ReportData,
} from '../types';

// ============================================================================
// QUERY KEYS
// ============================================================================

export const reportKeys = {
  all: ['reports'] as const,
  lists: () => [...reportKeys.all, 'list'] as const,
  list: (filters: ListReportsRequest) => [...reportKeys.lists(), filters] as const,
  details: () => [...reportKeys.all, 'detail'] as const,
  detail: (id: string) => [...reportKeys.details(), id] as const,
  data: (id: string) => [...reportKeys.detail(id), 'data'] as const,
  execution: (id: string) => [...reportKeys.detail(id), 'execution'] as const,
  versions: (id: string) => [...reportKeys.detail(id), 'versions'] as const,
};

// ============================================================================
// QUERY HOOKS
// ============================================================================

/**
 * Hook to fetch a list of reports
 */
export function useReports(
  params?: ListReportsRequest,
  options?: Omit<UseQueryOptions<ListReportsResponse>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: reportKeys.list(params || {}),
    queryFn: () => reportAPIService.listReports(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options,
  });
}

/**
 * Hook to fetch a single report
 */
export function useReport(
  reportId: string | undefined,
  options?: Omit<UseQueryOptions<Report>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: reportKeys.detail(reportId || ''),
    queryFn: () => reportAPIService.getReport(reportId!),
    enabled: !!reportId,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
}

/**
 * Hook to fetch report data
 */
export function useReportData(
  reportId: string | undefined,
  filters?: Record<string, any>,
  options?: Omit<UseQueryOptions<ReportData>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: [...reportKeys.data(reportId || ''), filters],
    queryFn: () => reportAPIService.getReportData(reportId!, filters),
    enabled: !!reportId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    ...options,
  });
}

/**
 * Hook to fetch report version history
 */
export function useReportVersions(
  reportId: string | undefined,
  options?: Omit<UseQueryOptions<Report[]>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: reportKeys.versions(reportId || ''),
    queryFn: () => reportAPIService.getVersionHistory(reportId!),
    enabled: !!reportId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
}

// ============================================================================
// MUTATION HOOKS
// ============================================================================

/**
 * Hook to create a new report
 */
export function useCreateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateReportRequest) => reportAPIService.createReport(data),
    onSuccess: (newReport) => {
      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });

      // Set the new report in cache
      queryClient.setQueryData(reportKeys.detail(newReport.id), newReport);
    },
  });
}

/**
 * Hook to update a report
 */
export function useUpdateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportId, data }: { reportId: string; data: UpdateReportRequest }) =>
      reportAPIService.updateReport(reportId, data),
    onMutate: async ({ reportId, data }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: reportKeys.detail(reportId) });

      // Snapshot previous value
      const previousReport = queryClient.getQueryData<Report>(reportKeys.detail(reportId));

      // Optimistically update
      if (previousReport) {
        queryClient.setQueryData<Report>(reportKeys.detail(reportId), {
          ...previousReport,
          ...data,
          updatedAt: new Date().toISOString(),
        });
      }

      return { previousReport };
    },
    onError: (_err, { reportId }, context) => {
      // Rollback on error
      if (context?.previousReport) {
        queryClient.setQueryData(reportKeys.detail(reportId), context.previousReport);
      }
    },
    onSuccess: (updatedReport, { reportId }) => {
      // Update cache with server response
      queryClient.setQueryData(reportKeys.detail(reportId), updatedReport);

      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });
    },
  });
}

/**
 * Hook to delete a report
 */
export function useDeleteReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reportId: string) => reportAPIService.deleteReport(reportId),
    onSuccess: (_, reportId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: reportKeys.detail(reportId) });

      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });
    },
  });
}

/**
 * Hook to duplicate a report
 */
export function useDuplicateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportId, name }: { reportId: string; name?: string }) =>
      reportAPIService.duplicateReport(reportId, name),
    onSuccess: (duplicatedReport) => {
      // Add to cache
      queryClient.setQueryData(reportKeys.detail(duplicatedReport.id), duplicatedReport);

      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });
    },
  });
}

/**
 * Hook to archive a report
 */
export function useArchiveReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reportId: string) => reportAPIService.archiveReport(reportId),
    onSuccess: (_, reportId) => {
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: reportKeys.detail(reportId) });
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });
    },
  });
}

/**
 * Hook to restore an archived report
 */
export function useRestoreReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reportId: string) => reportAPIService.restoreReport(reportId),
    onSuccess: (restoredReport, reportId) => {
      // Update cache
      queryClient.setQueryData(reportKeys.detail(reportId), restoredReport);

      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });
    },
  });
}

/**
 * Hook to execute a report
 */
export function useExecuteReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ExecuteReportRequest) => reportAPIService.executeReport(request),
    onSuccess: (result, request) => {
      // Cache execution result
      queryClient.setQueryData(reportKeys.execution(request.reportId), result);

      // Update data cache
      queryClient.setQueryData(reportKeys.data(request.reportId), result.data);
    },
  });
}

/**
 * Hook to restore a specific version
 */
export function useRestoreVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportId, version }: { reportId: string; version: number }) =>
      reportAPIService.restoreVersion(reportId, version),
    onSuccess: (restoredReport, { reportId }) => {
      // Update cache
      queryClient.setQueryData(reportKeys.detail(reportId), restoredReport);

      // Invalidate versions
      queryClient.invalidateQueries({ queryKey: reportKeys.versions(reportId) });
    },
  });
}

// ============================================================================
// EXPORT HOOKS
// ============================================================================

/**
 * Hook to export report to PDF
 */
export function useExportReportToPDF() {
  return useMutation({
    mutationFn: ({
      reportId,
      options,
    }: {
      reportId: string;
      options?: {
        orientation?: 'portrait' | 'landscape';
        pageSize?: 'a4' | 'letter' | 'legal';
        includeCharts?: boolean;
      };
    }) => reportAPIService.exportToPDF(reportId, options),
    onSuccess: (blob, { reportId }) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${reportId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });
}

/**
 * Hook to export report to CSV
 */
export function useExportReportToCSV() {
  return useMutation({
    mutationFn: (reportId: string) => reportAPIService.exportToCSV(reportId),
    onSuccess: (blob, reportId) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${reportId}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });
}

/**
 * Hook to export report to Excel
 */
export function useExportReportToExcel() {
  return useMutation({
    mutationFn: (reportId: string) => reportAPIService.exportToExcel(reportId),
    onSuccess: (blob, reportId) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${reportId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });
}

/**
 * Hook to generate share link
 */
export function useGenerateShareLink() {
  return useMutation({
    mutationFn: ({
      reportId,
      options,
    }: {
      reportId: string;
      options?: {
        expiresIn?: number;
        password?: string;
        allowDownload?: boolean;
      };
    }) => reportAPIService.generateShareLink(reportId, options),
  });
}

// ============================================================================
// BULK OPERATIONS
// ============================================================================

/**
 * Hook for bulk delete operations
 */
export function useBulkDeleteReports() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reportIds: string[]) => reportAPIService.bulkDeleteReports(reportIds),
    onSuccess: (_, reportIds) => {
      // Remove from cache
      reportIds.forEach((id) => {
        queryClient.removeQueries({ queryKey: reportKeys.detail(id) });
      });

      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() });
    },
  });
}

/**
 * Hook for bulk tag updates
 */
export function useBulkUpdateTags() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportIds, tags }: { reportIds: string[]; tags: string[] }) =>
      reportAPIService.bulkUpdateTags(reportIds, tags),
    onSuccess: () => {
      // Invalidate all queries to refetch
      queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
  });
}

// ============================================================================
// COMPOSITE HOOKS
// ============================================================================

/**
 * Composite hook for managing a report with all operations
 */
export function useReportManager(reportId?: string) {
  const report = useReport(reportId);
  const updateReport = useUpdateReport();
  const deleteReport = useDeleteReport();
  const duplicateReport = useDuplicateReport();
  const archiveReport = useArchiveReport();
  const exportToPDF = useExportReportToPDF();
  const exportToCSV = useExportReportToCSV();
  const exportToExcel = useExportReportToExcel();
  const generateShareLink = useGenerateShareLink();

  const handleUpdate = useCallback(
    (data: UpdateReportRequest) => {
      if (!reportId) return;
      return updateReport.mutateAsync({ reportId, data });
    },
    [reportId, updateReport]
  );

  const handleDelete = useCallback(() => {
    if (!reportId) return;
    return deleteReport.mutateAsync(reportId);
  }, [reportId, deleteReport]);

  const handleDuplicate = useCallback(
    (name?: string) => {
      if (!reportId) return;
      return duplicateReport.mutateAsync({ reportId, name });
    },
    [reportId, duplicateReport]
  );

  const handleArchive = useCallback(() => {
    if (!reportId) return;
    return archiveReport.mutateAsync(reportId);
  }, [reportId, archiveReport]);

  const handleExportPDF = useCallback(
    (options?: Parameters<typeof exportToPDF.mutateAsync>[0]['options']) => {
      if (!reportId) return;
      return exportToPDF.mutateAsync({ reportId, options });
    },
    [reportId, exportToPDF]
  );

  const handleExportCSV = useCallback(() => {
    if (!reportId) return;
    return exportToCSV.mutateAsync(reportId);
  }, [reportId, exportToCSV]);

  const handleExportExcel = useCallback(() => {
    if (!reportId) return;
    return exportToExcel.mutateAsync(reportId);
  }, [reportId, exportToExcel]);

  const handleGenerateShareLink = useCallback(
    (options?: Parameters<typeof generateShareLink.mutateAsync>[0]['options']) => {
      if (!reportId) return;
      return generateShareLink.mutateAsync({ reportId, options });
    },
    [reportId, generateShareLink]
  );

  return {
    report: report.data,
    isLoading: report.isLoading,
    isError: report.isError,
    error: report.error,
    update: handleUpdate,
    delete: handleDelete,
    duplicate: handleDuplicate,
    archive: handleArchive,
    exportPDF: handleExportPDF,
    exportCSV: handleExportCSV,
    exportExcel: handleExportExcel,
    generateShareLink: handleGenerateShareLink,
    isUpdating: updateReport.isPending,
    isDeleting: deleteReport.isPending,
    isDuplicating: duplicateReport.isPending,
    isArchiving: archiveReport.isPending,
  };
}
