/**
 * @fileoverview Link Plan Entities
 * 
 * Database schema for strategic link building planning.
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

export enum LinkType {
  GUEST_POST = 'GUEST_POST',
  RESOURCE_PAGE = 'RESOURCE_PAGE',
  EDITORIAL = 'EDITORIAL',
  NICHE_EDIT = 'NICHE_EDIT',
  BROKEN_LINK = 'BROKEN_LINK',
  SKYSCRAPER = 'SKYSCRAPER',
  HARO = 'HARO',
  DIGITAL_PR = 'DIGITAL_PR',
}

export enum PublisherTier {
  TIER_1 = 'TIER_1', // DR 70+
  TIER_2 = 'TIER_2', // DR 50-69
  TIER_3 = 'TIER_3', // DR 30-49
  TIER_4 = 'TIER_4', // DR < 30
}

export enum OpportunityStatus {
  DISCOVERED = 'DISCOVERED',
  RESEARCHING = 'RESEARCHING',
  QUALIFIED = 'QUALIFIED',
  OUTREACH_PENDING = 'OUTREACH_PENDING',
  OUTREACH_SENT = 'OUTREACH_SENT',
  IN_NEGOTIATION = 'IN_NEGOTIATION',
  CONTENT_PENDING = 'CONTENT_PENDING',
  ACQUIRED = 'ACQUIRED',
  REJECTED = 'REJECTED',
  NOT_INTERESTED = 'NOT_INTERESTED',
}

export enum PlanStatus {
  DRAFT = 'draft',
  ANALYZING = 'analyzing',
  READY = 'ready',
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  ERROR = 'error',
}

// ═══════════════════════════════════════════════════════════════════════════
// LINK PLAN
// ═══════════════════════════════════════════════════════════════════════════

@Entity('link_plans')
@Index(['tenantId', 'projectId'])
@Index(['tenantId', 'status'])
export class LinkPlan {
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
  targetUrl: string;

  @Column('text', { array: true })
  targetKeywords: string[];

  @Column('text', { array: true, default: [] })
  competitorUrls: string[];

  @Column({
    type: 'enum',
    enum: PlanStatus,
    default: PlanStatus.DRAFT,
  })
  status: PlanStatus;

  @Column({ type: 'jsonb', default: {} })
  config: {
    monthlyBudget?: number;
    targetLinksPerMonth?: number;
    preferredLinkTypes?: LinkType[];
    excludeDomains?: string[];
    minDR?: number;
    maxDifficulty?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  metrics?: {
    totalOpportunities: number;
    averageScore: number;
    totalEstimatedValue: number;
    totalEstimatedCost: number;
    byTier: Record<string, number>;
    byType: Record<string, number>;
    competitorGapCount: number;
  };

  @Column({ type: 'jsonb', default: [] })
  recommendations: Array<{
    type: string;
    priority: string;
    title: string;
    description: string;
    action?: string;
    relatedOpportunityId?: string;
  }>;

  @Column({ type: 'jsonb', default: [] })
  timeline: Array<{
    month: number;
    targetLinks: number;
    estimatedCost: number;
    focusAreas: string[];
    milestones: string[];
  }>;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @Column({ type: 'timestamp', nullable: true })
  analyzedAt?: Date;

  @OneToMany(() => LinkOpportunity, (opp) => opp.plan, { cascade: true })
  opportunities: LinkOpportunity[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// LINK OPPORTUNITY
// ═══════════════════════════════════════════════════════════════════════════

@Entity('link_opportunities')
@Index(['planId', 'score'])
@Index(['planId', 'status'])
@Index(['publisherDomain'])
export class LinkOpportunity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  planId: string;

  @ManyToOne(() => LinkPlan, (plan) => plan.opportunities, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'planId' })
  plan: LinkPlan;

  // Publisher info
  @Column()
  publisherDomain: string;

  @Column()
  publisherName: string;

  @Column({ nullable: true })
  publisherUrl?: string;

  @Column({ nullable: true })
  contactEmail?: string;

  @Column({
    type: 'enum',
    enum: PublisherTier,
  })
  publisherTier: PublisherTier;

  // Link details
  @Column({
    type: 'enum',
    enum: LinkType,
  })
  linkType: LinkType;

  @Column({ nullable: true })
  targetPageUrl?: string;

  @Column({ nullable: true })
  suggestedAnchor?: string;

  // Metrics
  @Column({ type: 'float', default: 0 })
  score: number;

  @Column({ type: 'jsonb', nullable: true })
  scoreBreakdown?: {
    overall: number;
    relevance: number;
    authority: number;
    difficulty: number;
    value: number;
    factors: Record<string, number>;
  };

  @Column({ type: 'int', nullable: true })
  estimatedDR?: number;

  @Column({ type: 'int', nullable: true })
  estimatedTraffic?: number;

  @Column({ type: 'float', default: 0 })
  relevanceScore: number;

  @Column({ type: 'float', default: 50 })
  difficultyScore: number;

  @Column({ type: 'int', nullable: true })
  estimatedValue?: number;

  @Column({ type: 'int', nullable: true })
  estimatedCost?: number;

  // Context
  @Column({ default: false })
  isCompetitorLink: boolean;

  @Column('text', { array: true, default: [] })
  competitorsWith: string[];

  @Column({ nullable: true })
  topicMatch?: string;

  // Status tracking
  @Column({
    type: 'enum',
    enum: OpportunityStatus,
    default: OpportunityStatus.DISCOVERED,
  })
  status: OpportunityStatus;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'timestamp', nullable: true })
  lastContactedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  acquiredAt?: Date;

  @Column({ nullable: true })
  acquiredUrl?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// OUTREACH RECORD
// ═══════════════════════════════════════════════════════════════════════════

@Entity('outreach_records')
@Index(['opportunityId'])
@Index(['tenantId', 'sentAt'])
export class OutreachRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  opportunityId: string;

  @ManyToOne(() => LinkOpportunity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'opportunityId' })
  opportunity: LinkOpportunity;

  @Column()
  templateUsed: string;

  @Column()
  subject: string;

  @Column('text')
  body: string;

  @Column()
  sentTo: string;

  @Column({ type: 'timestamp' })
  sentAt: Date;

  @Column({ default: false })
  opened: boolean;

  @Column({ type: 'timestamp', nullable: true })
  openedAt?: Date;

  @Column({ default: false })
  replied: boolean;

  @Column({ type: 'timestamp', nullable: true })
  repliedAt?: Date;

  @Column({ type: 'text', nullable: true })
  replyContent?: string;

  @Column({ nullable: true })
  outcome?: string;

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// ACQUIRED LINK
// ═══════════════════════════════════════════════════════════════════════════

@Entity('acquired_links')
@Index(['tenantId', 'projectId'])
@Index(['publisherDomain'])
export class AcquiredLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column('uuid', { nullable: true })
  opportunityId?: string;

  @Column()
  publisherDomain: string;

  @Column()
  publisherUrl: string;

  @Column()
  targetUrl: string;

  @Column()
  anchorText: string;

  @Column({
    type: 'enum',
    enum: LinkType,
  })
  linkType: LinkType;

  @Column({ type: 'int', nullable: true })
  drAtAcquisition?: number;

  @Column({ type: 'int', nullable: true })
  cost?: number;

  @Column({ default: true })
  isDoFollow: boolean;

  @Column({ default: true })
  isLive: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastCheckedAt?: Date;

  @Column({ type: 'timestamp' })
  acquiredAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lostAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
