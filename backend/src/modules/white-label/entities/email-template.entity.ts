import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum EmailTemplateType {
  WELCOME = 'WELCOME',
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  INVOICE = 'INVOICE',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  SUBSCRIPTION_CREATED = 'SUBSCRIPTION_CREATED',
  SUBSCRIPTION_RENEWED = 'SUBSCRIPTION_RENEWED',
  SUBSCRIPTION_CANCELED = 'SUBSCRIPTION_CANCELED',
  REPORT_READY = 'REPORT_READY',
  ALERT = 'ALERT',
  CUSTOM = 'CUSTOM',
}

export interface EmailVariable {
  key: string;
  label: string;
  description: string;
  example: string;
  required: boolean;
}

export interface EmailBlock {
  id: string;
  type: 'header' | 'text' | 'button' | 'image' | 'divider' | 'footer' | 'social';
  content: string;
  styles?: Record<string, any>;
  order: number;
}

@Entity('email_templates')
@Index(['tenantId'])
@Index(['tenantId', 'type'], { unique: true })
export class EmailTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  tenantId: string;

  @Column({ type: 'enum', enum: EmailTemplateType })
  type: EmailTemplateType;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description?: string;

  @Column({ type: 'varchar', length: 500 })
  subject: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  preheader?: string;

  @Column({ type: 'varchar', length: 255 })
  fromName: string;

  @Column({ type: 'varchar', length: 255 })
  fromEmail: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  replyTo?: string;

  @Column({ type: 'jsonb' })
  blocks: EmailBlock[];

  @Column({ type: 'text', nullable: true })
  html?: string;

  @Column({ type: 'jsonb', nullable: true })
  variables?: EmailVariable[];

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
