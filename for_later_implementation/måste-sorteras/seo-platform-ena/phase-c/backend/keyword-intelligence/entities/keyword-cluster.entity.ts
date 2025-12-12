/**
 * @fileoverview Keyword Cluster Entities
 * 
 * Database schema for keyword clustering and intelligence.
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

export enum ClusterStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  ARCHIVED = 'ARCHIVED',
}

export enum SearchIntent {
  INFORMATIONAL = 'informational',
  NAVIGATIONAL = 'navigational',
  TRANSACTIONAL = 'transactional',
  COMMERCIAL = 'commercial',
  LOCAL = 'local',
}

// ═══════════════════════════════════════════════════════════════════════════
// KEYWORD CLUSTER
// ═══════════════════════════════════════════════════════════════════════════

@Entity('keyword_clusters')
@Index(['tenantId', 'projectId'])
@Index(['tenantId', 'status'])
export class KeywordCluster {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column()
  name: string;

  @Column()
  primaryKeyword: string;

  @Column({
    type: 'enum',
    enum: SearchIntent,
    default: SearchIntent.INFORMATIONAL,
  })
  dominantIntent: SearchIntent;

  @Column({
    type: 'enum',
    enum: ClusterStatus,
    default: ClusterStatus.PENDING,
  })
  status: ClusterStatus;

  @Column({ type: 'jsonb', default: {} })
  metrics: {
    keywordCount: number;
    avgVolume: number;
    avgDifficulty: number;
    totalVolume: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  contentPlan?: {
    pillarContent?: {
      title: string;
      targetKeyword: string;
      status: string;
    };
    clusterContent?: Array<{
      title: string;
      targetKeyword: string;
      status: string;
    }>;
  };

  @OneToMany(() => KeywordItem, (item) => item.cluster, { cascade: true })
  keywords: KeywordItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// KEYWORD ITEM
// ═══════════════════════════════════════════════════════════════════════════

@Entity('keyword_items')
@Index(['clusterId'])
@Index(['keyword'])
export class KeywordItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  clusterId: string;

  @ManyToOne(() => KeywordCluster, (cluster) => cluster.keywords, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clusterId' })
  cluster: KeywordCluster;

  @Column()
  keyword: string;

  @Column({
    type: 'enum',
    enum: SearchIntent,
    default: SearchIntent.INFORMATIONAL,
  })
  intent: SearchIntent;

  @Column({ type: 'float', default: 0.5 })
  intentConfidence: number;

  @Column({ type: 'int', default: 50 })
  difficulty: number;

  @Column({ type: 'int', nullable: true })
  volume?: number;

  @Column({ type: 'float', nullable: true })
  cpc?: number;

  @Column('text', { array: true, default: [] })
  serpFeatures: string[];

  @Column({ default: false })
  isPrimary: boolean;

  @Column({ type: 'int', nullable: true })
  currentRank?: number;

  @Column({ nullable: true })
  rankingUrl?: string;

  @Column({ type: 'timestamp', nullable: true })
  lastRankCheck?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// KEYWORD RESEARCH SESSION
// ═══════════════════════════════════════════════════════════════════════════

@Entity('keyword_research_sessions')
@Index(['tenantId', 'projectId'])
export class KeywordResearchSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column('uuid')
  createdBy: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column('text', { array: true })
  seedKeywords: string[];

  @Column({ type: 'jsonb', default: {} })
  config: {
    includeQuestions?: boolean;
    includeRelated?: boolean;
    maxKeywords?: number;
    minVolume?: number;
    maxDifficulty?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  results?: {
    totalKeywords: number;
    clustersCreated: number;
    avgVolume: number;
    avgDifficulty: number;
  };

  @Column('uuid', { array: true, default: [] })
  clusterIds: string[];

  @Column({ default: 'pending' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// KEYWORD TRACKING
// ═══════════════════════════════════════════════════════════════════════════

@Entity('keyword_tracking')
@Index(['tenantId', 'keyword'])
@Index(['tenantId', 'projectId'])
export class KeywordTracking {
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
  targetUrl: string;

  @Column({ nullable: true })
  location?: string;

  @Column({ default: 'desktop' })
  device: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'int', nullable: true })
  currentRank?: number;

  @Column({ type: 'int', nullable: true })
  previousRank?: number;

  @Column({ type: 'int', nullable: true })
  bestRank?: number;

  @Column({ type: 'timestamp', nullable: true })
  bestRankDate?: Date;

  @Column({ nullable: true })
  rankingUrl?: string;

  @Column({ type: 'jsonb', nullable: true })
  serpFeatures?: string[];

  @Column({ type: 'timestamp', nullable: true })
  lastChecked?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// RANK HISTORY
// ═══════════════════════════════════════════════════════════════════════════

@Entity('rank_history')
@Index(['trackingId', 'checkedAt'])
export class RankHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  trackingId: string;

  @ManyToOne(() => KeywordTracking, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trackingId' })
  tracking: KeywordTracking;

  @Column({ type: 'int', nullable: true })
  rank?: number;

  @Column({ nullable: true })
  url?: string;

  @Column({ type: 'jsonb', nullable: true })
  serpFeatures?: string[];

  @Column({ type: 'jsonb', nullable: true })
  serpSnapshot?: {
    topResults: Array<{
      position: number;
      url: string;
      title: string;
    }>;
  };

  @Column({ type: 'timestamp' })
  checkedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
