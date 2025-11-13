import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Tenant } from '../../../../database/entities/tenant.entity';
import { User } from '../../../../database/entities/user.entity';
import { GA4Funnel } from './ga4-funnel.entity';

export enum GA4SyncFrequency {
  REALTIME = 'realtime',
  HOURLY = 'hourly',
  DAILY = 'daily',
  WEEKLY = 'weekly',
}

export enum GA4ConnectionStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ERROR = 'error',
  EXPIRED = 'expired',
  PENDING = 'pending',
}

/**
 * GA4 Connection Entity
 * Represents a connection to a Google Analytics 4 property
 * Stores configuration, sync settings, and connection health status
 */
@Entity('ga4_connections')
@Index(['tenantId', 'status'])
@Index(['userId', 'tenantId'])
@Index(['propertyId'])
export class GA4Connection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @Column({ type: 'uuid' })
  @Index()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => GA4Funnel, funnel => funnel.connection)
  funnels: GA4Funnel[];

  // Connection Details
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', unique: true })
  propertyId: string;

  @Column({ type: 'text', nullable: true })
  accountId: string;

  @Column({ type: 'text', nullable: true })
  accountName: string;

  @Column({ type: 'text', nullable: true })
  propertyName: string;

  @Column({ type: 'text', nullable: true })
  websiteUrl: string;

  @Column({ type: 'text', nullable: true })
  timeZone: string;

  @Column({ type: 'text', nullable: true })
  currency: string;

  // OAuth & Authentication
  @Column({ type: 'uuid', nullable: true })
  oauthConnectionId: string;

  @Column({ type: 'text' })
  accessToken: string;

  @Column({ type: 'text', nullable: true })
  refreshToken: string;

  @Column({ type: 'timestamp', nullable: true })
  tokenExpiresAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  scopes: string[];

  // Sync Configuration
  @Column({
    type: 'enum',
    enum: GA4SyncFrequency,
    default: GA4SyncFrequency.DAILY,
  })
  syncFrequency: GA4SyncFrequency;

  @Column({ type: 'timestamp', nullable: true })
  lastSyncAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  nextSyncAt: Date;

  @Column({ type: 'integer', default: 90 })
  dataRetentionDays: number;

  @Column({ type: 'boolean', default: true })
  autoSync: boolean;

  @Column({ type: 'boolean', default: false })
  syncRealtime: boolean;

  @Column({ type: 'boolean', default: true })
  syncPageViews: boolean;

  @Column({ type: 'boolean', default: true })
  syncEvents: boolean;

  @Column({ type: 'boolean', default: true })
  syncConversions: boolean;

  @Column({ type: 'boolean', default: false })
  syncEcommerce: boolean;

  // Connection Status
  @Column({
    type: 'enum',
    enum: GA4ConnectionStatus,
    default: GA4ConnectionStatus.PENDING,
  })
  status: GA4ConnectionStatus;

  @Column({ type: 'boolean', default: true })
  healthy: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastHealthCheckAt: Date;

  @Column({ type: 'text', nullable: true })
  lastError: string;

  @Column({ type: 'timestamp', nullable: true })
  lastErrorAt: Date;

  @Column({ type: 'integer', default: 0 })
  errorCount: number;

  // Statistics
  @Column({ type: 'integer', default: 0 })
  totalSyncs: number;

  @Column({ type: 'integer', default: 0 })
  successfulSyncs: number;

  @Column({ type: 'integer', default: 0 })
  failedSyncs: number;

  @Column({ type: 'bigint', default: 0 })
  totalRecordsSynced: number;

  @Column({ type: 'timestamp', nullable: true })
  lastSuccessfulSyncAt: Date;

  // Data Streams
  @Column({ type: 'jsonb', nullable: true })
  dataStreams: Array<{
    id: string;
    name: string;
    type: 'WEB' | 'IOS' | 'ANDROID';
    measurementId: string;
    active: boolean;
  }>;

  // Conversion Events
  @Column({ type: 'jsonb', nullable: true })
  conversionEvents: Array<{
    eventName: string;
    countingMethod: 'once_per_event' | 'once_per_session';
    createdAt: Date;
  }>;

  // Custom Dimensions & Metrics
  @Column({ type: 'jsonb', nullable: true })
  customDimensions: Array<{
    parameterId: string;
    displayName: string;
    scope: 'EVENT' | 'USER';
  }>;

  @Column({ type: 'jsonb', nullable: true })
  customMetrics: Array<{
    parameterId: string;
    displayName: string;
    measurementUnit: string;
  }>;

  // Filters & Segments
  @Column({ type: 'jsonb', nullable: true })
  defaultFilters: Array<{
    fieldName: string;
    operator: string;
    value: any;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  audiences: Array<{
    id: string;
    name: string;
    description: string;
    filters: any[];
  }>;

  // Metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  settings: {
    enableDebugMode?: boolean;
    sampleRate?: number;
    excludeInternalTraffic?: boolean;
    excludeBotTraffic?: boolean;
    enableEnhancedMeasurement?: boolean;
    crossDomainTracking?: string[];
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /**
   * Check if the access token is expired
   */
  isTokenExpired(): boolean {
    if (!this.tokenExpiresAt) {
      return false;
    }
    return new Date() >= this.tokenExpiresAt;
  }

  /**
   * Check if the token needs refresh (within 5 minutes of expiry)
   */
  needsTokenRefresh(): boolean {
    if (!this.tokenExpiresAt) {
      return false;
    }
    const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
    return fiveMinutesFromNow >= this.tokenExpiresAt;
  }

  /**
   * Calculate next sync time based on frequency
   */
  calculateNextSync(): Date {
    const now = new Date();
    switch (this.syncFrequency) {
      case GA4SyncFrequency.REALTIME:
        return new Date(now.getTime() + 60 * 1000); // 1 minute
      case GA4SyncFrequency.HOURLY:
        return new Date(now.getTime() + 60 * 60 * 1000); // 1 hour
      case GA4SyncFrequency.DAILY:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000); // 1 day
      case GA4SyncFrequency.WEEKLY:
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  /**
   * Check if connection is due for sync
   */
  isDueForSync(): boolean {
    if (!this.autoSync) {
      return false;
    }
    if (!this.nextSyncAt) {
      return true;
    }
    return new Date() >= this.nextSyncAt;
  }

  /**
   * Record successful sync
   */
  recordSuccessfulSync(recordCount: number): void {
    this.totalSyncs++;
    this.successfulSyncs++;
    this.totalRecordsSynced += recordCount;
    this.lastSyncAt = new Date();
    this.lastSuccessfulSyncAt = new Date();
    this.nextSyncAt = this.calculateNextSync();
    this.status = GA4ConnectionStatus.ACTIVE;
    this.healthy = true;
    this.errorCount = 0;
    this.lastError = null;
  }

  /**
   * Record failed sync
   */
  recordFailedSync(error: string): void {
    this.totalSyncs++;
    this.failedSyncs++;
    this.lastSyncAt = new Date();
    this.lastError = error;
    this.lastErrorAt = new Date();
    this.errorCount++;

    // Mark as unhealthy after 3 consecutive errors
    if (this.errorCount >= 3) {
      this.healthy = false;
      this.status = GA4ConnectionStatus.ERROR;
    }
  }

  /**
   * Update health check status
   */
  updateHealthCheck(healthy: boolean, error?: string): void {
    this.lastHealthCheckAt = new Date();
    this.healthy = healthy;

    if (!healthy) {
      this.status = GA4ConnectionStatus.ERROR;
      this.lastError = error || 'Health check failed';
      this.lastErrorAt = new Date();
      this.errorCount++;
    } else {
      this.status = GA4ConnectionStatus.ACTIVE;
      this.errorCount = 0;
      this.lastError = null;
    }
  }
}
