/**
 * @fileoverview Analytics Entities
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

// ═══════════════════════════════════════════════════════════════════════════
// DASHBOARD SNAPSHOT
// ═══════════════════════════════════════════════════════════════════════════

@Entity('dashboard_snapshots')
@Index(['tenantId', 'projectId', 'snapshotDate'])
export class DashboardSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column({ type: 'date' })
  snapshotDate: Date;

  @Column({ type: 'jsonb' })
  overview: {
    organicTraffic: number;
    rankings: { top3: number; top10: number; top100: number };
    domainRating: number;
    backlinks: number;
    referringDomains: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  traffic?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  rankings?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  content?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  links?: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// METRIC DATA POINT
// ═══════════════════════════════════════════════════════════════════════════

@Entity('metric_data_points')
@Index(['tenantId', 'projectId', 'metricType', 'date'])
export class MetricDataPoint {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column()
  metricType: string; // overview, traffic, rankings, content, links, competitors, daily_summary

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'jsonb' })
  value: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// REPORT
// ═══════════════════════════════════════════════════════════════════════════

@Entity('reports')
@Index(['tenantId', 'projectId'])
@Index(['tenantId', 'createdAt'])
export class Report {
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

  @Column({ type: 'jsonb' })
  config: {
    sections: string[];
    format: 'pdf' | 'html' | 'csv' | 'json';
    dateRange: { start: Date; end: Date };
    compareWithPrevious: boolean;
    includeRecommendations: boolean;
    branding?: Record<string, any>;
  };

  @Column({ type: 'jsonb' })
  content: Record<string, any>;

  @Column()
  format: string;

  @Column()
  status: string; // pending, generating, completed, failed

  @Column({ nullable: true })
  fileUrl?: string; // S3/storage URL for generated file

  @Column({ type: 'timestamp', nullable: true })
  generatedAt?: Date;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// REPORT SCHEDULE
// ═══════════════════════════════════════════════════════════════════════════

@Entity('report_schedules')
@Index(['tenantId', 'projectId'])
@Index(['isActive', 'nextRunAt'])
export class ReportSchedule {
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

  @Column({ type: 'jsonb' })
  reportConfig: {
    title: string;
    sections: string[];
    format: 'pdf' | 'html' | 'csv' | 'json';
    periodDays: number; // Last N days
    compareWithPrevious: boolean;
    includeRecommendations: boolean;
    branding?: Record<string, any>;
  };

  @Column()
  schedule: string; // cron expression

  @Column('text', { array: true })
  recipients: string[]; // email addresses

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastRunAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  nextRunAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOM METRIC
// ═══════════════════════════════════════════════════════════════════════════

@Entity('custom_metrics')
@Index(['tenantId', 'projectId'])
export class CustomMetric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  projectId: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column()
  dataType: string; // number, percentage, currency

  @Column({ type: 'jsonb' })
  formula: {
    type: 'simple' | 'calculated' | 'api';
    sourceMetrics?: string[];
    calculation?: string;
    apiEndpoint?: string;
  };

  @Column({ nullable: true })
  unit?: string;

  @Column({ default: true })
  showOnDashboard: boolean;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// GOAL
// ═══════════════════════════════════════════════════════════════════════════

@Entity('goals')
@Index(['tenantId', 'projectId'])
export class Goal {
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
  metricType: string; // organic_traffic, rankings_top10, backlinks, etc.

  @Column({ type: 'decimal' })
  targetValue: number;

  @Column({ type: 'decimal', nullable: true })
  currentValue?: number;

  @Column({ type: 'date' })
  startDate: Date;

  @Column({ type: 'date' })
  targetDate: Date;

  @Column({ type: 'jsonb', nullable: true })
  milestones?: Array<{
    date: Date;
    value: number;
    achieved: boolean;
  }>;

  @Column({ default: 'active' })
  status: string; // active, achieved, missed, paused

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
