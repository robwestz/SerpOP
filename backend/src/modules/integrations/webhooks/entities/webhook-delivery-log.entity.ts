import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { WebhookDelivery } from './webhook-delivery.entity';
import { Webhook } from './webhook.entity';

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

/**
 * Webhook Delivery Log Entity
 * Detailed logs for each webhook delivery attempt
 * ~40 LOC
 */
@Entity('webhook_delivery_logs')
@Index(['webhookId', 'createdAt'])
@Index(['deliveryId', 'createdAt'])
export class WebhookDeliveryLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  webhookId: string;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'webhookId' })
  webhook: Webhook;

  @Column({ type: 'uuid' })
  @Index()
  deliveryId: string;

  @ManyToOne(() => WebhookDelivery, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deliveryId' })
  delivery: WebhookDelivery;

  @Column({ type: 'text' })
  status: string;

  @Column({ type: 'jsonb' })
  request: DeliveryRequest;

  @Column({ type: 'jsonb', nullable: true })
  response: DeliveryResponse;

  @Column({ type: 'text', nullable: true })
  error: string;

  @CreateDateColumn()
  timestamp: Date;
}
