/**
 * @fileoverview Competitor Analysis Entities
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

// ═══════════════════════════════════════════════════════════════════════════
// ENUMS
// ═══════════════════════════════════════════════════════════════════════════

export enum AnalysisType {
  OVERVIEW = 'OVERVIEW',
  CONTENT_GAP = 'CONTENT_GAP',
  BACKLINK_GAP = 'BACKLINK_GAP',
  SERP_COMPARISON = 'SERP_COMPARISON',
  CONTENT_STRATEGY = 'CONTENT_STRATEGY',
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPETITOR
// ═══════════════════════════════════════════════════════════════════════════

@Entity('competitors')
@Index(['tenantId', 'projectId'])
@Index(['domain'])
export class Competitor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column()
  domain: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isPrimary: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metrics?: {
    estimatedTraffic: number;
    domainRating: number;
    backlinks: number;
    referringDomains: number;
    organicKeywords: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  notes?: {
    strengths?: string[];
    weaknesses?: string[];
    strategies?: string[];
  };

  @Column({ type: 'timestamp', nullable: true })
  lastAnalyzedAt?: Date;

  @OneToMany(() => CompetitorAnalysis, (analysis) => analysis.competitor)
  analyses: CompetitorAnalysis[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPETITOR ANALYSIS
// ═══════════════════════════════════════════════════════════════════════════

@Entity('competitor_analyses')
@Index(['competitorId', 'type'])
@Index(['competitorId', 'createdAt'])
export class CompetitorAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  competitorId: string;

  @ManyToOne(() => Competitor, (c) => c.analyses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'competitorId' })
  competitor: Competitor;

  @Column({
    type: 'enum',
    enum: AnalysisType,
  })
  type: AnalysisType;

  @Column({ type: 'jsonb' })
  data: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  insights?: {
    summary: string;
    keyFindings: string[];
    recommendations: string[];
  };

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERP TRACKING
// ═══════════════════════════════════════════════════════════════════════════

@Entity('serp_tracking')
@Index(['tenantId', 'keyword'])
@Index(['tenantId', 'projectId'])
export class SerpTracking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column()
  keyword: string;

  @Column({ nullable: true })
  location?: string;

  @Column({ default: 'desktop' })
  device: string;

  @Column({ type: 'jsonb', nullable: true })
  latestResults?: Array<{
    position: number;
    domain: string;
    url: string;
    title: string;
    isOurs: boolean;
    isCompetitor: boolean;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  features?: {
    featuredSnippet?: { domain: string; url: string };
    peopleAlsoAsk?: string[];
    localPack?: boolean;
    knowledgePanel?: boolean;
    images?: boolean;
    videos?: boolean;
    shopping?: boolean;
  };

  @Column({ type: 'timestamp', nullable: true })
  lastChecked?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERP HISTORY
// ═══════════════════════════════════════════════════════════════════════════

@Entity('serp_history')
@Index(['trackingId', 'checkedAt'])
export class SerpHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  trackingId: string;

  @ManyToOne(() => SerpTracking, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trackingId' })
  tracking: SerpTracking;

  @Column({ type: 'jsonb' })
  results: Array<{
    position: number;
    domain: string;
    url: string;
    title: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  features?: Record<string, any>;

  @Column({ type: 'timestamp' })
  checkedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONTENT COMPARISON
// ═══════════════════════════════════════════════════════════════════════════

@Entity('content_comparisons')
@Index(['tenantId', 'projectId'])
export class ContentComparison {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column()
  keyword: string;

  @Column()
  ourUrl: string;

  @Column('text', { array: true })
  competitorUrls: string[];

  @Column({ type: 'jsonb', nullable: true })
  ourAnalysis?: {
    wordCount: number;
    headingCount: number;
    imageCount: number;
    entities: string[];
    readabilityScore: number;
    contentScore: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  competitorAnalyses?: Array<{
    url: string;
    wordCount: number;
    headingCount: number;
    imageCount: number;
    entities: string[];
    readabilityScore: number;
    contentScore: number;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  gaps?: {
    missingEntities: string[];
    missingTopics: string[];
    wordCountGap: number;
    recommendations: string[];
  };

  @Column({ type: 'timestamp', nullable: true })
  analyzedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
