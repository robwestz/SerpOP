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
import { Tenant } from '../../../../database/entities/tenant.entity';
import { User } from '../../../../database/entities/user.entity';

export enum GSCConnectionStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ERROR = 'error',
  PENDING = 'pending',
}

/**
 * Google Search Console Connection Entity
 * Stores GSC connection configuration and status
 */
@Entity('gsc_connections')
@Index(['tenantId', 'status'])
@Index(['userId', 'tenantId'])
@Index(['siteUrl'])
export class GSCConnection {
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

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string;

  @Column({ type: 'text' })
  siteUrl: string;

  @Column({ type: 'uuid', nullable: true })
  oauthConnectionId: string;

  @Column({
    type: 'enum',
    enum: GSCConnectionStatus,
    default: GSCConnectionStatus.PENDING,
  })
  status: GSCConnectionStatus;

  @Column({ type: 'boolean', default: false })
  autoSync: boolean;

  @Column({ type: 'varchar', length: 50, default: 'daily' })
  syncFrequency: string; // 'hourly', 'daily', 'weekly', 'manual'

  @Column({ type: 'timestamptz', nullable: true })
  lastSyncAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastSuccessfulSyncAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastTestedAt: Date;

  @Column({ type: 'text', nullable: true })
  lastError: string;

  @Column({ type: 'int', default: 0 })
  totalSyncs: number;

  @Column({ type: 'int', default: 0 })
  failedSyncs: number;

  @Column({ type: 'jsonb', nullable: true })
  config: {
    dimensions?: string[];
    searchType?: string;
    rowLimit?: number;
    dataRetentionDays?: number;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    siteProperties?: any;
    verifiedUrls?: string[];
    permissionLevel?: string;
    [key: string]: any;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /**
   * Check if connection is healthy
   */
  isHealthy(): boolean {
    return this.status === GSCConnectionStatus.ACTIVE && !this.lastError;
  }

  /**
   * Check if sync is due based on frequency
   */
  isSyncDue(): boolean {
    if (!this.autoSync || !this.lastSyncAt) {
      return true;
    }

    const now = new Date();
    const lastSync = new Date(this.lastSyncAt);
    const hoursSinceLastSync = (now.getTime() - lastSync.getTime()) / (1000 * 60 * 60);

    switch (this.syncFrequency) {
      case 'hourly':
        return hoursSinceLastSync >= 1;
      case 'daily':
        return hoursSinceLastSync >= 24;
      case 'weekly':
        return hoursSinceLastSync >= 168;
      default:
        return false;
    }
  }

  /**
   * Get failure rate
   */
  getFailureRate(): number {
    if (this.totalSyncs === 0) {
      return 0;
    }
    return (this.failedSyncs / this.totalSyncs) * 100;
  }
}
