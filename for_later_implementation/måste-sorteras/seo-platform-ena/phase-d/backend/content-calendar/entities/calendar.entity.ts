/**
 * @fileoverview Calendar Entities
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

// ═══════════════════════════════════════════════════════════════════════════
// ENUMS
// ═══════════════════════════════════════════════════════════════════════════

export enum CalendarEntryStatus {
  IDEA = 'IDEA',
  PLANNED = 'PLANNED',
  IN_PROGRESS = 'IN_PROGRESS',
  REVIEW = 'REVIEW',
  APPROVED = 'APPROVED',
  SCHEDULED = 'SCHEDULED',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum ContentType {
  BLOG_POST = 'BLOG_POST',
  LANDING_PAGE = 'LANDING_PAGE',
  PRODUCT_PAGE = 'PRODUCT_PAGE',
  CATEGORY_PAGE = 'CATEGORY_PAGE',
  GUIDE = 'GUIDE',
  CASE_STUDY = 'CASE_STUDY',
  VIDEO = 'VIDEO',
  INFOGRAPHIC = 'INFOGRAPHIC',
  SOCIAL_POST = 'SOCIAL_POST',
  EMAIL = 'EMAIL',
  PRESS_RELEASE = 'PRESS_RELEASE',
  GUEST_POST = 'GUEST_POST',
}

export enum RecurrencePattern {
  NONE = 'NONE',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  BIWEEKLY = 'BIWEEKLY',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
}

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR ENTRY
// ═══════════════════════════════════════════════════════════════════════════

@Entity('calendar_entries')
@Index(['tenantId', 'projectId'])
@Index(['tenantId', 'scheduledDate'])
@Index(['tenantId', 'status'])
@Index(['assigneeId'])
export class CalendarEntry {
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
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: ContentType,
  })
  contentType: ContentType;

  @Column({
    type: 'enum',
    enum: CalendarEntryStatus,
    default: CalendarEntryStatus.IDEA,
  })
  status: CalendarEntryStatus;

  @Column({ type: 'timestamp' })
  scheduledDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  deadline?: Date;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt?: Date;

  @Column('uuid', { nullable: true })
  assigneeId?: string;

  @Column({ nullable: true })
  targetKeyword?: string;

  @Column({ nullable: true })
  targetUrl?: string;

  @Column('uuid', { nullable: true })
  contentId?: string; // Link to actual content when created

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column('text', { array: true, default: '{}' })
  tags: string[];

  @Column({
    type: 'enum',
    enum: RecurrencePattern,
    default: RecurrencePattern.NONE,
  })
  recurrence: RecurrencePattern;

  @Column('uuid', { nullable: true })
  parentEntryId?: string; // For recurring entries

  @ManyToOne(() => CalendarEntry, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parentEntryId' })
  parentEntry?: CalendarEntry;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR SETTINGS
// ═══════════════════════════════════════════════════════════════════════════

@Entity('calendar_settings')
@Index(['tenantId', 'projectId'], { unique: true })
export class CalendarSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column({ type: 'jsonb', default: {} })
  publishingSchedule: {
    timezone: string;
    preferredDays: number[]; // 0-6 (Sunday-Saturday)
    preferredTimes: string[]; // HH:mm format
    minPostsPerWeek: number;
    maxPostsPerWeek: number;
  };

  @Column({ type: 'jsonb', default: {} })
  contentMixTargets: {
    type: ContentType;
    targetPercentage: number;
  }[];

  @Column({ type: 'jsonb', default: {} })
  workflowSettings: {
    requireApproval: boolean;
    approverIds: string[];
    autoScheduleOnApproval: boolean;
    reminderDaysBefore: number;
  };

  @Column({ type: 'jsonb', default: {} })
  integrations: {
    wordpressEnabled: boolean;
    wordpressUrl?: string;
    socialMediaEnabled: boolean;
    emailMarketingEnabled: boolean;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR ACTIVITY
// ═══════════════════════════════════════════════════════════════════════════

@Entity('calendar_activities')
@Index(['entryId', 'createdAt'])
export class CalendarActivity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  entryId: string;

  @ManyToOne(() => CalendarEntry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entryId' })
  entry: CalendarEntry;

  @Column('uuid')
  userId: string;

  @Column()
  action: string; // created, status_changed, assigned, rescheduled, etc.

  @Column({ type: 'jsonb', nullable: true })
  details?: {
    oldValue?: any;
    newValue?: any;
    comment?: string;
  };

  @CreateDateColumn()
  createdAt: Date;
}
