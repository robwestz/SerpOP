/**
 * @fileoverview Content Analysis Entities
 * 
 * Database entities for storing content analysis results,
 * scores, and historical data.
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';

export enum AnalysisStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum SourceType {
  TEXT = 'TEXT',
  URL = 'URL',
  FILE = 'FILE',
}

@Entity('content_analyses')
@Index(['tenantId', 'createdAt'])
@Index(['tenantId', 'projectId'])
@Index(['tenantId', 'status'])
export class ContentAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  userId: string;

  @Column('uuid', { nullable: true })
  projectId?: string;

  @Column({
    type: 'enum',
    enum: SourceType,
    default: SourceType.TEXT,
  })
  sourceType: SourceType;

  @Column({ type: 'text', nullable: true })
  sourceUrl?: string;

  @Column({ type: 'text', nullable: true })
  sourceContent?: string;

  @Column({ type: 'jsonb', default: [] })
  targetKeywords: string[];

  @Column({
    type: 'enum',
    enum: AnalysisStatus,
    default: AnalysisStatus.QUEUED,
  })
  status: AnalysisStatus;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @OneToOne(() => ContentScore, (score) => score.analysis, { cascade: true })
  scores?: ContentScore;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('content_scores')
export class ContentScore {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  analysisId: string;

  @OneToOne(() => ContentAnalysis, (analysis) => analysis.scores)
  @JoinColumn({ name: 'analysisId' })
  analysis: ContentAnalysis;

  @Column({ type: 'float' })
  overallScore: number;

  @Column({ type: 'float' })
  readabilityScore: number;

  @Column({ type: 'float' })
  seoScore: number;

  @Column({ type: 'float' })
  semanticScore: number;

  @Column({ type: 'float' })
  technicalScore: number;

  @Column({ type: 'jsonb' })
  breakdown: {
    readability: {
      fleschKincaid: number;
      gunningFog: number;
      smog: number;
      averageSentenceLength: number;
    };
    seo: {
      keywordDensity: number;
      keywordInTitle: boolean;
      keywordInFirstParagraph: boolean;
      keywordInHeadings: boolean;
      internalLinks: number;
      externalLinks: number;
    };
    semantic: {
      topicCoherence: number;
      entityCoverage: number;
      sentimentScore: number;
    };
    technical: {
      wordCount: number;
      paragraphCount: number;
      headingStructure: {
        h1Count: number;
        h2Count: number;
        h3Count: number;
      };
      imageAltTags: number;
    };
  };

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('content_analysis_comparisons')
export class ContentAnalysisComparison {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  parentAnalysisId: string;

  @Column({ type: 'text' })
  competitorUrl: string;

  @Column({ type: 'float' })
  overallScore: number;

  @Column({ type: 'jsonb' })
  gaps: string[];

  @Column({ type: 'jsonb' })
  strengths: string[];

  @Column({ type: 'jsonb' })
  recommendations: string[];

  @CreateDateColumn()
  createdAt: Date;
}
