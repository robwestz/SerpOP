import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../../../database/entities/user.entity';
import { Tenant } from '../../../../database/entities/tenant.entity';

/**
 * Billing Settings Entity
 * Stores billing configuration and preferences
 */
@Entity('billing_settings')
export class BillingSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'auto_pay_enabled', default: false })
  autoPayEnabled: boolean;

  @Column({ name: 'invoice_email_enabled', default: true })
  invoiceEmailEnabled: boolean;

  @Column({ name: 'payment_reminder_enabled', default: true })
  paymentReminderEnabled: boolean;

  @Column({ name: 'billing_email', nullable: true })
  billingEmail: string;

  @Column({ name: 'tax_id_number', nullable: true })
  taxIdNumber: string;

  @Column({ name: 'company_name', nullable: true })
  companyName: string;

  @Column({ type: 'jsonb', nullable: true, name: 'billing_address' })
  billingAddress: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };

  @Column({ name: 'default_currency', length: 3, default: 'USD' })
  defaultCurrency: string;

  @Column({ name: 'payment_terms_days', default: 30 })
  paymentTermsDays: number;

  // User relationship
  @Column({ name: 'user_id', nullable: true })
  userId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  // Tenant relationship
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
