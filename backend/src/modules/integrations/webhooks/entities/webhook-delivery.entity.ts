import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Webhook } from './webhook.entity';

export enum DeliveryStatus {
  PENDING = 'pending',
  SENT = 'sent',
  SUCCESS = 'success',
  FAILED = 'failed',
  RETRYING = 'retrying',
}

/**
 * Webhook Delivery Entity
 * Tracks individual webhook delivery attempts
 * ~60 LOC
 */
@Entity('webhook_deliveries')
@Index(['webhookId', 'status'])
@Index(['webhookId', 'createdAt'])
@Index(['status', 'nextRetryAt'])
export class WebhookDelivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  webhookId: string;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'webhookId' })
  webhook: Webhook;

  @Column({ type: 'text' })
  event: string;

  @Column({ type: 'jsonb' })
  payload: Record<string, any>;

  @Column({
    type: 'enum',
    enum: DeliveryStatus,
    default: DeliveryStatus.PENDING,
  })
  status: DeliveryStatus;

  @Column({ type: 'integer', default: 0 })
  attemptNumber: number;

  @Column({ type: 'integer', nullable: true })
  statusCode: number;

  @Column({ type: 'text', nullable: true })
  responseBody: string;

  @Column({ type: 'text', nullable: true })
  error: string;

  @Column({ type: 'timestamp', nullable: true })
  sentAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deliveredAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  nextRetryAt: Date;

  @Column({ type: 'integer', nullable: true })
  responseTime: number;

  // Delivery request details
  @Column({ type: 'jsonb', nullable: true })
  requestHeaders: Record<string, string>;

  @Column({ type: 'text', nullable: true })
  requestBody: string;

  // Delivery response details
  @Column({ type: 'jsonb', nullable: true })
  responseHeaders: Record<string, string>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Helper method to get max attempts
  getMaxAttempts(): number {
    if (this.webhook?.maxRetries) {
      return this.webhook.maxRetries + 1; // +1 for the initial attempt
    }
    return 4; // default: 1 initial + 3 retries
  }
}
