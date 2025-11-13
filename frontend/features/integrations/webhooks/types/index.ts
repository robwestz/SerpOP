/**
 * Webhook Management - Type Definitions
 *
 * Comprehensive types for webhook integration including:
 * - Webhook CRUD operations
 * - Event types (40+ system events)
 * - Delivery tracking and retry logic
 * - Signature verification
 * - Testing and debugging
 */

// ============================================================================
// Webhook Types
// ============================================================================

export interface Webhook {
  id: string;
  tenantId: string;
  name: string;
  url: string;
  isActive: boolean;
  events: WebhookEvent[];
  secret: string;
  description?: string;
  headers?: Record<string, string>;
  retryPolicy: RetryPolicy;
  authMethod?: WebhookAuthMethod;
  authConfig?: WebhookAuthConfig;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  lastTriggeredAt?: string;
  statistics: WebhookStatistics;
}

export interface WebhookConfig {
  name: string;
  url: string;
  events: WebhookEvent[];
  isActive?: boolean;
  secret?: string;
  description?: string;
  headers?: Record<string, string>;
  retryPolicy?: Partial<RetryPolicy>;
  authMethod?: WebhookAuthMethod;
  authConfig?: WebhookAuthConfig;
}

export type WebhookAuthMethod = 'none' | 'basic' | 'bearer' | 'api_key' | 'oauth2';

export interface WebhookAuthConfig {
  username?: string;
  password?: string;
  token?: string;
  apiKey?: string;
  apiKeyHeader?: string;
  oauth2Config?: {
    tokenUrl: string;
    clientId: string;
    clientSecret: string;
    scope?: string;
  };
}

export interface RetryPolicy {
  maxRetries: number;
  retryDelayMs: number;
  retryBackoff: 'linear' | 'exponential';
  retryStatusCodes: number[];
  timeoutMs: number;
}

export interface WebhookStatistics {
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  averageResponseTime: number;
  successRate: number;
  lastSuccessAt?: string;
  lastFailureAt?: string;
}

// ============================================================================
// Event Types
// ============================================================================

export type WebhookEvent =
  // Project Events
  | 'project.created'
  | 'project.updated'
  | 'project.deleted'
  | 'project.archived'
  // Keyword Events
  | 'keyword.created'
  | 'keyword.updated'
  | 'keyword.deleted'
  | 'keyword.rank_changed'
  | 'keyword.rank_improved'
  | 'keyword.rank_dropped'
  // Ranking Events
  | 'ranking.updated'
  | 'ranking.volatility_detected'
  | 'ranking.serp_feature_gained'
  | 'ranking.serp_feature_lost'
  // Audit Events
  | 'audit.started'
  | 'audit.completed'
  | 'audit.failed'
  | 'audit.critical_issue_found'
  | 'audit.issue_resolved'
  // Backlink Events
  | 'backlink.gained'
  | 'backlink.lost'
  | 'backlink.toxic_detected'
  | 'backlink.quality_changed'
  // Competitor Events
  | 'competitor.added'
  | 'competitor.removed'
  | 'competitor.ranking_change'
  | 'competitor.backlink_gap_detected'
  // Content Events
  | 'content.published'
  | 'content.updated'
  | 'content.deleted'
  | 'content.score_changed'
  // Integration Events
  | 'integration.connected'
  | 'integration.disconnected'
  | 'integration.sync_completed'
  | 'integration.sync_failed'
  | 'integration.quota_exceeded'
  // Report Events
  | 'report.generated'
  | 'report.scheduled'
  | 'report.failed'
  // Alert Events
  | 'alert.triggered'
  | 'alert.resolved'
  | 'alert.acknowledged'
  // User Events
  | 'user.created'
  | 'user.updated'
  | 'user.deleted'
  | 'user.invited'
  | 'user.role_changed'
  // Billing Events
  | 'subscription.created'
  | 'subscription.updated'
  | 'subscription.cancelled'
  | 'invoice.generated'
  | 'payment.succeeded'
  | 'payment.failed';

export interface WebhookEventCategory {
  name: string;
  events: WebhookEvent[];
  description: string;
  icon: string;
}

export const WEBHOOK_EVENT_CATEGORIES: WebhookEventCategory[] = [
  {
    name: 'Projects',
    events: ['project.created', 'project.updated', 'project.deleted', 'project.archived'],
    description: 'Project lifecycle events',
    icon: 'folder',
  },
  {
    name: 'Keywords',
    events: [
      'keyword.created',
      'keyword.updated',
      'keyword.deleted',
      'keyword.rank_changed',
      'keyword.rank_improved',
      'keyword.rank_dropped',
    ],
    description: 'Keyword tracking and ranking events',
    icon: 'hash',
  },
  {
    name: 'Rankings',
    events: [
      'ranking.updated',
      'ranking.volatility_detected',
      'ranking.serp_feature_gained',
      'ranking.serp_feature_lost',
    ],
    description: 'SERP ranking and volatility events',
    icon: 'trending-up',
  },
  {
    name: 'Audits',
    events: [
      'audit.started',
      'audit.completed',
      'audit.failed',
      'audit.critical_issue_found',
      'audit.issue_resolved',
    ],
    description: 'Site audit and technical SEO events',
    icon: 'shield-check',
  },
  {
    name: 'Backlinks',
    events: ['backlink.gained', 'backlink.lost', 'backlink.toxic_detected', 'backlink.quality_changed'],
    description: 'Backlink profile changes',
    icon: 'link',
  },
  {
    name: 'Integrations',
    events: [
      'integration.connected',
      'integration.disconnected',
      'integration.sync_completed',
      'integration.sync_failed',
      'integration.quota_exceeded',
    ],
    description: 'Third-party integration events',
    icon: 'plug',
  },
  {
    name: 'Billing',
    events: [
      'subscription.created',
      'subscription.updated',
      'subscription.cancelled',
      'invoice.generated',
      'payment.succeeded',
      'payment.failed',
    ],
    description: 'Subscription and billing events',
    icon: 'credit-card',
  },
];

// ============================================================================
// Delivery Types
// ============================================================================

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: WebhookEvent;
  payload: any;
  status: DeliveryStatus;
  statusCode?: number;
  responseBody?: string;
  responseTime?: number;
  attemptNumber: number;
  maxAttempts: number;
  error?: string;
  createdAt: string;
  deliveredAt?: string;
  nextRetryAt?: string;
}

export type DeliveryStatus = 'pending' | 'sent' | 'success' | 'failed' | 'retrying';

export interface DeliveryLog {
  id: string;
  webhookId: string;
  deliveryId: string;
  timestamp: string;
  status: DeliveryStatus;
  request: DeliveryRequest;
  response?: DeliveryResponse;
  error?: string;
}

export interface DeliveryRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
  timestamp: string;
}

export interface DeliveryResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  timestamp: string;
  duration: number;
}

// ============================================================================
// Testing Types
// ============================================================================

export interface WebhookTest {
  webhookId: string;
  event: WebhookEvent;
  testPayload?: any;
  useRealData?: boolean;
}

export interface WebhookTestResult {
  success: boolean;
  statusCode?: number;
  responseBody?: string;
  responseTime: number;
  error?: string;
  request: DeliveryRequest;
  response?: DeliveryResponse;
}

// ============================================================================
// Signature Types
// ============================================================================

export interface WebhookSignature {
  algorithm: 'sha256' | 'sha512';
  header: string;
  secret: string;
}

export interface SignatureVerification {
  isValid: boolean;
  providedSignature: string;
  expectedSignature: string;
  algorithm: string;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface WebhookApiRequest {
  page?: number;
  limit?: number;
  isActive?: boolean;
  events?: WebhookEvent[];
  search?: string;
}

export interface WebhookApiResponse {
  webhooks: Webhook[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// ============================================================================
// Hook Return Types
// ============================================================================

export interface UseWebhooksReturn {
  webhooks: Webhook[];
  isLoading: boolean;
  error: Error | null;
  createWebhook: (config: WebhookConfig) => Promise<Webhook>;
  updateWebhook: (id: string, updates: Partial<WebhookConfig>) => Promise<Webhook>;
  deleteWebhook: (id: string) => Promise<void>;
  toggleWebhook: (id: string, isActive: boolean) => Promise<Webhook>;
  testWebhook: (id: string, event: WebhookEvent) => Promise<WebhookTestResult>;
  refetch: () => Promise<void>;
}

export interface UseWebhookLogsReturn {
  logs: DeliveryLog[];
  deliveries: WebhookDelivery[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  retryDelivery: (deliveryId: string) => Promise<void>;
}

// ============================================================================
// UI Component Props
// ============================================================================

export interface WebhookManagerProps {
  onWebhookCreate?: (webhook: Webhook) => void;
  onWebhookUpdate?: (webhook: Webhook) => void;
  onWebhookDelete?: (webhookId: string) => void;
}

export interface WebhookDebuggerProps {
  webhookId: string;
}

export interface WebhookEventLogProps {
  webhookId: string;
  limit?: number;
}

// ============================================================================
// Utility Types
// ============================================================================

export interface WebhookPayloadTemplate {
  event: WebhookEvent;
  description: string;
  examplePayload: any;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxRetries: 3,
  retryDelayMs: 1000,
  retryBackoff: 'exponential',
  retryStatusCodes: [408, 429, 500, 502, 503, 504],
  timeoutMs: 10000,
};
