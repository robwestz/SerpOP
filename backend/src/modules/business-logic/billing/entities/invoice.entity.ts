import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../../../database/entities/user.entity';
import { Tenant } from '../../../../database/entities/tenant.entity';
import { PaymentMethod } from './payment-method.entity';
import { Transaction } from './transaction.entity';

/**
 * Invoice Status Enum
 */
export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  OPEN = 'OPEN',
  PAID = 'PAID',
  VOID = 'VOID',
  UNCOLLECTIBLE = 'UNCOLLECTIBLE',
}

/**
 * Invoice Line Item Interface
 */
export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
  currency: string;
  period?: {
    start: Date;
    end: Date;
  };
  prorated?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Invoice Entity
 * Stores invoice information for billing
 */
@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'invoice_number', unique: true })
  invoiceNumber: string;

  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.DRAFT,
  })
  status: InvoiceStatus;

  @Column({ name: 'stripe_invoice_id', unique: true, nullable: true })
  stripeInvoiceId: string;

  // Amounts
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  tax: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  total: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, name: 'amount_due' })
  amountDue: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, name: 'amount_paid' })
  amountPaid: number;

  @Column({ length: 3, default: 'USD' })
  currency: string;

  // Line items stored as JSONB
  @Column({ type: 'jsonb', default: [], name: 'line_items' })
  lineItems: InvoiceLineItem[];

  // Dates
  @Column({ name: 'due_date', type: 'timestamp', nullable: true })
  dueDate: Date;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date;

  @Column({ name: 'period_start', type: 'timestamp' })
  periodStart: Date;

  @Column({ name: 'period_end', type: 'timestamp' })
  periodEnd: Date;

  // Payment details
  @Column({ name: 'payment_method_id', nullable: true })
  paymentMethodId: string;

  @ManyToOne(() => PaymentMethod, { nullable: true })
  @JoinColumn({ name: 'payment_method_id' })
  paymentMethod: PaymentMethod;

  @Column({ name: 'payment_intent_id', nullable: true })
  paymentIntentId: string;

  // URLs
  @Column({ name: 'invoice_pdf', type: 'text', nullable: true })
  invoicePdf: string;

  @Column({ name: 'hosted_invoice_url', type: 'text', nullable: true })
  hostedInvoiceUrl: string;

  // Customer details
  @Column({ nullable: true })
  description: string;

  @Column({ name: 'customer_email', nullable: true })
  customerEmail: string;

  @Column({ name: 'customer_name', nullable: true })
  customerName: string;

  // User relationship
  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  // Tenant relationship
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  // Subscription relationship
  @Column({ name: 'subscription_id', nullable: true })
  subscriptionId: string;

  // Related transactions
  @OneToMany(() => Transaction, (transaction) => transaction.invoice)
  transactions: Transaction[];

  // Reminder tracking
  @Column({ name: 'reminder_sent_count', default: 0 })
  reminderSentCount: number;

  @Column({ name: 'last_reminder_sent_at', type: 'timestamp', nullable: true })
  lastReminderSentAt: Date;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date;
}
