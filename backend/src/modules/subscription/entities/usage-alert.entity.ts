import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Tenant } from '../../../database/entities/tenant.entity';
import { UsageFeatureType } from './usage-tracking.entity';

/**
 * Usage alert types
 */
export enum UsageAlertType {
  THRESHOLD_80 = 'threshold_80',
  THRESHOLD_90 = 'threshold_90',
  THRESHOLD_100 = 'threshold_100',
  OVERAGE = 'overage',
  PREDICTED_OVERAGE = 'predicted_overage',
  RAPID_USAGE = 'rapid_usage',
  QUOTA_RESET = 'quota_reset',
}

/**
 * Alert severity levels
 */
export enum AlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

/**
 * Alert status
 */
export enum AlertStatus {
  PENDING = 'pending',
  SENT = 'sent',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
}

/**
 * Usage Alert Entity
 * Tracks alerts for approaching or exceeding usage limits
 */
@Entity('usage_alerts')
@Index(['tenantId', 'status', 'createdAt'])
@Index(['alertType', 'status'])
export class UsageAlert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId: string;

  @Column({ name: 'usage_tracking_id', type: 'uuid', nullable: true })
  usageTrackingId: string;

  @Column({
    name: 'feature_type',
    type: 'enum',
    enum: UsageFeatureType,
  })
  featureType: UsageFeatureType;

  @Column({
    name: 'alert_type',
    type: 'enum',
    enum: UsageAlertType,
  })
  alertType: UsageAlertType;

  @Column({
    type: 'enum',
    enum: AlertSeverity,
    default: AlertSeverity.WARNING,
  })
  severity: AlertSeverity;

  @Column({
    type: 'enum',
    enum: AlertStatus,
    default: AlertStatus.PENDING,
  })
  status: AlertStatus;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'current_usage', type: 'bigint' })
  currentUsage: number;

  @Column({ name: 'usage_limit', type: 'bigint' })
  usageLimit: number;

  @Column({ name: 'usage_percentage', type: 'decimal', precision: 5, scale: 2 })
  usagePercentage: number;

  @Column({ name: 'predicted_usage', type: 'bigint', nullable: true })
  predictedUsage: number;

  @Column({ name: 'days_until_reset', type: 'int', nullable: true })
  daysUntilReset: number;

  @Column({ name: 'recommended_action', type: 'text', nullable: true })
  recommendedAction: string;

  @Column({ name: 'notification_sent', default: false })
  notificationSent: boolean;

  @Column({ name: 'notification_sent_at', type: 'timestamp', nullable: true })
  notificationSentAt: Date;

  @Column({ name: 'acknowledged_by', type: 'uuid', nullable: true })
  acknowledgedBy: string;

  @Column({ name: 'acknowledged_at', type: 'timestamp', nullable: true })
  acknowledgedAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relationships
  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;
}
