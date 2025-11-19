/**
 * Scheduled Reports - Type Definitions
 *
 * Complete type system for report scheduling, execution, and delivery.
 */

// ============================================================================
// ENUMS
// ============================================================================

export enum ScheduleFrequency {
  ONCE = 'once',
  HOURLY = 'hourly',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
  CUSTOM_CRON = 'custom_cron',
}

export enum DeliveryFormat {
  PDF = 'pdf',
  CSV = 'csv',
  EXCEL = 'excel',
  JSON = 'json',
  HTML = 'html',
}

export enum ScheduleStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  EXPIRED = 'expired',
  ERROR = 'error',
}

export enum ExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum DayOfWeek {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday',
}

export enum MonthOfYear {
  JANUARY = 1,
  FEBRUARY = 2,
  MARCH = 3,
  APRIL = 4,
  MAY = 5,
  JUNE = 6,
  JULY = 7,
  AUGUST = 8,
  SEPTEMBER = 9,
  OCTOBER = 10,
  NOVEMBER = 11,
  DECEMBER = 12,
}

// ============================================================================
// CORE TYPES
// ============================================================================

export interface ReportSchedule {
  id: string;
  reportId: string;
  name: string;
  description?: string;
  frequency: ScheduleFrequency;
  cronExpression?: string; // For custom_cron frequency
  configuration: ScheduleConfiguration;
  delivery: DeliveryConfiguration;
  conditions?: ScheduleCondition[];
  status: ScheduleStatus;
  nextRunAt: string;
  lastRunAt?: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  metadata?: Record<string, any>;
}

export interface ScheduleConfiguration {
  // Time settings
  time?: string; // HH:mm format
  hour?: number; // 0-23
  minute?: number; // 0-59

  // Day settings
  dayOfWeek?: DayOfWeek[];
  dayOfMonth?: number; // 1-31
  weekOfMonth?: number; // 1-4, -1 for last week

  // Month settings
  monthOfYear?: MonthOfYear[];

  // Date range
  startDate?: string;
  endDate?: string;

  // Execution limits
  maxExecutions?: number;
  executionCount?: number;

  // Retry settings
  retryOnFailure?: boolean;
  maxRetries?: number;
  retryDelay?: number; // in minutes
}

export interface DeliveryConfiguration {
  // Recipients
  recipients: EmailRecipient[];
  ccRecipients?: EmailRecipient[];
  bccRecipients?: EmailRecipient[];

  // Format
  format: DeliveryFormat[];
  pdfOptions?: PDFOptions;
  csvOptions?: CSVOptions;
  excelOptions?: ExcelOptions;

  // Email settings
  subject: string;
  emailBody?: string;
  attachReports: boolean;
  embedInEmail?: boolean;

  // White-label settings
  whiteLabel?: WhiteLabelSettings;

  // Delivery options
  uploadToCloud?: CloudUploadSettings;
  webhookUrl?: string;
  slackWebhook?: string;
}

export interface EmailRecipient {
  email: string;
  name?: string;
  role?: string;
}

export interface PDFOptions {
  orientation?: 'portrait' | 'landscape';
  pageSize?: 'a4' | 'letter' | 'legal' | 'tabloid';
  includeCharts?: boolean;
  includeTables?: boolean;
  includeRawData?: boolean;
  compress?: boolean;
  quality?: 'low' | 'medium' | 'high';
}

export interface CSVOptions {
  delimiter?: ',' | ';' | '\t' | '|';
  includeHeaders?: boolean;
  encoding?: 'utf-8' | 'iso-8859-1';
  separateFiles?: boolean; // One file per widget
}

export interface ExcelOptions {
  includeFormatting?: boolean;
  includeCharts?: boolean;
  separateSheets?: boolean; // One sheet per widget
  protectWorkbook?: boolean;
  password?: string;
}

export interface WhiteLabelSettings {
  enabled: boolean;
  companyName?: string;
  companyLogo?: string;
  brandColor?: string;
  customDomain?: string;
  hideWatermark?: boolean;
}

export interface CloudUploadSettings {
  provider: 'aws' | 'google' | 'azure' | 'dropbox';
  bucket?: string;
  path?: string;
  publicAccess?: boolean;
  retentionDays?: number;
}

export interface ScheduleCondition {
  field: string;
  operator: string;
  value: any;
  action: 'skip' | 'notify' | 'cancel';
  message?: string;
}

// ============================================================================
// EXECUTION TYPES
// ============================================================================

export interface ScheduleExecution {
  id: string;
  scheduleId: string;
  reportId: string;
  status: ExecutionStatus;
  startedAt: string;
  completedAt?: string;
  duration?: number; // in seconds
  result?: ExecutionResult;
  error?: ExecutionError;
  retryCount: number;
  metadata?: Record<string, any>;
}

export interface ExecutionResult {
  reportsGenerated: GeneratedReport[];
  recipientsNotified: string[];
  deliveryStatus: DeliveryStatus[];
  dataSnapshot?: any;
  metricsCollected?: Record<string, any>;
}

export interface GeneratedReport {
  format: DeliveryFormat;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  generatedAt: string;
  expiresAt?: string;
}

export interface DeliveryStatus {
  recipient: string;
  status: 'sent' | 'failed' | 'bounced';
  sentAt?: string;
  error?: string;
}

export interface ExecutionError {
  code: string;
  message: string;
  details?: any;
  stack?: string;
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

export interface CreateScheduleRequest {
  reportId: string;
  name: string;
  description?: string;
  frequency: ScheduleFrequency;
  cronExpression?: string;
  configuration: Partial<ScheduleConfiguration>;
  delivery: DeliveryConfiguration;
  conditions?: ScheduleCondition[];
  timezone?: string;
}

export interface UpdateScheduleRequest {
  name?: string;
  description?: string;
  frequency?: ScheduleFrequency;
  cronExpression?: string;
  configuration?: Partial<ScheduleConfiguration>;
  delivery?: Partial<DeliveryConfiguration>;
  conditions?: ScheduleCondition[];
  status?: ScheduleStatus;
  timezone?: string;
}

export interface ListSchedulesRequest {
  reportId?: string;
  status?: ScheduleStatus;
  frequency?: ScheduleFrequency;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'nextRunAt' | 'lastRunAt' | 'createdAt';
  sortDirection?: 'asc' | 'desc';
}

export interface ListSchedulesResponse {
  schedules: ReportSchedule[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ListExecutionsRequest {
  scheduleId?: string;
  reportId?: string;
  status?: ExecutionStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface ListExecutionsResponse {
  executions: ScheduleExecution[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ExecuteScheduleRequest {
  scheduleId: string;
  override?: {
    recipients?: string[];
    format?: DeliveryFormat[];
  };
}

export interface ValidateScheduleRequest {
  frequency: ScheduleFrequency;
  cronExpression?: string;
  configuration: Partial<ScheduleConfiguration>;
  timezone?: string;
}

export interface ValidateScheduleResponse {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  nextExecutions?: string[]; // Next 5 execution times
}

// ============================================================================
// CRON EXPRESSION TYPES
// ============================================================================

export interface CronExpression {
  minute: string; // 0-59 or *
  hour: string; // 0-23 or *
  dayOfMonth: string; // 1-31 or *
  month: string; // 1-12 or *
  dayOfWeek: string; // 0-6 (Sun-Sat) or *
}

export interface ParsedCron {
  expression: string;
  parsed: CronExpression;
  description: string;
  nextRuns: Date[];
  isValid: boolean;
  errors?: string[];
}

// ============================================================================
// STATISTICS TYPES
// ============================================================================

export interface ScheduleStatistics {
  scheduleId: string;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  successRate: number;
  averageDuration: number;
  lastExecution?: ScheduleExecution;
  nextExecution?: string;
  recipientCount: number;
  reportsSent: number;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export const FREQUENCY_LABELS: Record<ScheduleFrequency, string> = {
  [ScheduleFrequency.ONCE]: 'One time',
  [ScheduleFrequency.HOURLY]: 'Hourly',
  [ScheduleFrequency.DAILY]: 'Daily',
  [ScheduleFrequency.WEEKLY]: 'Weekly',
  [ScheduleFrequency.MONTHLY]: 'Monthly',
  [ScheduleFrequency.QUARTERLY]: 'Quarterly',
  [ScheduleFrequency.YEARLY]: 'Yearly',
  [ScheduleFrequency.CUSTOM_CRON]: 'Custom schedule',
};

export const FORMAT_LABELS: Record<DeliveryFormat, string> = {
  [DeliveryFormat.PDF]: 'PDF Document',
  [DeliveryFormat.CSV]: 'CSV File',
  [DeliveryFormat.EXCEL]: 'Excel Workbook',
  [DeliveryFormat.JSON]: 'JSON Data',
  [DeliveryFormat.HTML]: 'HTML Report',
};

export const STATUS_COLORS: Record<ScheduleStatus, string> = {
  [ScheduleStatus.ACTIVE]: 'success',
  [ScheduleStatus.PAUSED]: 'warning',
  [ScheduleStatus.EXPIRED]: 'secondary',
  [ScheduleStatus.ERROR]: 'destructive',
};

export const EXECUTION_STATUS_COLORS: Record<ExecutionStatus, string> = {
  [ExecutionStatus.PENDING]: 'secondary',
  [ExecutionStatus.RUNNING]: 'default',
  [ExecutionStatus.SUCCESS]: 'success',
  [ExecutionStatus.FAILED]: 'destructive',
  [ExecutionStatus.CANCELLED]: 'secondary',
};

// ============================================================================
// DEFAULT VALUES
// ============================================================================

export const DEFAULT_SCHEDULE_CONFIGURATION: ScheduleConfiguration = {
  time: '09:00',
  hour: 9,
  minute: 0,
  retryOnFailure: true,
  maxRetries: 3,
  retryDelay: 30,
};

export const DEFAULT_DELIVERY_CONFIGURATION: Partial<DeliveryConfiguration> = {
  recipients: [],
  format: [DeliveryFormat.PDF],
  subject: 'Scheduled Report: {{reportName}}',
  attachReports: true,
  embedInEmail: false,
  pdfOptions: {
    orientation: 'portrait',
    pageSize: 'a4',
    includeCharts: true,
    includeTables: true,
    compress: false,
    quality: 'high',
  },
};

export const DEFAULT_PDF_OPTIONS: PDFOptions = {
  orientation: 'portrait',
  pageSize: 'a4',
  includeCharts: true,
  includeTables: true,
  includeRawData: false,
  compress: false,
  quality: 'high',
};
