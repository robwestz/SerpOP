/**
 * @fileoverview Transform Entities
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum TransformJobStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum TransformType {
  CSV_IMPORT = 'CSV_IMPORT',
  AHREFS_NORMALIZE = 'AHREFS_NORMALIZE',
  SEMRUSH_NORMALIZE = 'SEMRUSH_NORMALIZE',
  FORMAT_CONVERSION = 'FORMAT_CONVERSION',
  DATA_ENRICHMENT = 'DATA_ENRICHMENT',
}

@Entity('transform_jobs')
@Index(['tenantId', 'createdAt'])
export class TransformJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  userId: string;

  @Column({
    type: 'enum',
    enum: TransformType,
  })
  transformType: TransformType;

  @Column({ nullable: true })
  sourceFormat?: string;

  @Column({ nullable: true })
  targetFormat?: string;

  @Column({ type: 'jsonb', default: {} })
  config: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  columnMapping?: Record<string, string>;

  @Column({
    type: 'enum',
    enum: TransformJobStatus,
    default: TransformJobStatus.QUEUED,
  })
  status: TransformJobStatus;

  @Column({ nullable: true })
  fileName?: string;

  @Column({ type: 'int', default: 0 })
  fileSize: number;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  result?: {
    totalRows: number;
    processedRows: number;
    validRows: number;
    invalidRows: number;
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

@Entity('schema_mappings')
@Index(['tenantId', 'name'], { unique: true })
export class SchemaMapping {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column()
  name: string;

  @Column({ type: 'jsonb' })
  mapping: Record<string, string>;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
