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
import { Project } from './Project.entity';
import { CrawledPage } from './CrawledPage.entity';

export enum CrawlStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('crawl_jobs')
@Index(['projectId'])
@Index(['status'])
export class CrawlJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ text: true })
  startUrl: string;

  @Column({
    type: 'enum',
    enum: CrawlStatus,
    default: CrawlStatus.PENDING,
  })
  status: CrawlStatus;

  @Column({ type: 'jsonb' })
  config: {
    maxDepth?: number;
    maxPages?: number;
    maxConcurrency?: number;
    respectRobotsTxt?: boolean;
    followExternalLinks?: boolean;
    includeSubdomains?: boolean;
    userAgent?: string;
    requestDelay?: number;
    timeout?: number;
    maxRetries?: number;
    allowedDomains?: string[];
    excludedPaths?: string[];
    extractContent?: boolean;
    renderJavaScript?: boolean;
  };

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'int', default: 0 })
  totalPages: number;

  @Column({ type: 'int', default: 0 })
  successfulPages: number;

  @Column({ type: 'int', default: 0 })
  failedPages: number;

  @Column({ type: 'int', default: 0 })
  skippedPages: number;

  @Column({ type: 'int', default: 0 })
  totalLinks: number;

  @Column({ type: 'int', default: 0 })
  internalLinks: number;

  @Column({ type: 'int', default: 0 })
  externalLinks: number;

  @Column({ type: 'float', nullable: true })
  averageResponseTime: number;

  @Column({ type: 'bigint', default: 0 })
  totalSize: number;

  @Column({ type: 'int', default: 0 })
  maxDepthReached: number;

  @Column({ type: 'int', nullable: true })
  crawlDuration: number;

  @Column({ type: 'jsonb', nullable: true })
  errors: Array<{
    url: string;
    error: string;
    statusCode?: number;
    timestamp: Date;
  }>;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'float', nullable: true })
  progress: number;

  // Relations
  @Column({ type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project, project => project.crawlJobs, { onDelete: 'CASCADE' })
  project: Project;

  @OneToMany(() => CrawledPage, page => page.crawlJob)
  pages: CrawledPage[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
