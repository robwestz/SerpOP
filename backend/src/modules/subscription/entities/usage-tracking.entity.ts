import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Tenant } from '../../../database/entities/tenant.entity';

/**
 * Usage tracking feature types
 */
export enum UsageFeatureType {
  USERS = 'users',
  PROJECTS = 'projects',
  KEYWORDS = 'keywords',
  PAGES = 'pages',
  BACKLINKS = 'backlinks',
  COMPETITORS = 'competitors',
  API_CALLS = 'api_calls',
  CUSTOM_REPORTS = 'custom_reports',
  EXPORTS = 'exports',
  KEYWORD_TRACKING = 'keyword_tracking',
  RANK_TRACKING = 'rank_tracking',
  BACKLINK_MONITORING = 'backlink_monitoring',
  SITE_AUDITS = 'site_audits',
}

/**
 * Usage tracking period types
 */
export enum UsagePeriodType {
  HOURLY = 'hourly',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  BILLING_CYCLE = 'billing_cycle',
}

/**
 * Usage Tracking Entity
 * Tracks detailed usage metrics per feature for billing and analytics
 */
@Entity('usage_tracking')
@Index(['tenantId', 'featureType', 'periodType', 'periodStart'])
@Index(['tenantId', 'periodStart', 'periodEnd'])
export class UsageTracking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId: string;

  @Column({ name: 'subscription_id', type: 'uuid', nullable: true })
  subscriptionId: string;

  @Column({
    name: 'feature_type',
    type: 'enum',
    enum: UsageFeatureType,
  })
  featureType: UsageFeatureType;

  @Column({
    name: 'period_type',
    type: 'enum',
    enum: UsagePeriodType,
    default: UsagePeriodType.MONTHLY,
  })
  periodType: UsagePeriodType;

  @Column({ name: 'period_start', type: 'timestamp' })
  periodStart: Date;

  @Column({ name: 'period_end', type: 'timestamp' })
  periodEnd: Date;

  @Column({ name: 'usage_count', type: 'bigint', default: 0 })
  usageCount: number;

  @Column({ name: 'usage_limit', type: 'bigint', default: 0 })
  usageLimit: number;

  @Column({ name: 'overage_count', type: 'bigint', default: 0 })
  overageCount: number;

  @Column({ name: 'overage_fee', type: 'decimal', precision: 10, scale: 2, default: 0 })
  overageFee: number;

  @Column({ name: 'peak_usage', type: 'bigint', default: 0 })
  peakUsage: number;

  @Column({ name: 'peak_usage_timestamp', type: 'timestamp', nullable: true })
  peakUsageTimestamp: Date;

  @Column({ name: 'average_daily_usage', type: 'decimal', precision: 10, scale: 2, default: 0 })
  averageDailyUsage: number;

  @Column({ name: 'predicted_end_of_period_usage', type: 'bigint', default: 0 })
  predictedEndOfPeriodUsage: number;

  @Column({ name: 'usage_percentage', type: 'decimal', precision: 5, scale: 2, default: 0 })
  usagePercentage: number;

  @Column({ name: 'is_unlimited', default: false })
  isUnlimited: boolean;

  @Column({ name: 'is_overage_allowed', default: false })
  isOverageAllowed: boolean;

  @Column({ name: 'alert_threshold_80_triggered', default: false })
  alertThreshold80Triggered: boolean;

  @Column({ name: 'alert_threshold_90_triggered', default: false })
  alertThreshold90Triggered: boolean;

  @Column({ name: 'alert_threshold_100_triggered', default: false })
  alertThreshold100Triggered: boolean;

  @Column({ name: 'last_usage_increment', type: 'timestamp', nullable: true })
  lastUsageIncrement: Date;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  // Computed fields
  get isNearingLimit(): boolean {
    return this.usagePercentage >= 80;
  }

  get isOverLimit(): boolean {
    return !this.isUnlimited && this.usageCount >= this.usageLimit;
  }

  get remainingUsage(): number {
    if (this.isUnlimited) return -1;
    return Math.max(0, this.usageLimit - this.usageCount);
  }
}
