/**
 * @fileoverview Sync Entities
 * 
 * Database entities for tracking synchronization jobs,
 * state, and logs.
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum SyncJobStatus {
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum SyncSource {
  GOOGLE_SEARCH_CONSOLE = 'GOOGLE_SEARCH_CONSOLE',
  GOOGLE_ANALYTICS = 'GOOGLE_ANALYTICS',
  AHREFS = 'AHREFS',
  SEMRUSH = 'SEMRUSH',
  MOZ = 'MOZ',
}

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

@Entity('sync_jobs')
@Index(['tenantId', 'createdAt'])
@Index(['tenantId', 'source', 'status'])
export class SyncJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  userId: string;

  @Column({
    type: 'enum',
    enum: SyncSource,
  })
  source: SyncSource;

  @Column({ default: 'INCREMENTAL' })
  syncType: 'FULL' | 'INCREMENTAL';

  @Column({ type: 'jsonb', default: {} })
  config: Record<string, any>;

  @Column({
    type: 'enum',
    enum: SyncJobStatus,
    default: SyncJobStatus.QUEUED,
  })
  status: SyncJobStatus;

  @Column({ type: 'int', default: 5 })
  priority: number;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  result?: {
    recordsProcessed: number;
    recordsCreated: number;
    recordsUpdated: number;
    recordsDeleted: number;
    errors: string[];
    duration: number;
  };

  @Column({ type: 'text', nullable: true })
  error?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('sync_states')
@Index(['tenantId', 'source'], { unique: true })
export class SyncState {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column({
    type: 'enum',
    enum: SyncSource,
  })
  source: SyncSource;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastSyncAt?: Date;

  @Column({ type: 'text', nullable: true })
  lastCursor?: string;

  @Column({ type: 'int', default: 0 })
  recordCount: number;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('sync_logs')
@Index(['jobId', 'createdAt'])
export class SyncLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  jobId: string;

  @Column({
    type: 'enum',
    enum: LogLevel,
    default: LogLevel.INFO,
  })
  level: LogLevel;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
