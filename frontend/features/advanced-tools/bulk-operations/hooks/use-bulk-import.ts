/**
 * useBulkImport Hook
 * Manages bulk import operations with React Query
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import bulkApiService from '../services/bulk-api.service';
import { parseCSV } from '../utils/csv-parser';
import { autoDetectMapping, mapAllRows } from '../utils/data-mapper';
import { validateAllRows } from '../utils/validators';
import type {
  BulkEntityType,
  FileFormat,
  ImportConfig,
  ImportSession,
  ImportStep,
  UploadedFile,
  ParsedFile,
  MappingConfiguration,
  ValidationResult,
  ImportResult,
  OperationProgress,
  EntityField,
  UploadProgressEvent,
} from '../types';

/**
 * Import session state
 */
interface ImportSessionState {
  session: ImportSession | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Hook options
 */
interface UseBulkImportOptions {
  onSuccess?: (result: ImportResult) => void;
  onError?: (error: Error) => void;
  autoStartPolling?: boolean;
  pollingInterval?: number;
}

/**
 * useBulkImport Hook
 */
export const useBulkImport = (options?: UseBulkImportOptions) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<ImportSession | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressEvent | null>(null);
  const [operationId, setOperationId] = useState<string | null>(null);

  // Create new import session
  const createSession = useCallback((entityType: BulkEntityType) => {
    const newSession: ImportSession = {
      id: `session_${Date.now()}`,
      entityType,
      currentStep: ImportStep.SELECT_TYPE,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setSession(newSession);
    return newSession;
  }, []);

  // Update session
  const updateSession = useCallback((updates: Partial<ImportSession>) => {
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
    setUploadProgress(null);
    setOperationId(null);
  }, []);

  // Step 1: Upload file
  const uploadFileMutation = useMutation({
    mutationFn: async (file: File) => {
      return bulkApiService.uploadFile(file, setUploadProgress);
    },
    onSuccess: (uploadedFile) => {
      updateSession({
        file: uploadedFile,
        currentStep: ImportStep.UPLOAD_FILE,
      });
      toast.success('File uploaded successfully');
    },
    onError: (error: Error) => {
      toast.error(`Upload failed: ${error.message}`);
      options?.onError?.(error);
    },
  });

  // Step 2: Parse file
  const parseFileMutation = useMutation({
    mutationFn: async (params: { fileId: string; format: FileFormat }) => {
      return bulkApiService.parseFile(params.fileId, params.format);
    },
    onSuccess: (parsedData) => {
      updateSession({
        parsedData,
        currentStep: ImportStep.MAP_COLUMNS,
      });
      toast.success('File parsed successfully');
    },
    onError: (error: Error) => {
      toast.error(`Parse failed: ${error.message}`);
      options?.onError?.(error);
    },
  });

  // Get entity fields
  const { data: entityFields } = useQuery({
    queryKey: ['entity-fields', session?.entityType],
    queryFn: () => bulkApiService.getEntityFields(session!.entityType),
    enabled: !!session?.entityType,
  });

  // Step 3: Auto-detect mapping
  const autoDetectMappingMutation = useMutation({
    mutationFn: async () => {
      if (!session?.file || !session?.entityType) {
        throw new Error('Missing file or entity type');
      }
      return bulkApiService.autoDetectMapping(session.file.id, session.entityType);
    },
    onSuccess: (result) => {
      updateSession({
        mapping: result.mapping,
        currentStep: ImportStep.MAP_COLUMNS,
      });
      toast.success('Column mapping detected');
    },
    onError: (error: Error) => {
      toast.error(`Mapping detection failed: ${error.message}`);
    },
  });

  // Step 4: Validate data
  const validateDataMutation = useMutation({
    mutationFn: async (mapping: MappingConfiguration) => {
      if (!session?.file) {
        throw new Error('Missing file');
      }
      return bulkApiService.validateData(session.file.id, mapping);
    },
    onSuccess: (validationResult) => {
      updateSession({
        validation: validationResult,
        currentStep: ImportStep.VALIDATE_DATA,
      });

      if (validationResult.isValid) {
        toast.success('Data validation passed');
      } else {
        toast.warning(
          `Validation found ${validationResult.invalidRows} invalid rows`
        );
      }
    },
    onError: (error: Error) => {
      toast.error(`Validation failed: ${error.message}`);
      options?.onError?.(error);
    },
  });

  // Step 5: Start import
  const startImportMutation = useMutation({
    mutationFn: async (config: ImportConfig) => {
      return bulkApiService.startImport(config);
    },
    onSuccess: (result) => {
      setOperationId(result.operationId);
      updateSession({
        currentStep: ImportStep.IMPORT,
      });
      toast.success('Import started');
    },
    onError: (error: Error) => {
      toast.error(`Import failed: ${error.message}`);
      options?.onError?.(error);
    },
  });

  // Poll import progress
  const { data: importProgress } = useQuery({
    queryKey: ['import-progress', operationId],
    queryFn: () => bulkApiService.getImportProgress(operationId!),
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
  });

  // Get import result
  const { data: importResult } = useQuery({
    queryKey: ['import-result', operationId],
    queryFn: () => bulkApiService.getImportResult(operationId!),
    enabled: importProgress?.status === 'completed',
    onSuccess: (result) => {
      updateSession({ result });
      options?.onSuccess?.(result);
      toast.success(
        `Import completed: ${result.successCount} rows imported successfully`
      );
    },
  });

  // Cancel import
  const cancelImportMutation = useMutation({
    mutationFn: async () => {
      if (!operationId) throw new Error('No operation ID');
      return bulkApiService.cancelImport(operationId);
    },
    onSuccess: () => {
      setOperationId(null);
      toast.info('Import cancelled');
      queryClient.invalidateQueries({ queryKey: ['import-progress', operationId] });
    },
  });

  // Pause import
  const pauseImportMutation = useMutation({
    mutationFn: async () => {
      if (!operationId) throw new Error('No operation ID');
      return bulkApiService.pauseImport(operationId);
    },
    onSuccess: () => {
      toast.info('Import paused');
      queryClient.invalidateQueries({ queryKey: ['import-progress', operationId] });
    },
  });

  // Resume import
  const resumeImportMutation = useMutation({
    mutationFn: async () => {
      if (!operationId) throw new Error('No operation ID');
      return bulkApiService.resumeImport(operationId);
    },
    onSuccess: () => {
      toast.info('Import resumed');
      queryClient.invalidateQueries({ queryKey: ['import-progress', operationId] });
    },
  });

  // Download error report
  const downloadErrorReport = useCallback(async () => {
    if (!operationId) {
      toast.error('No operation ID');
      return;
    }
    try {
      await bulkApiService.downloadErrorReport(operationId);
      toast.success('Error report downloaded');
    } catch (error) {
      toast.error('Failed to download error report');
    }
  }, [operationId]);

  // Navigate to step
  const goToStep = useCallback((step: ImportStep) => {
    updateSession({ currentStep: step });
  }, [updateSession]);

  // Helper: Get current step number
  const getCurrentStepNumber = useCallback(() => {
    const steps = [
      ImportStep.SELECT_TYPE,
      ImportStep.UPLOAD_FILE,
      ImportStep.MAP_COLUMNS,
      ImportStep.VALIDATE_DATA,
      ImportStep.IMPORT,
    ];
    return session?.currentStep ? steps.indexOf(session.currentStep) + 1 : 0;
  }, [session?.currentStep]);

  return {
    // Session state
    session,
    createSession,
    updateSession,
    clearSession,
    goToStep,
    getCurrentStepNumber,

    // File upload
    uploadFile: uploadFileMutation.mutate,
    uploadFileAsync: uploadFileMutation.mutateAsync,
    isUploading: uploadFileMutation.isPending,
    uploadProgress,

    // File parsing
    parseFile: parseFileMutation.mutate,
    parseFileAsync: parseFileMutation.mutateAsync,
    isParsing: parseFileMutation.isPending,

    // Entity fields
    entityFields,

    // Mapping
    autoDetectMapping: autoDetectMappingMutation.mutate,
    autoDetectMappingAsync: autoDetectMappingMutation.mutateAsync,
    isDetectingMapping: autoDetectMappingMutation.isPending,

    // Validation
    validateData: validateDataMutation.mutate,
    validateDataAsync: validateDataMutation.mutateAsync,
    isValidating: validateDataMutation.isPending,

    // Import
    startImport: startImportMutation.mutate,
    startImportAsync: startImportMutation.mutateAsync,
    isStartingImport: startImportMutation.isPending,

    // Import control
    cancelImport: cancelImportMutation.mutate,
    pauseImport: pauseImportMutation.mutate,
    resumeImport: resumeImportMutation.mutate,
    isCancelling: cancelImportMutation.isPending,
    isPausing: pauseImportMutation.isPending,
    isResuming: resumeImportMutation.isPending,

    // Progress and results
    importProgress,
    importResult,
    operationId,

    // Error reporting
    downloadErrorReport,

    // Overall loading state
    isLoading:
      uploadFileMutation.isPending ||
      parseFileMutation.isPending ||
      autoDetectMappingMutation.isPending ||
      validateDataMutation.isPending ||
      startImportMutation.isPending,
  };
};

export default useBulkImport;
