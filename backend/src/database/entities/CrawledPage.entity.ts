import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { CrawlJob } from './CrawlJob.entity';

@Entity('crawled_pages')
@Index(['crawlJobId'])
@Index(['url'])
export class CrawledPage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'int' })
  statusCode: number;

  @Column({ type: 'text', nullable: true })
  redirectedTo: string;

  @Column({ type: 'int' })
  depth: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  metaDescription: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  h1: string;

  @Column({ type: 'int' })
  contentLength: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  contentType: string;

  @Column({ type: 'int' })
  responseTime: number;

  @Column({ type: 'jsonb', nullable: true })
  links: {
    internal: string[];
    external: string[];
  };

  @Column({ type: 'jsonb', nullable: true })
  images: string[];

  @Column({ type: 'jsonb', nullable: true })
  scripts: string[];

  @Column({ type: 'jsonb', nullable: true })
  stylesheets: string[];

  @Column({ type: 'text', nullable: true })
  canonical: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  robots: string;

  @Column({ type: 'jsonb', nullable: true })
  schemaTypes: string[];

  @Column({ type: 'jsonb', nullable: true })
  openGraph: Record<string, string>;

  @Column({ type: 'jsonb', nullable: true })
  errors: string[];

  @Column({ type: 'timestamp' })
  crawledAt: Date;

  // Relations
  @Column({ type: 'uuid' })
  crawlJobId: string;

  @ManyToOne(() => CrawlJob, crawlJob => crawlJob.pages, { onDelete: 'CASCADE' })
  crawlJob: CrawlJob;

  @CreateDateColumn()
  createdAt: Date;
}
