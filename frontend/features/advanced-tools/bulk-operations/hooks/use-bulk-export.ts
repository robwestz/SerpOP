/**
 * useBulkExport Hook
 * Manages bulk export operations with React Query
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import bulkApiService from '../services/bulk-api.service';
import type {
  BulkEntityType,
  FileFormat,
  ExportConfig,
  ExportResult,
  OperationProgress,
  ExportFilters,
  ExportColumn,
  ExportOptions,
} from '../types';

/**
 * Export session state
 */
interface ExportSession {
  id: string;
  entityType?: BulkEntityType;
  format?: FileFormat;
  filters?: ExportFilters;
  columns?: ExportColumn[];
  options?: ExportOptions;
  operationId?: string;
  progress?: OperationProgress;
  result?: ExportResult;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Hook options
 */
interface UseBulkExportOptions {
  onSuccess?: (result: ExportResult) => void;
  onError?: (error: Error) => void;
  autoStartPolling?: boolean;
  pollingInterval?: number;
  autoDownload?: boolean;
}

/**
 * useBulkExport Hook
 */
export const useBulkExport = (options?: UseBulkExportOptions) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<ExportSession | null>(null);
  const [operationId, setOperationId] = useState<string | null>(null);

  // Create new export session
  const createSession = useCallback((entityType: BulkEntityType) => {
    const newSession: ExportSession = {
      id: `export_session_${Date.now()}`,
      entityType,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setSession(newSession);
    return newSession;
  }, []);

  // Update session
  const updateSession = useCallback((updates: Partial<ExportSession>) => {
    setSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        ...updates,
        updatedAt: new Date(),
      };
    });
  }, []);

  // Clear session
  const clearSession = useCallback(() => {
    setSession(null);
    setOperationId(null);
  }, []);

  // Configure export
  const configureExport = useCallback(
    (config: {
      entityType: BulkEntityType;
      format: FileFormat;
      filters?: ExportFilters;
      columns?: ExportColumn[];
      options?: ExportOptions;
    }) => {
      updateSession({
        entityType: config.entityType,
        format: config.format,
        filters: config.filters,
        columns: config.columns,
        options: config.options,
      });
    },
    [updateSession]
  );

  // Start export
  const startExportMutation = useMutation({
    mutationFn: async (config: ExportConfig) => {
      return bulkApiService.startExport(config);
    },
    onSuccess: (result) => {
      setOperationId(result.operationId);
      updateSession({ operationId: result.operationId });
      toast.success('Export started');
    },
    onError: (error: Error) => {
      toast.error(`Export failed: ${error.message}`);
      options?.onError?.(error);
    },
  });

  // Poll export progress
  const { data: exportProgress } = useQuery({
    queryKey: ['export-progress', operationId],
    queryFn: () => bulkApiService.getExportProgress(operationId!),
    enabled: !!operationId && options?.autoStartPolling !== false,
    refetchInterval: (data) => {
      // Stop polling if completed or failed
      if (
        data?.status === 'completed' ||
        data?.status === 'failed' ||
        data?.status === 'cancelled'
      ) {
        return false;
      }
      return options?.pollingInterval || 2000;
    },
    onSuccess: (progress) => {
      updateSession({ progress });
    },
  });

  // Get export result
  const { data: exportResult } = useQuery({
    queryKey: ['export-result', operationId],
    queryFn: () => bulkApiService.getExportResult(operationId!),
    enabled: exportProgress?.status === 'completed',
    onSuccess: (result) => {
      updateSession({ result });
      options?.onSuccess?.(result);
      toast.success(`Export completed: ${result.totalRows} rows exported`);

      // Auto-download if enabled
      if (options?.autoDownload && operationId) {
        bulkApiService.downloadExportFile(operationId, result.fileName);
      }
    },
  });

  // Cancel export
  const cancelExportMutation = useMutation({
    mutationFn: async () => {
      if (!operationId) throw new Error('No operation ID');
      return bulkApiService.cancelExport(operationId);
    },
    onSuccess: () => {
      setOperationId(null);
      toast.info('Export cancelled');
      queryClient.invalidateQueries({ queryKey: ['export-progress', operationId] });
    },
  });

  // Download export file
  const downloadExport = useCallback(
    async (fileName?: string) => {
      if (!operationId) {
        toast.error('No export file available');
        return;
      }

      try {
        await bulkApiService.downloadExportFile(operationId, fileName);
        toast.success('Export file downloaded');
      } catch (error) {
        toast.error('Failed to download export file');
        console.error(error);
      }
    },
    [operationId]
  );

  // Quick export (one-step export with default settings)
  const quickExportMutation = useMutation({
    mutationFn: async (params: {
      entityType: BulkEntityType;
      format?: FileFormat;
      filters?: ExportFilters;
    }) => {
      const config: ExportConfig = {
        entityType: params.entityType,
        format: params.format || FileFormat.CSV,
        filters: params.filters || {},
        columns: [], // Will use all columns
        options: {
          includeHeaders: true,
          includeMetadata: false,
          includeAnalytics: false,
        },
      };

      const result = await bulkApiService.startExport(config);
      return result;
    },
    onSuccess: (result) => {
      setOperationId(result.operationId);
      toast.success('Quick export started');
    },
    onError: (error: Error) => {
      toast.error(`Quick export failed: ${error.message}`);
    },
  });

  // Get available export columns
  const { data: availableColumns } = useQuery({
    queryKey: ['export-columns', session?.entityType],
    queryFn: async () => {
      if (!session?.entityType) return [];
      const fields = await bulkApiService.getEntityFields(session.entityType);
      return fields.map((field: any) => ({
        field: field.name,
        label: field.label,
        include: true,
      }));
    },
    enabled: !!session?.entityType,
  });

  // Estimate export size
  const estimateSizeMutation = useMutation({
    mutationFn: async (filters: ExportFilters) => {
      // This would call an API endpoint to estimate the export size
      // For now, return a mock value
      return { estimatedRows: 1000, estimatedSize: '500 KB' };
    },
  });

  // Get export templates
  const { data: templates } = useQuery({
    queryKey: ['export-templates'],
    queryFn: () => bulkApiService.getAllTemplates(),
  });

  // Helper: Build export config
  const buildExportConfig = useCallback((): ExportConfig | null => {
    if (!session?.entityType || !session?.format) {
      return null;
    }

    return {
      entityType: session.entityType,
      format: session.format,
      filters: session.filters || {},
      columns: session.columns || [],
      options: session.options || {
        includeHeaders: true,
        includeMetadata: false,
        includeAnalytics: false,
      },
    };
  }, [session]);

  // Helper: Get export progress percentage
  const getProgressPercentage = useCallback(() => {
    return exportProgress?.percentage || 0;
  }, [exportProgress]);

  // Helper: Is export ready to start
  const isReadyToExport = useCallback(() => {
    return !!(session?.entityType && session?.format);
  }, [session]);

  return {
    // Session state
    session,
    createSession,
    updateSession,
    clearSession,
    configureExport,

    // Export operations
    startExport: startExportMutation.mutate,
    startExportAsync: startExportMutation.mutateAsync,
    isStarting: startExportMutation.isPending,

    // Quick export
    quickExport: quickExportMutation.mutate,
    quickExportAsync: quickExportMutation.mutateAsync,
    isQuickExporting: quickExportMutation.isPending,

    // Export control
    cancelExport: cancelExportMutation.mutate,
    isCancelling: cancelExportMutation.isPending,

    // Download
    downloadExport,

    // Progress and results
    exportProgress,
    exportResult,
    operationId,
    getProgressPercentage,

    // Configuration helpers
    availableColumns,
    templates,
    buildExportConfig,
    isReadyToExport,

    // Size estimation
    estimateSize: estimateSizeMutation.mutate,
    isEstimating: estimateSizeMutation.isPending,
    sizeEstimate: estimateSizeMutation.data,

    // Overall loading state
    isLoading:
      startExportMutation.isPending ||
      quickExportMutation.isPending ||
      estimateSizeMutation.isPending,
  };
};

export default useBulkExport;
