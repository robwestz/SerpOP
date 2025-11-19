import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { Tenant } from './Tenant.entity';

export enum IntegrationType {
  GOOGLE_SEARCH_CONSOLE = 'google_search_console',
  GOOGLE_ANALYTICS = 'google_analytics',
  AHREFS = 'ahrefs',
  SEMRUSH = 'semrush',
  MOZ = 'moz',
  MAJESTIC = 'majestic',
  BRIGHTDATA = 'brightdata',
  DATAFORSEO = 'dataforseo',
  SCREAMING_FROG = 'screaming_frog',
  SLACK = 'slack',
  WEBHOOK = 'webhook',
}

export enum IntegrationStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ERROR = 'error',
  PENDING = 'pending',
}

@Entity('integrations')
@Index(['tenantId'])
@Index(['type'])
export class Integration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({
    type: 'enum',
    enum: IntegrationType,
  })
  type: IntegrationType;

  @Column({
    type: 'enum',
    enum: IntegrationStatus,
    default: IntegrationStatus.PENDING,
  })
  status: IntegrationStatus;

  @Column({ type: 'jsonb' })
  credentials: {
    apiKey?: string;
    accessToken?: string;
    refreshToken?: string;
    clientId?: string;
    clientSecret?: string;
    propertyId?: string;
    siteUrl?: string;
    webhookUrl?: string;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  settings: {
    syncFrequency?: 'hourly' | 'daily' | 'weekly';
    autoSync?: boolean;
    dataTypes?: string[];
    filters?: Record<string, any>;
  };

  @Column({ type: 'timestamp', nullable: true })
  lastSyncAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  nextSyncAt: Date;

  @Column({ type: 'int', default: 0 })
  totalSyncs: number;

  @Column({ type: 'int', default: 0 })
  successfulSyncs: number;

  @Column({ type: 'int', default: 0 })
  failedSyncs: number;

  @Column({ type: 'text', nullable: true })
  lastError: string;

  @Column({ type: 'timestamp', nullable: true })
  lastErrorAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  verifiedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    accountName?: string;
    accountId?: string;
    quotaUsed?: number;
    quotaLimit?: number;
    rateLimitRemaining?: number;
  };

  // Relations
  @Column({ type: 'uuid' })
  tenantId: string;

  @ManyToOne(() => Tenant, tenant => tenant.integrations, { onDelete: 'CASCADE' })
  tenant: Tenant;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
