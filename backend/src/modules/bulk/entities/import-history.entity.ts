import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum ImportStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  ROLLED_BACK = 'rolled_back',
}

export enum ImportType {
  KEYWORDS = 'keywords',
  BACKLINKS = 'backlinks',
  COMPETITORS = 'competitors',
  CONTENT = 'content',
  RANKINGS = 'rankings',
}

@Entity('import_history')
export class ImportHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: ImportType,
  })
  type: ImportType;

  @Column({
    type: 'enum',
    enum: ImportStatus,
    default: ImportStatus.PENDING,
  })
  status: ImportStatus;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'file_size' })
  fileSize: number;

  @Column({ name: 'original_format' })
  originalFormat: string; // csv, xlsx, json

  @Column({ type: 'int', name: 'total_rows' })
  totalRows: number;

  @Column({ type: 'int', name: 'processed_rows', default: 0 })
  processedRows: number;

  @Column({ type: 'int', name: 'successful_rows', default: 0 })
  successfulRows: number;

  @Column({ type: 'int', name: 'failed_rows', default: 0 })
  failedRows: number;

  @Column({ type: 'jsonb', nullable: true })
  columnMapping: Record<string, string>;

  @Column({ type: 'jsonb', nullable: true })
  validationRules: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  errors: Array<{
    row: number;
    field: string;
    value: any;
    error: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'float', default: 0 })
  progress: number; // 0-100

  @Column({ type: 'timestamp', nullable: true, name: 'started_at' })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'completed_at' })
  completedAt: Date;

  @Column({ type: 'int', nullable: true, name: 'processing_time_ms' })
  processingTimeMs: number;

  @Column({ nullable: true, name: 'rollback_id' })
  rollbackId: string; // Reference to original import if this is a rollback

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
