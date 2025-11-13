/**
 * Bulk Operations & Import/Export System - API Service
 * Handles all API interactions for bulk data operations
 */

import axios, { AxiosProgressEvent } from 'axios';
import type {
  BulkEntityType,
  FileFormat,
  ImportConfig,
  ImportResult,
  ExportConfig,
  ExportResult,
  OperationHistory,
  HistoryFilters,
  HistoryPagination,
  ValidationResult,
  ValidationOptions,
  ParsedFile,
  UploadedFile,
  MappingConfiguration,
  AutoDetectionResult,
  ImportTemplate,
  TemplateDownloadOptions,
  OperationProgress,
  ErrorReport,
  ApiResponse,
  PaginatedResponse,
  UploadProgressEvent,
} from '../types';

/**
 * Base API configuration
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
const BULK_API_PREFIX = '/bulk-operations';

/**
 * Create axios instance with default configuration
 */
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 300000, // 5 minutes for large operations
});

/**
 * Request interceptor for authentication
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response interceptor for error handling
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ==================== File Upload Service ====================

/**
 * Upload file with progress tracking
 */
export const uploadFile = async (
  file: File,
  onProgress?: (progress: UploadProgressEvent) => void
): Promise<UploadedFile> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<ApiResponse<UploadedFile>>(
    `${BULK_API_PREFIX}/upload`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentage = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress({
            loaded: progressEvent.loaded,
            total: progressEvent.total,
            percentage,
          });
        }
      },
    }
  );

  return response.data.data!;
};

/**
 * Upload file in chunks for large files
 */
export const uploadFileChunked = async (
  file: File,
  chunkSize: number = 1024 * 1024, // 1MB chunks
  onProgress?: (progress: UploadProgressEvent) => void
): Promise<UploadedFile> => {
  const totalChunks = Math.ceil(file.size / chunkSize);
  const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * chunkSize;
    const end = Math.min(start + chunkSize, file.size);
    const chunk = file.slice(start, end);

    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('chunkIndex', chunkIndex.toString());
    formData.append('totalChunks', totalChunks.toString());
    formData.append('uploadId', uploadId);
    formData.append('fileName', file.name);

    await apiClient.post(`${BULK_API_PREFIX}/upload/chunk`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (onProgress) {
      const percentage = Math.round(((chunkIndex + 1) * 100) / totalChunks);
      onProgress({
        loaded: end,
        total: file.size,
        percentage,
      });
    }
  }

  // Complete upload
  const response = await apiClient.post<ApiResponse<UploadedFile>>(
    `${BULK_API_PREFIX}/upload/complete`,
    { uploadId, fileName: file.name }
  );

  return response.data.data!;
};

// ==================== File Parsing Service ====================

/**
 * Parse uploaded file
 */
export const parseFile = async (
  fileId: string,
  format: FileFormat
): Promise<ParsedFile> => {
  const response = await apiClient.post<ApiResponse<ParsedFile>>(
    `${BULK_API_PREFIX}/parse`,
    { fileId, format }
  );

  return response.data.data!;
};

/**
 * Get file preview (first N rows)
 */
export const getFilePreview = async (
  fileId: string,
  rows: number = 10
): Promise<Record<string, any>[]> => {
  const response = await apiClient.get<ApiResponse<Record<string, any>[]>>(
    `${BULK_API_PREFIX}/preview/${fileId}`,
    { params: { rows } }
  );

  return response.data.data!;
};

// ==================== Column Mapping Service ====================

/**
 * Auto-detect column mappings
 */
export const autoDetectMapping = async (
  fileId: string,
  entityType: BulkEntityType
): Promise<AutoDetectionResult> => {
  const response = await apiClient.post<ApiResponse<AutoDetectionResult>>(
    `${BULK_API_PREFIX}/mapping/auto-detect`,
    { fileId, entityType }
  );

  return response.data.data!;
};

/**
 * Validate column mapping
 */
export const validateMapping = async (
  mapping: MappingConfiguration
): Promise<{ valid: boolean; errors: string[] }> => {
  const response = await apiClient.post<
    ApiResponse<{ valid: boolean; errors: string[] }>
  >(`${BULK_API_PREFIX}/mapping/validate`, mapping);

  return response.data.data!;
};

/**
 * Get entity fields definition
 */
export const getEntityFields = async (
  entityType: BulkEntityType
): Promise<any[]> => {
  const response = await apiClient.get<ApiResponse<any[]>>(
    `${BULK_API_PREFIX}/fields/${entityType}`
  );

  return response.data.data!;
};

// ==================== Data Validation Service ====================

/**
 * Validate data before import
 */
export const validateData = async (
  fileId: string,
  mapping: MappingConfiguration,
  options?: ValidationOptions
): Promise<ValidationResult> => {
  const response = await apiClient.post<ApiResponse<ValidationResult>>(
    `${BULK_API_PREFIX}/validate`,
    { fileId, mapping, options }
  );

  return response.data.data!;
};

/**
 * Validate single row
 */
export const validateRow = async (
  data: Record<string, any>,
  entityType: BulkEntityType
): Promise<{ valid: boolean; errors: string[] }> => {
  const response = await apiClient.post<
    ApiResponse<{ valid: boolean; errors: string[] }>
  >(`${BULK_API_PREFIX}/validate/row`, { data, entityType });

  return response.data.data!;
};

// ==================== Import Service ====================

/**
 * Start bulk import operation
 */
export const startImport = async (
  config: ImportConfig
): Promise<{ operationId: string }> => {
  const response = await apiClient.post<ApiResponse<{ operationId: string }>>(
    `${BULK_API_PREFIX}/import/start`,
    config
  );

  return response.data.data!;
};

/**
 * Get import progress
 */
export const getImportProgress = async (
  operationId: string
): Promise<OperationProgress> => {
  const response = await apiClient.get<ApiResponse<OperationProgress>>(
    `${BULK_API_PREFIX}/import/progress/${operationId}`
  );

  return response.data.data!;
};

/**
 * Cancel import operation
 */
export const cancelImport = async (operationId: string): Promise<void> => {
  await apiClient.post(`${BULK_API_PREFIX}/import/cancel/${operationId}`);
};

/**
 * Pause import operation
 */
export const pauseImport = async (operationId: string): Promise<void> => {
  await apiClient.post(`${BULK_API_PREFIX}/import/pause/${operationId}`);
};

/**
 * Resume import operation
 */
export const resumeImport = async (operationId: string): Promise<void> => {
  await apiClient.post(`${BULK_API_PREFIX}/import/resume/${operationId}`);
};

/**
 * Get import result
 */
export const getImportResult = async (
  operationId: string
): Promise<ImportResult> => {
  const response = await apiClient.get<ApiResponse<ImportResult>>(
    `${BULK_API_PREFIX}/import/result/${operationId}`
  );

  return response.data.data!;
};

/**
 * Retry failed import
 */
export const retryImport = async (operationId: string): Promise<void> => {
  await apiClient.post(`${BULK_API_PREFIX}/import/retry/${operationId}`);
};

// ==================== Export Service ====================

/**
 * Start bulk export operation
 */
export const startExport = async (
  config: ExportConfig
): Promise<{ operationId: string }> => {
  const response = await apiClient.post<ApiResponse<{ operationId: string }>>(
    `${BULK_API_PREFIX}/export/start`,
    config
  );

  return response.data.data!;
};

/**
 * Get export progress
 */
export const getExportProgress = async (
  operationId: string
): Promise<OperationProgress> => {
  const response = await apiClient.get<ApiResponse<OperationProgress>>(
    `${BULK_API_PREFIX}/export/progress/${operationId}`
  );

  return response.data.data!;
};

/**
 * Cancel export operation
 */
export const cancelExport = async (operationId: string): Promise<void> => {
  await apiClient.post(`${BULK_API_PREFIX}/export/cancel/${operationId}`);
};

/**
 * Get export result
 */
export const getExportResult = async (
  operationId: string
): Promise<ExportResult> => {
  const response = await apiClient.get<ApiResponse<ExportResult>>(
    `${BULK_API_PREFIX}/export/result/${operationId}`
  );

  return response.data.data!;
};

/**
 * Download export file
 */
export const downloadExportFile = async (
  operationId: string,
  fileName?: string
): Promise<void> => {
  const response = await apiClient.get(
    `${BULK_API_PREFIX}/export/download/${operationId}`,
    {
      responseType: 'blob',
    }
  );

  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName || `export_${operationId}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ==================== Template Service ====================

/**
 * Get import template
 */
export const getImportTemplate = async (
  entityType: BulkEntityType
): Promise<ImportTemplate> => {
  const response = await apiClient.get<ApiResponse<ImportTemplate>>(
    `${BULK_API_PREFIX}/templates/${entityType}`
  );

  return response.data.data!;
};

/**
 * Download import template
 */
export const downloadTemplate = async (
  options: TemplateDownloadOptions
): Promise<void> => {
  const response = await apiClient.post(
    `${BULK_API_PREFIX}/templates/download`,
    options,
    {
      responseType: 'blob',
    }
  );

  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `${options.entityType}_template.${options.format}`
  );
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Get all available templates
 */
export const getAllTemplates = async (): Promise<ImportTemplate[]> => {
  const response = await apiClient.get<ApiResponse<ImportTemplate[]>>(
    `${BULK_API_PREFIX}/templates`
  );

  return response.data.data!;
};

// ==================== History Service ====================

/**
 * Get operation history
 */
export const getOperationHistory = async (
  filters?: HistoryFilters,
  pagination?: Partial<HistoryPagination>
): Promise<PaginatedResponse<OperationHistory>> => {
  const response = await apiClient.get<PaginatedResponse<OperationHistory>>(
    `${BULK_API_PREFIX}/history`,
    {
      params: {
        ...filters,
        page: pagination?.page || 1,
        pageSize: pagination?.pageSize || 20,
      },
    }
  );

  return response.data;
};

/**
 * Get single operation details
 */
export const getOperationDetails = async (
  operationId: string
): Promise<OperationHistory> => {
  const response = await apiClient.get<ApiResponse<OperationHistory>>(
    `${BULK_API_PREFIX}/history/${operationId}`
  );

  return response.data.data!;
};

/**
 * Delete operation from history
 */
export const deleteOperation = async (operationId: string): Promise<void> => {
  await apiClient.delete(`${BULK_API_PREFIX}/history/${operationId}`);
};

/**
 * Retry operation from history
 */
export const retryOperation = async (
  operationId: string
): Promise<{ newOperationId: string }> => {
  const response = await apiClient.post<
    ApiResponse<{ newOperationId: string }>
  >(`${BULK_API_PREFIX}/history/${operationId}/retry`);

  return response.data.data!;
};

// ==================== Error Report Service ====================

/**
 * Get error report
 */
export const getErrorReport = async (
  operationId: string
): Promise<ErrorReport> => {
  const response = await apiClient.get<ApiResponse<ErrorReport>>(
    `${BULK_API_PREFIX}/errors/${operationId}`
  );

  return response.data.data!;
};

/**
 * Download error report
 */
export const downloadErrorReport = async (
  operationId: string,
  format: 'csv' | 'json' = 'csv'
): Promise<void> => {
  const response = await apiClient.get(
    `${BULK_API_PREFIX}/errors/${operationId}/download`,
    {
      params: { format },
      responseType: 'blob',
    }
  );

  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `errors_${operationId}.${format}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ==================== Statistics Service ====================

/**
 * Get bulk operations statistics
 */
export const getStatistics = async (
  dateRange?: { from: Date; to: Date }
): Promise<{
  totalOperations: number;
  successfulOperations: number;
  failedOperations: number;
  totalRowsProcessed: number;
  averageProcessingTime: number;
  popularEntityTypes: Array<{ type: BulkEntityType; count: number }>;
}> => {
  const response = await apiClient.get<
    ApiResponse<{
      totalOperations: number;
      successfulOperations: number;
      failedOperations: number;
      totalRowsProcessed: number;
      averageProcessingTime: number;
      popularEntityTypes: Array<{ type: BulkEntityType; count: number }>;
    }>
  >(`${BULK_API_PREFIX}/statistics`, {
    params: dateRange,
  });

  return response.data.data!;
};

// ==================== Utility Functions ====================

/**
 * Check API health
 */
export const checkHealth = async (): Promise<{ healthy: boolean }> => {
  const response = await apiClient.get<ApiResponse<{ healthy: boolean }>>(
    `${BULK_API_PREFIX}/health`
  );

  return response.data.data!;
};

/**
 * Get API limits
 */
export const getLimits = async (): Promise<{
  maxFileSize: number;
  maxRows: number;
  supportedFormats: FileFormat[];
  batchSize: number;
}> => {
  const response = await apiClient.get<
    ApiResponse<{
      maxFileSize: number;
      maxRows: number;
      supportedFormats: FileFormat[];
      batchSize: number;
    }>
  >(`${BULK_API_PREFIX}/limits`);

  return response.data.data!;
};

/**
 * Default export object
 */
const bulkApiService = {
  // File Upload
  uploadFile,
  uploadFileChunked,

  // File Parsing
  parseFile,
  getFilePreview,

  // Column Mapping
  autoDetectMapping,
  validateMapping,
  getEntityFields,

  // Data Validation
  validateData,
  validateRow,

  // Import
  startImport,
  getImportProgress,
  cancelImport,
  pauseImport,
  resumeImport,
  getImportResult,
  retryImport,

  // Export
  startExport,
  getExportProgress,
  cancelExport,
  getExportResult,
  downloadExportFile,

  // Templates
  getImportTemplate,
  downloadTemplate,
  getAllTemplates,

  // History
  getOperationHistory,
  getOperationDetails,
  deleteOperation,
  retryOperation,

  // Error Reports
  getErrorReport,
  downloadErrorReport,

  // Statistics
  getStatistics,

  // Utility
  checkHealth,
  getLimits,
};

export default bulkApiService;
