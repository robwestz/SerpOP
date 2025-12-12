/**
 * @fileoverview Content Gap Entities
 */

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

export enum GapStatus {
  IDENTIFIED = 'IDENTIFIED',
  PATCH_GENERATED = 'PATCH_GENERATED',
  ADDRESSED = 'ADDRESSED',
  IGNORED = 'IGNORED',
}

export enum GapSeverity {
  CRITICAL = 'CRITICAL',
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum AnalysisType {
  FULL = 'FULL',
  QUICK = 'QUICK',
  COMPETITOR_ONLY = 'COMPETITOR_ONLY',
}

@Entity('gap_analyses')
@Index(['tenantId', 'createdAt'])
@Index(['tenantId', 'status'])
export class GapAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  userId: string;

  @Column('uuid', { nullable: true })
  projectId?: string;

  @Column({ type: 'text' })
  targetUrl: string;

  @Column()
  keyword: string;

  @Column({
    type: 'enum',
    enum: AnalysisType,
    default: AnalysisType.FULL,
  })
  type: AnalysisType;

  @Column({ default: 'pending' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  result?: {
    targetEntityCount: number;
    totalGapsFound: number;
    coverageScore: number;
    criticalGaps: number;
  };

  @Column({ type: 'text', nullable: true })
  error?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('content_gaps')
@Index(['tenantId', 'analysisId'])
@Index(['tenantId', 'status'])
@Index(['severity'])
export class ContentGap {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  @Index()
  analysisId: string;

  @ManyToOne(() => GapAnalysis)
  @JoinColumn({ name: 'analysisId' })
  analysis: GapAnalysis;

  @Column()
  entityText: string;

  @Column()
  entityType: string;

  @Column({
    type: 'enum',
    enum: GapSeverity,
    default: GapSeverity.MEDIUM,
  })
  severity: GapSeverity;

  @Column({ type: 'int', default: 0 })
  presentInCompetitors: number;

  @Column({ type: 'text', nullable: true })
  suggestedContext?: string;

  @Column({
    type: 'enum',
    enum: GapStatus,
    default: GapStatus.IDENTIFIED,
  })
  status: GapStatus;

  @Column({ type: 'text', nullable: true })
  patchContent?: string;

  @Column({ type: 'timestamp', nullable: true })
  addressedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
