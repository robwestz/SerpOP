import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from './User.entity';
import { Project } from './Project.entity';
import { Integration } from './Integration.entity';

export enum TenantStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  CANCELLED = 'cancelled',
  TRIAL = 'trial',
}

export enum TenantPlan {
  FREE = 'free',
  STARTER = 'starter',
  PROFESSIONAL = 'professional',
  ENTERPRISE = 'enterprise',
  CUSTOM = 'custom',
}

@Entity('tenants')
@Index(['subdomain'], { unique: true })
@Index(['customDomain'], { unique: true, where: 'custom_domain IS NOT NULL' })
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 100, unique: true })
  subdomain: string;

  @Column({ length: 255, nullable: true })
  customDomain: string;

  @Column({
    type: 'enum',
    enum: TenantStatus,
    default: TenantStatus.TRIAL,
  })
  status: TenantStatus;

  @Column({
    type: 'enum',
    enum: TenantPlan,
    default: TenantPlan.FREE,
  })
  plan: TenantPlan;

  @Column({ type: 'text', nullable: true })
  logo: string;

  @Column({ type: 'jsonb', nullable: true })
  branding: {
    primaryColor?: string;
    secondaryColor?: string;
    fontFamily?: string;
    customCss?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  limits: {
    maxUsers?: number;
    maxProjects?: number;
    maxKeywords?: number;
    maxCrawlPages?: number;
    maxApiCalls?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  features: {
    whiteLabel?: boolean;
    apiAccess?: boolean;
    customReports?: boolean;
    prioritySupport?: boolean;
    advancedAnalytics?: boolean;
  };

  @Column({ type: 'jsonb', nullable: true })
  settings: {
    timezone?: string;
    dateFormat?: string;
    language?: string;
    currency?: string;
  };

  @Column({ type: 'varchar', length: 255, nullable: true })
  billingEmail: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripeCustomerId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripeSubscriptionId: string;

  @Column({ type: 'timestamp', nullable: true })
  trialEndsAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  subscriptionEndsAt: Date;

  @Column({ type: 'int', default: 0 })
  usageThisMonth: number;

  @Column({ type: 'timestamp', nullable: true })
  lastUsageResetAt: Date;

  // Relations
  @OneToMany(() => User, user => user.tenant)
  users: User[];

  @OneToMany(() => Project, project => project.tenant)
  projects: Project[];

  @OneToMany(() => Integration, integration => integration.tenant)
  integrations: Integration[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
