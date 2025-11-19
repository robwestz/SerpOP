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
import { GSCConnection } from './gsc-connection.entity';

export enum GSCSyncJobStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum GSCSyncJobType {
  MANUAL = 'manual',
  SCHEDULED = 'scheduled',
  BACKFILL = 'backfill',
  INITIAL = 'initial',
}

/**
 * Google Search Console Sync Job Entity
 * Tracks sync job execution and progress
 */
@Entity('gsc_sync_jobs')
@Index(['connectionId', 'status'])
@Index(['tenantId', 'status'])
@Index(['status', 'createdAt'])
export class GSCSyncJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  tenantId: string;

  @Column({ type: 'uuid' })
  @Index()
  connectionId: string;

  @ManyToOne(() => GSCConnection, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'connectionId' })
  connection: GSCConnection;

  @Column({
    type: 'enum',
    enum: GSCSyncJobType,
    default: GSCSyncJobType.MANUAL,
  })
  type: GSCSyncJobType;

  @Column({
    type: 'enum',
    enum: GSCSyncJobStatus,
    default: GSCSyncJobStatus.PENDING,
  })
  status: GSCSyncJobStatus;

  @Column({ type: 'date' })
  startDate: Date;

  @Column({ type: 'date' })
  endDate: Date;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date;

  @Column({ type: 'int', default: 0 })
  totalRows: number;

  @Column({ type: 'int', default: 0 })
  processedRows: number;

  @Column({ type: 'int', default: 0 })
  failedRows: number;

  @Column({ type: 'int', default: 0 })
  progress: number; // 0-100

  @Column({ type: 'text', nullable: true })
  error: string;

  @Column({ type: 'jsonb', nullable: true })
  config: {
    dimensions?: string[];
    searchType?: string;
    rowLimit?: number;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    batchCount?: number;
    currentBatch?: number;
    apiCalls?: number;
    dataSize?: number;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  result: {
    summary?: {
      totalClicks: number;
      totalImpressions: number;
      avgCtr: number;
      avgPosition: number;
    };
    anomalies?: any[];
    warnings?: string[];
    [key: string]: any;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /**
   * Calculate duration in seconds
   */
  getDuration(): number {
    if (!this.startedAt) {
      return 0;
    }
    const end = this.completedAt || new Date();
    return Math.floor((end.getTime() - this.startedAt.getTime()) / 1000);
  }

  /**
   * Calculate success rate
   */
  getSuccessRate(): number {
    if (this.totalRows === 0) {
      return 0;
    }
    return ((this.processedRows - this.failedRows) / this.totalRows) * 100;
  }

  /**
   * Check if job is in final state
   */
  isFinal(): boolean {
    return [
      GSCSyncJobStatus.COMPLETED,
      GSCSyncJobStatus.FAILED,
      GSCSyncJobStatus.CANCELLED,
    ].includes(this.status);
  }

  /**
   * Update progress
   */
  updateProgress(): void {
    if (this.totalRows > 0) {
      this.progress = Math.floor((this.processedRows / this.totalRows) * 100);
    }
  }
}
