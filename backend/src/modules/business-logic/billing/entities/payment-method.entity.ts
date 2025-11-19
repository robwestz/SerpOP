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
 * Payment Method Type Enum
 */
export enum PaymentMethodType {
  CARD = 'CARD',
  BANK_ACCOUNT = 'BANK_ACCOUNT',
  PAYPAL = 'PAYPAL',
  OTHER = 'OTHER',
}

/**
 * Card Brand Enum
 */
export enum CardBrand {
  VISA = 'VISA',
  MASTERCARD = 'MASTERCARD',
  AMEX = 'AMEX',
  DISCOVER = 'DISCOVER',
  DINERS = 'DINERS',
  JCB = 'JCB',
  UNIONPAY = 'UNIONPAY',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Payment Method Entity
 * Stores payment method information for users
 */
@Entity('payment_methods')
export class PaymentMethod {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: PaymentMethodType,
    default: PaymentMethodType.CARD,
  })
  type: PaymentMethodType;

  @Column({ name: 'is_default', default: false })
  isDefault: boolean;

  @Column({ name: 'stripe_payment_method_id', unique: true })
  stripePaymentMethodId: string;

  @Column({ name: 'stripe_customer_id', nullable: true })
  stripeCustomerId: string;

  // Card-specific fields stored as JSONB
  @Column({ type: 'jsonb', nullable: true })
  card: {
    brand: CardBrand;
    last4: string;
    expMonth: number;
    expYear: number;
    funding: 'credit' | 'debit' | 'prepaid' | 'unknown';
    country?: string;
    fingerprint?: string;
  };

  // Bank account-specific fields stored as JSONB
  @Column({ type: 'jsonb', nullable: true, name: 'bank_account' })
  bankAccount: {
    bankName?: string;
    last4: string;
    accountType: 'checking' | 'savings';
    country: string;
  };

  // Billing details stored as JSONB
  @Column({ type: 'jsonb', nullable: true, name: 'billing_details' })
  billingDetails: {
    name?: string;
    email?: string;
    phone?: string;
    address?: {
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
  };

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

  @Column({ default: true })
  active: boolean;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date;
}
