/**
 * Admin Types
 * Complete type definitions for admin dashboard and analytics
 */

// ============================================================================
// ADMIN USER TYPES
// ============================================================================

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  tenantId: string;
  tenant?: Tenant;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  loginCount: number;
  emailVerified: boolean;
  phone?: string;
  avatar?: string;
  metadata: Record<string, any>;
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  TENANT_ADMIN = 'TENANT_ADMIN',
  TENANT_USER = 'TENANT_USER',
  READONLY = 'READONLY',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING = 'PENDING',
  DEACTIVATED = 'DEACTIVATED',
}

export interface UserActivity {
  id: string;
  userId: string;
  user?: AdminUser;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress: string;
  userAgent: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface UserSession {
  id: string;
  userId: string;
  user?: AdminUser;
  token: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: string;
  createdAt: string;
  lastActivityAt: string;
}

export interface UserFilters {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  tenantId?: string;
  createdAfter?: string;
  createdBefore?: string;
  sortBy?: 'name' | 'email' | 'createdAt' | 'lastLoginAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface UserStats {
  total: number;
  active: number;
  suspended: number;
  pending: number;
  newToday: number;
  newThisWeek: number;
  newThisMonth: number;
  byRole: Record<UserRole, number>;
}

// ============================================================================
// TENANT MANAGEMENT TYPES
// ============================================================================

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: SubscriptionPlan;
  status: TenantStatus;
  ownerId: string;
  owner?: AdminUser;
  domain?: string;
  logo?: string;
  settings: TenantSettings;
  limits: TenantLimits;
  usage: TenantUsage;
  billing: TenantBilling;
  whiteLabel?: WhiteLabelSettings;
  createdAt: string;
  updatedAt: string;
  subscriptionEndsAt?: string;
}

export enum SubscriptionPlan {
  FREE = 'FREE',
  STARTER = 'STARTER',
  PROFESSIONAL = 'PROFESSIONAL',
  ENTERPRISE = 'ENTERPRISE',
  CUSTOM = 'CUSTOM',
}

export enum TenantStatus {
  ACTIVE = 'ACTIVE',
  TRIAL = 'TRIAL',
  SUSPENDED = 'SUSPENDED',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING',
}

export interface TenantSettings {
  timezone: string;
  language: string;
  currency: string;
  dateFormat: string;
  features: Record<string, boolean>;
  notifications: {
    email: boolean;
    slack: boolean;
    webhook: boolean;
  };
}

export interface TenantLimits {
  users: number;
  projects: number;
  keywords: number;
  domains: number;
  apiCalls: number;
  storage: number; // in MB
  reports: number;
}

export interface TenantUsage {
  users: number;
  projects: number;
  keywords: number;
  domains: number;
  apiCalls: number;
  storage: number;
  reports: number;
  lastUpdatedAt: string;
}

export interface TenantBilling {
  customerId?: string; // Stripe customer ID
  subscriptionId?: string; // Stripe subscription ID
  mrr: number; // Monthly recurring revenue
  nextBillingDate?: string;
  paymentMethod?: PaymentMethod;
  invoices: Invoice[];
}

export interface PaymentMethod {
  id: string;
  type: 'card' | 'bank_account';
  last4: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
}

export interface Invoice {
  id: string;
  number: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  dueDate: string;
  paidAt?: string;
  url?: string;
}

export interface WhiteLabelSettings {
  enabled: boolean;
  brandName: string;
  logo?: string;
  favicon?: string;
  primaryColor: string;
  secondaryColor: string;
  customDomain?: string;
  emailFromName: string;
  emailFromAddress: string;
  supportEmail: string;
}

export interface TenantFilters {
  search?: string;
  plan?: SubscriptionPlan;
  status?: TenantStatus;
  createdAfter?: string;
  createdBefore?: string;
  sortBy?: 'name' | 'createdAt' | 'mrr' | 'users';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface TenantStats {
  total: number;
  active: number;
  trial: number;
  suspended: number;
  totalMrr: number;
  averageMrr: number;
  byPlan: Record<SubscriptionPlan, number>;
  churnRate: number;
}

// ============================================================================
// PLATFORM ANALYTICS TYPES
// ============================================================================

export interface PlatformMetrics {
  users: UserMetrics;
  revenue: RevenueMetrics;
  usage: UsageMetrics;
  growth: GrowthMetrics;
  performance: PerformanceMetrics;
  timestamp: string;
}

export interface UserMetrics {
  total: number;
  active: number;
  new: number;
  churn: number;
  retention: number;
  dau: number; // Daily active users
  mau: number; // Monthly active users
  wau: number; // Weekly active users
  dauMauRatio: number;
}

export interface RevenueMetrics {
  mrr: number;
  arr: number;
  newMrr: number;
  expansionMrr: number;
  contractionMrr: number;
  churnedMrr: number;
  ltv: number; // Lifetime value
  arpu: number; // Average revenue per user
  arppu: number; // Average revenue per paying user
}

export interface UsageMetrics {
  apiCalls: number;
  totalRequests: number;
  averageResponseTime: number;
  errorRate: number;
  topFeatures: FeatureUsage[];
  topEndpoints: EndpointUsage[];
}

export interface FeatureUsage {
  feature: string;
  count: number;
  uniqueUsers: number;
  percentage: number;
}

export interface EndpointUsage {
  endpoint: string;
  method: string;
  count: number;
  averageResponseTime: number;
  errorRate: number;
}

export interface GrowthMetrics {
  userGrowth: number; // Percentage
  revenueGrowth: number; // Percentage
  userGrowthTrend: TrendData[];
  revenueGrowthTrend: TrendData[];
  acquisitionChannels: AcquisitionChannel[];
  conversionFunnel: ConversionFunnel;
}

export interface TrendData {
  date: string;
  value: number;
  change?: number;
}

export interface AcquisitionChannel {
  channel: string;
  users: number;
  revenue: number;
  conversionRate: number;
  cost?: number;
  roi?: number;
}

export interface ConversionFunnel {
  stages: FunnelStage[];
  overallConversionRate: number;
}

export interface FunnelStage {
  name: string;
  users: number;
  conversionRate: number;
  dropoffRate: number;
}

export interface PerformanceMetrics {
  uptime: number;
  averageLatency: number;
  p95Latency: number;
  p99Latency: number;
  errorRate: number;
  successRate: number;
}

export interface GeographicDistribution {
  country: string;
  countryCode: string;
  users: number;
  revenue: number;
  percentage: number;
}

export interface CohortAnalysis {
  cohortMonth: string;
  size: number;
  retention: Record<string, number>; // Month -> retention rate
}

export interface MetricsFilters {
  startDate?: string;
  endDate?: string;
  granularity?: 'hour' | 'day' | 'week' | 'month';
  tenantId?: string;
  metric?: string;
}

// ============================================================================
// FEATURE FLAG TYPES
// ============================================================================

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  type: FlagType;
  value?: any;
  rolloutStrategy: RolloutStrategy;
  targeting: FlagTargeting;
  tags: string[];
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export enum FlagType {
  BOOLEAN = 'BOOLEAN',
  STRING = 'STRING',
  NUMBER = 'NUMBER',
  JSON = 'JSON',
}

export interface RolloutStrategy {
  type: RolloutType;
  percentage?: number; // 0-100
  userIds?: string[];
  tenantIds?: string[];
  segmentIds?: string[];
  startDate?: string;
  endDate?: string;
}

export enum RolloutType {
  ALL = 'ALL',
  PERCENTAGE = 'PERCENTAGE',
  USER_IDS = 'USER_IDS',
  TENANT_IDS = 'TENANT_IDS',
  SEGMENTS = 'SEGMENTS',
  GRADUAL = 'GRADUAL',
}

export interface FlagTargeting {
  rules: TargetingRule[];
  defaultValue: boolean;
}

export interface TargetingRule {
  id: string;
  attribute: string;
  operator: TargetingOperator;
  value: any;
  enabled: boolean;
}

export enum TargetingOperator {
  EQUALS = 'EQUALS',
  NOT_EQUALS = 'NOT_EQUALS',
  CONTAINS = 'CONTAINS',
  NOT_CONTAINS = 'NOT_CONTAINS',
  GREATER_THAN = 'GREATER_THAN',
  LESS_THAN = 'LESS_THAN',
  IN = 'IN',
  NOT_IN = 'NOT_IN',
}

export interface FlagEvaluation {
  flagKey: string;
  enabled: boolean;
  value: any;
  reason: string;
  timestamp: string;
}

export interface FlagUsageStats {
  flagKey: string;
  evaluations: number;
  uniqueUsers: number;
  enabledPercentage: number;
  trend: TrendData[];
}

export interface FlagFilters {
  search?: string;
  enabled?: boolean;
  type?: FlagType;
  tags?: string[];
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

// ============================================================================
// SYSTEM HEALTH TYPES
// ============================================================================

export interface SystemHealth {
  status: HealthStatus;
  services: ServiceStatus[];
  metrics: SystemMetrics;
  alerts: Alert[];
  incidents: Incident[];
  timestamp: string;
}

export enum HealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
  MAINTENANCE = 'MAINTENANCE',
}

export interface ServiceStatus {
  name: string;
  status: HealthStatus;
  uptime: number; // Percentage
  responseTime: number; // ms
  errorRate: number; // Percentage
  lastCheck: string;
  dependencies: ServiceDependency[];
  metrics?: ServiceMetrics;
}

export interface ServiceDependency {
  name: string;
  status: HealthStatus;
  required: boolean;
}

export interface ServiceMetrics {
  cpu: number; // Percentage
  memory: number; // Percentage
  disk: number; // Percentage
  network: {
    in: number; // Mbps
    out: number; // Mbps
  };
  requests: {
    total: number;
    success: number;
    errors: number;
  };
}

export interface SystemMetrics {
  cpu: {
    usage: number;
    cores: number;
  };
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  disk: {
    used: number;
    total: number;
    percentage: number;
  };
  network: {
    bandwidth: number;
    latency: number;
  };
  database: DatabaseMetrics;
  cache: CacheMetrics;
  queue: QueueMetrics;
}

export interface DatabaseMetrics {
  connections: {
    active: number;
    idle: number;
    max: number;
  };
  queryPerformance: {
    averageTime: number;
    slowQueries: number;
  };
  size: number; // MB
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  hitRate: number; // Percentage
  size: number; // MB
  evictions: number;
}

export interface QueueMetrics {
  queues: QueueStatus[];
  totalJobs: number;
  activeJobs: number;
  failedJobs: number;
}

export interface QueueStatus {
  name: string;
  pending: number;
  active: number;
  failed: number;
  completed: number;
  delayed: number;
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  service?: string;
  metric?: string;
  threshold?: number;
  currentValue?: number;
  status: AlertStatus;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
  IGNORED = 'IGNORED',
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: IncidentStatus;
  affectedServices: string[];
  impact: string;
  createdAt: string;
  detectedAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  duration?: number; // seconds
  timeline: IncidentUpdate[];
}

export enum IncidentStatus {
  INVESTIGATING = 'INVESTIGATING',
  IDENTIFIED = 'IDENTIFIED',
  MONITORING = 'MONITORING',
  RESOLVED = 'RESOLVED',
}

export interface IncidentUpdate {
  id: string;
  message: string;
  status: IncidentStatus;
  createdBy: string;
  createdAt: string;
}

// ============================================================================
// AUDIT LOG TYPES
// ============================================================================

export interface AuditLog {
  id: string;
  userId: string;
  user?: AdminUser;
  tenantId?: string;
  tenant?: Tenant;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  changes?: AuditChange[];
  metadata: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}

export enum AuditAction {
  CREATE = 'CREATE',
  READ = 'READ',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  SUSPEND = 'SUSPEND',
  ACTIVATE = 'ACTIVATE',
  EXPORT = 'EXPORT',
  IMPORT = 'IMPORT',
}

export interface AuditChange {
  field: string;
  oldValue: any;
  newValue: any;
}

export interface AuditFilters {
  userId?: string;
  tenantId?: string;
  action?: AuditAction;
  resource?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
  timestamp: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// ============================================================================
// BULK OPERATION TYPES
// ============================================================================

export interface BulkOperation {
  id: string;
  type: BulkOperationType;
  status: BulkOperationStatus;
  totalItems: number;
  processedItems: number;
  successItems: number;
  failedItems: number;
  errors: BulkOperationError[];
  createdBy: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}

export enum BulkOperationType {
  USER_IMPORT = 'USER_IMPORT',
  USER_EXPORT = 'USER_EXPORT',
  USER_SUSPEND = 'USER_SUSPEND',
  USER_ACTIVATE = 'USER_ACTIVATE',
  TENANT_EXPORT = 'TENANT_EXPORT',
}

export enum BulkOperationStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export interface BulkOperationError {
  itemIndex: number;
  itemId?: string;
  error: string;
}
