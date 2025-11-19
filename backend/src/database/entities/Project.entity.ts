import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
} from 'typeorm';
import { Tenant } from './Tenant.entity';
import { User } from './User.entity';
import { Keyword } from './Keyword.entity';
import { Page } from './Page.entity';
import { Competitor } from './Competitor.entity';
import { CrawlJob } from './CrawlJob.entity';
import { Report } from './Report.entity';

export enum ProjectStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  ARCHIVED = 'archived',
}

@Entity('projects')
@Index(['tenantId'])
@Index(['domain'])
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 255 })
  domain: string;

  @Column({ length: 10, nullable: true })
  language: string;

  @Column({ length: 10, nullable: true })
  country: string;

  @Column({
    type: 'enum',
    enum: ProjectStatus,
    default: ProjectStatus.ACTIVE,
  })
  status: ProjectStatus;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  favicon: string;

  @Column({ type: 'jsonb', nullable: true })
  settings: {
    trackingEnabled?: boolean;
    crawlSchedule?: string;
    rankingCheckFrequency?: 'daily' | 'weekly' | 'monthly';
    backlinkCheckFrequency?: 'daily' | 'weekly' | 'monthly';
    notificationsEnabled?: boolean;
    competitorTracking?: boolean;
  };

  @Column({ type: 'jsonb', nullable: true })
  seoGoals: {
    targetKeywords?: number;
    targetTraffic?: number;
    targetDomainAuthority?: number;
    targetBacklinks?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  integrations: {
    googleSearchConsole?: { propertyUrl: string; verified: boolean };
    googleAnalytics?: { propertyId: string; verified: boolean };
    ahrefs?: { apiKey: string; verified: boolean };
    semrush?: { apiKey: string; verified: boolean };
  };

  @Column({ type: 'int', default: 0 })
  totalKeywords: number;

  @Column({ type: 'int', default: 0 })
  totalPages: number;

  @Column({ type: 'int', default: 0 })
  totalBacklinks: number;

  @Column({ type: 'float', nullable: true })
  domainAuthority: number;

  @Column({ type: 'float', nullable: true })
  spamScore: number;

  @Column({ type: 'timestamp', nullable: true })
  lastCrawledAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastRankingCheckAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastBacklinkCheckAt: Date;

  // Relations
  @Column({ type: 'uuid' })
  tenantId: string;

  @ManyToOne(() => Tenant, tenant => tenant.projects, { onDelete: 'CASCADE' })
  tenant: Tenant;

  @Column({ type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, user => user.projects)
  owner: User;

  @OneToMany(() => Keyword, keyword => keyword.project)
  keywords: Keyword[];

  @OneToMany(() => Page, page => page.project)
  pages: Page[];

  @OneToMany(() => Competitor, competitor => competitor.project)
  competitors: Competitor[];

  @OneToMany(() => CrawlJob, crawlJob => crawlJob.project)
  crawlJobs: CrawlJob[];

  @OneToMany(() => Report, report => report.project)
  reports: Report[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
