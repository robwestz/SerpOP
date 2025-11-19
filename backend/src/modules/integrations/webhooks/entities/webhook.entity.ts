import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Tenant } from '../../../../database/entities/tenant.entity';
import { Project } from '../../../../database/entities/project.entity';
import { WebhookDelivery } from './webhook-delivery.entity';

/**
 * Comprehensive Webhook Event Types
 * 40+ system events across all major modules
 */
export enum WebhookEvent {
  // Project Events
  PROJECT_CREATED = 'project.created',
  PROJECT_UPDATED = 'project.updated',
  PROJECT_DELETED = 'project.deleted',
  PROJECT_ARCHIVED = 'project.archived',

  // Keyword Events
  KEYWORD_CREATED = 'keyword.created',
  KEYWORD_UPDATED = 'keyword.updated',
  KEYWORD_DELETED = 'keyword.deleted',
  KEYWORD_RANK_CHANGED = 'keyword.rank_changed',
  KEYWORD_RANK_IMPROVED = 'keyword.rank_improved',
  KEYWORD_RANK_DROPPED = 'keyword.rank_dropped',

  // Ranking Events
  RANKING_UPDATED = 'ranking.updated',
  RANKING_VOLATILITY_DETECTED = 'ranking.volatility_detected',
  RANKING_SERP_FEATURE_GAINED = 'ranking.serp_feature_gained',
  RANKING_SERP_FEATURE_LOST = 'ranking.serp_feature_lost',

  // Audit Events
  AUDIT_STARTED = 'audit.started',
  AUDIT_COMPLETED = 'audit.completed',
  AUDIT_FAILED = 'audit.failed',
  AUDIT_CRITICAL_ISSUE_FOUND = 'audit.critical_issue_found',
  AUDIT_ISSUE_RESOLVED = 'audit.issue_resolved',

  // Backlink Events
  BACKLINK_GAINED = 'backlink.gained',
  BACKLINK_LOST = 'backlink.lost',
  BACKLINK_TOXIC_DETECTED = 'backlink.toxic_detected',
  BACKLINK_QUALITY_CHANGED = 'backlink.quality_changed',

  // Competitor Events
  COMPETITOR_ADDED = 'competitor.added',
  COMPETITOR_REMOVED = 'competitor.removed',
  COMPETITOR_RANKING_CHANGE = 'competitor.ranking_change',
  COMPETITOR_BACKLINK_GAP_DETECTED = 'competitor.backlink_gap_detected',

  // Content Events
  CONTENT_PUBLISHED = 'content.published',
  CONTENT_UPDATED = 'content.updated',
  CONTENT_DELETED = 'content.deleted',
  CONTENT_SCORE_CHANGED = 'content.score_changed',

  // Integration Events
  INTEGRATION_CONNECTED = 'integration.connected',
  INTEGRATION_DISCONNECTED = 'integration.disconnected',
  INTEGRATION_SYNC_COMPLETED = 'integration.sync_completed',
  INTEGRATION_SYNC_FAILED = 'integration.sync_failed',
  INTEGRATION_QUOTA_EXCEEDED = 'integration.quota_exceeded',

  // Report Events
  REPORT_GENERATED = 'report.generated',
  REPORT_SCHEDULED = 'report.scheduled',
  REPORT_FAILED = 'report.failed',

  // Alert Events
  ALERT_TRIGGERED = 'alert.triggered',
  ALERT_RESOLVED = 'alert.resolved',
  ALERT_ACKNOWLEDGED = 'alert.acknowledged',

  // User Events
  USER_CREATED = 'user.created',
  USER_UPDATED = 'user.updated',
  USER_DELETED = 'user.deleted',
  USER_INVITED = 'user.invited',
  USER_ROLE_CHANGED = 'user.role_changed',

  // Billing Events
  SUBSCRIPTION_CREATED = 'subscription.created',
  SUBSCRIPTION_UPDATED = 'subscription.updated',
  SUBSCRIPTION_CANCELLED = 'subscription.cancelled',
  INVOICE_GENERATED = 'invoice.generated',
  PAYMENT_SUCCEEDED = 'payment.succeeded',
  PAYMENT_FAILED = 'payment.failed',

  // Legacy events
  RANKING_CHANGED = 'ranking.changed',
  KEYWORD_ADDED = 'keyword.added',
  BACKLINK_FOUND = 'backlink.found',
  BACKLINK_LOST_LEGACY = 'backlink.lost',
  COMPETITOR_DETECTED = 'competitor.detected',
  AUDIT_COMPLETED_LEGACY = 'audit.completed',
  CONTENT_ANALYZED = 'content.analyzed',
}

export type WebhookAuthMethod = 'none' | 'basic' | 'bearer' | 'api_key' | 'oauth2';

export interface RetryPolicy {
  maxRetries: number;
  retryDelayMs: number;
  retryBackoff: 'linear' | 'exponential';
  retryStatusCodes: number[];
  timeoutMs: number;
}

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

export interface WebhookStatistics {
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  averageResponseTime: number;
  successRate: number;
  lastSuccessAt?: string;
  lastFailureAt?: string;
}

/**
 * Webhook Entity
 * Stores webhook registrations for external integrations
 * ~50 LOC
 */
@Entity('webhooks')
@Index(['tenantId', 'isActive'])
@Index(['projectId', 'isActive'])
@Index(['createdAt', 'tenantId'])
export class Webhook {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  projectId: string;

  @ManyToOne(() => Project, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'projectId' })
  project: Project;

  @OneToMany(() => WebhookDelivery, delivery => delivery.webhook, {
    cascade: true,
  })
  deliveries: WebhookDelivery[];

  // Core webhook configuration
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: WebhookEvent,
    array: true,
  })
  events: WebhookEvent[];

  @Column({ type: 'text' })
  secret: string;

  @Column({ default: true })
  isActive: boolean;

  // Headers and configuration
  @Column({ type: 'jsonb', nullable: true })
  headers: Record<string, string>;

  @Column({
    type: 'enum',
    enum: ['linear', 'exponential'],
    default: 'exponential',
  })
  retryBackoff: 'linear' | 'exponential';

  @Column({ type: 'integer', default: 3 })
  maxRetries: number;

  @Column({ type: 'integer', default: 10000 })
  retryDelayMs: number;

  @Column({ type: 'integer', default: 10000 })
  timeoutMs: number;

  @Column({ type: 'simple-array', default: '408,429,500,502,503,504' })
  retryStatusCodes: string[];

  // Authentication
  @Column({
    type: 'enum',
    enum: ['none', 'basic', 'bearer', 'api_key', 'oauth2'],
    default: 'none',
  })
  authMethod: WebhookAuthMethod;

  @Column({ type: 'jsonb', nullable: true })
  authConfig: WebhookAuthConfig;

  // Metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'timestamp', nullable: true })
  lastTriggeredAt: Date;

  // Statistics
  @Column({ type: 'integer', default: 0 })
  totalDeliveries: number;

  @Column({ type: 'integer', default: 0 })
  successfulDeliveries: number;

  @Column({ type: 'integer', default: 0 })
  failedDeliveries: number;

  @Column({ type: 'float', default: 0 })
  averageResponseTime: number;

  @Column({ type: 'timestamp', nullable: true })
  lastSuccessAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastFailureAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Helper to get statistics
  getStatistics(): WebhookStatistics {
    return {
      totalDeliveries: this.totalDeliveries,
      successfulDeliveries: this.successfulDeliveries,
      failedDeliveries: this.failedDeliveries,
      averageResponseTime: this.averageResponseTime,
      successRate:
        this.totalDeliveries > 0
          ? (this.successfulDeliveries / this.totalDeliveries) * 100
          : 0,
      lastSuccessAt: this.lastSuccessAt?.toISOString(),
      lastFailureAt: this.lastFailureAt?.toISOString(),
    };
  }
}
