/**
 * Bulk Operations & Import/Export System - Type Definitions
 * Comprehensive type system for bulk data operations
 */

// ==================== Enums ====================

/**
 * Supported import/export entity types
 */
export enum BulkEntityType {
  KEYWORDS = 'keywords',
  RANKINGS = 'rankings',
  DOMAINS = 'domains',
  BACKLINKS = 'backlinks',
  COMPETITORS = 'competitors',
  CONTENT = 'content',
  AUDIT_RESULTS = 'audit_results',
}

/**
 * Supported file formats
 */
export enum FileFormat {
  CSV = 'csv',
  XLSX = 'xlsx',
  JSON = 'json',
  XML = 'xml',
}

/**
 * Import/export operation status
 */
export enum OperationStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  VALIDATING = 'validating',
  MAPPING = 'mapping',
  IMPORTING = 'importing',
  EXPORTING = 'exporting',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  PARTIAL_SUCCESS = 'partial_success',
}

/**
 * Validation error severity levels
 */
export enum ValidationSeverity {
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

/**
 * Column transformation types
 */
export enum TransformationType {
  NONE = 'none',
  TRIM = 'trim',
  LOWERCASE = 'lowercase',
  UPPERCASE = 'uppercase',
  CAPITALIZE = 'capitalize',
  REMOVE_SPACES = 'remove_spaces',
  REMOVE_HTML = 'remove_html',
  PARSE_DATE = 'parse_date',
  PARSE_NUMBER = 'parse_number',
  PARSE_BOOLEAN = 'parse_boolean',
  CUSTOM = 'custom',
}

/**
 * Import wizard steps
 */
export enum ImportStep {
  SELECT_TYPE = 'select_type',
  UPLOAD_FILE = 'upload_file',
  MAP_COLUMNS = 'map_columns',
  VALIDATE_DATA = 'validate_data',
  IMPORT = 'import',
}

// ==================== File Types ====================

/**
 * Uploaded file information
 */
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  format: FileFormat;
  mimeType: string;
  uploadedAt: Date;
  url?: string;
  blob?: Blob;
}

/**
 * File upload configuration
 */
export interface FileUploadConfig {
  maxSize: number; // in bytes
  allowedFormats: FileFormat[];
  allowMultiple: boolean;
  chunkSize?: number; // for large files
}

/**
 * File parsing result
 */
export interface ParsedFile {
  headers: string[];
  rows: Record<string, any>[];
  totalRows: number;
  preview: Record<string, any>[]; // First 10 rows
  detectedTypes: Record<string, string>; // Column name -> detected type
  parseErrors: ParseError[];
}

/**
 * File parsing error
 */
export interface ParseError {
  row: number;
  column?: string;
  message: string;
  value?: any;
}

// ==================== Mapping Types ====================

/**
 * Field definition for an entity
 */
export interface EntityField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'array' | 'object';
  required: boolean;
  description?: string;
  example?: string;
  validation?: FieldValidation;
  defaultValue?: any;
}

/**
 * Field validation rules
 */
export interface FieldValidation {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  enum?: any[];
  custom?: (value: any) => boolean | string;
}

/**
 * Column mapping configuration
 */
export interface ColumnMapping {
  sourceColumn: string; // Column from file
  targetField: string; // Field in entity
  transformation?: TransformationType;
  customTransform?: (value: any) => any;
  defaultValue?: any;
  skipIfEmpty?: boolean;
}

/**
 * Complete mapping configuration
 */
export interface MappingConfiguration {
  entityType: BulkEntityType;
  mappings: ColumnMapping[];
  autoDetected: boolean;
  confidence?: number; // 0-1, for auto-detection
}

/**
 * Auto-detection result
 */
export interface AutoDetectionResult {
  mapping: MappingConfiguration;
  confidence: number;
  suggestions: ColumnSuggestion[];
}

/**
 * Column mapping suggestion
 */
export interface ColumnSuggestion {
  sourceColumn: string;
  suggestedField: string;
  confidence: number;
  reason: string;
}

// ==================== Validation Types ====================

/**
 * Validation result for entire dataset
 */
export interface ValidationResult {
  isValid: boolean;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  summary: ValidationSummary;
}

/**
 * Individual validation error
 */
export interface ValidationError {
  row: number;
  field: string;
  value: any;
  message: string;
  severity: ValidationSeverity;
  code?: string;
}

/**
 * Validation warning
 */
export interface ValidationWarning {
  row: number;
  field?: string;
  message: string;
  suggestion?: string;
}

/**
 * Validation summary
 */
export interface ValidationSummary {
  totalErrors: number;
  totalWarnings: number;
  criticalErrors: number;
  errorsByField: Record<string, number>;
  commonErrors: Array<{
    message: string;
    count: number;
  }>;
}

/**
 * Validation options
 */
export interface ValidationOptions {
  stopOnFirstError?: boolean;
  maxErrors?: number;
  validateRelationships?: boolean;
  checkDuplicates?: boolean;
  strictMode?: boolean;
}

// ==================== Progress Types ====================

/**
 * Operation progress information
 */
export interface OperationProgress {
  status: OperationStatus;
  currentStep: string;
  totalSteps: number;
  completedSteps: number;
  processedRows: number;
  totalRows: number;
  percentage: number;
  estimatedTimeRemaining?: number; // in seconds
  startedAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  speed?: number; // rows per second
}

/**
 * Batch processing configuration
 */
export interface BatchConfig {
  batchSize: number;
  concurrency: number;
  delayBetweenBatches?: number; // in ms
  retryOnError?: boolean;
  maxRetries?: number;
}

/**
 * Batch processing result
 */
export interface BatchResult {
  batchNumber: number;
  totalBatches: number;
  processedRows: number;
  successCount: number;
  failureCount: number;
  errors: Array<{
    row: number;
    error: string;
  }>;
}

// ==================== Import Types ====================

/**
 * Import configuration
 */
export interface ImportConfig {
  entityType: BulkEntityType;
  file: UploadedFile;
  mapping: MappingConfiguration;
  options: ImportOptions;
  validation: ValidationOptions;
  batch: BatchConfig;
}

/**
 * Import options
 */
export interface ImportOptions {
  mode: 'create' | 'update' | 'upsert' | 'replace';
  skipInvalidRows: boolean;
  updateExisting: boolean;
  deleteExisting?: boolean;
  projectId?: string;
  tags?: string[];
  metadata?: Record<string, any>;
  notifyOnComplete?: boolean;
  dryRun?: boolean; // Validate only, don't import
}

/**
 * Import result
 */
export interface ImportResult {
  id: string;
  status: OperationStatus;
  totalRows: number;
  processedRows: number;
  successCount: number;
  failureCount: number;
  skippedCount: number;
  duration: number; // in seconds
  errors: ValidationError[];
  warnings: ValidationWarning[];
  createdIds?: string[];
  updatedIds?: string[];
  errorReportUrl?: string;
}

/**
 * Import session state
 */
export interface ImportSession {
  id: string;
  entityType: BulkEntityType;
  currentStep: ImportStep;
  file?: UploadedFile;
  parsedData?: ParsedFile;
  mapping?: MappingConfiguration;
  validation?: ValidationResult;
  config?: ImportConfig;
  progress?: OperationProgress;
  result?: ImportResult;
  createdAt: Date;
  updatedAt: Date;
}

// ==================== Export Types ====================

/**
 * Export configuration
 */
export interface ExportConfig {
  entityType: BulkEntityType;
  format: FileFormat;
  filters: ExportFilters;
  columns: ExportColumn[];
  options: ExportOptions;
}

/**
 * Export filters
 */
export interface ExportFilters {
  projectId?: string;
  dateRange?: {
    from: Date;
    to: Date;
  };
  status?: string[];
  tags?: string[];
  search?: string;
  customFilters?: Record<string, any>;
}

/**
 * Export column configuration
 */
export interface ExportColumn {
  field: string;
  label: string;
  include: boolean;
  format?: string;
  transform?: (value: any) => any;
}

/**
 * Export options
 */
export interface ExportOptions {
  includeHeaders: boolean;
  includeMetadata: boolean;
  includeAnalytics: boolean;
  dateFormat?: string;
  numberFormat?: string;
  encoding?: 'utf-8' | 'utf-16' | 'ascii';
  delimiter?: string; // For CSV
  sheetName?: string; // For XLSX
  compression?: boolean;
  splitLargeFiles?: boolean;
  maxRowsPerFile?: number;
}

/**
 * Export result
 */
export interface ExportResult {
  id: string;
  status: OperationStatus;
  totalRows: number;
  format: FileFormat;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  duration: number;
  expiresAt?: Date;
  createdAt: Date;
}

// ==================== Template Types ====================

/**
 * Import template definition
 */
export interface ImportTemplate {
  id: string;
  name: string;
  entityType: BulkEntityType;
  format: FileFormat;
  fields: EntityField[];
  example: Record<string, any>[];
  description?: string;
  version: string;
}

/**
 * Template download options
 */
export interface TemplateDownloadOptions {
  entityType: BulkEntityType;
  format: FileFormat;
  includeExamples: boolean;
  includeInstructions: boolean;
}

// ==================== History Types ====================

/**
 * Import/export history record
 */
export interface OperationHistory {
  id: string;
  type: 'import' | 'export';
  entityType: BulkEntityType;
  status: OperationStatus;
  fileName: string;
  fileSize: number;
  totalRows: number;
  processedRows: number;
  successCount: number;
  failureCount: number;
  skippedCount?: number;
  duration: number;
  errorReportUrl?: string;
  fileUrl?: string;
  userId: string;
  userName: string;
  projectId?: string;
  projectName?: string;
  createdAt: Date;
  completedAt?: Date;
  metadata?: Record<string, any>;
}

/**
 * History filters
 */
export interface HistoryFilters {
  type?: 'import' | 'export';
  entityType?: BulkEntityType;
  status?: OperationStatus[];
  dateRange?: {
    from: Date;
    to: Date;
  };
  userId?: string;
  projectId?: string;
}

/**
 * History pagination
 */
export interface HistoryPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

// ==================== Error Report Types ====================

/**
 * Downloadable error report
 */
export interface ErrorReport {
  operationId: string;
  entityType: BulkEntityType;
  generatedAt: Date;
  totalErrors: number;
  errors: DetailedError[];
  summary: ErrorSummary;
}

/**
 * Detailed error information
 */
export interface DetailedError {
  row: number;
  originalData: Record<string, any>;
  field: string;
  value: any;
  error: string;
  severity: ValidationSeverity;
  suggestion?: string;
}

/**
 * Error summary
 */
export interface ErrorSummary {
  totalRows: number;
  errorRows: number;
  errorsByType: Record<string, number>;
  mostCommonErrors: Array<{
    error: string;
    count: number;
    affectedFields: string[];
  }>;
}

// ==================== API Response Types ====================

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

/**
 * Paginated API response
 */
export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Upload progress event
 */
export interface UploadProgressEvent {
  loaded: number;
  total: number;
  percentage: number;
  speed?: number; // bytes per second
  estimatedTimeRemaining?: number; // in seconds
}

// ==================== Utility Types ====================

/**
 * Type guard for checking if value is a valid file format
 */
export const isFileFormat = (value: any): value is FileFormat => {
  return Object.values(FileFormat).includes(value);
};

/**
 * Type guard for checking if value is a valid entity type
 */
export const isBulkEntityType = (value: any): value is BulkEntityType => {
  return Object.values(BulkEntityType).includes(value);
};

/**
 * Type guard for checking if value is a valid operation status
 */
export const isOperationStatus = (value: any): value is OperationStatus => {
  return Object.values(OperationStatus).includes(value);
};
