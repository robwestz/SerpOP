import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { Project } from './Project.entity';

export enum PageStatus {
  ACTIVE = 'active',
  REDIRECTED = 'redirected',
  NOT_FOUND = 'not_found',
  ERROR = 'error',
}

@Entity('pages')
@Index(['projectId'])
@Index(['url'])
@Index(['projectId', 'url'], { unique: true })
export class Page {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  url: string;

  @Column({
    type: 'enum',
    enum: PageStatus,
    default: PageStatus.ACTIVE,
  })
  status: PageStatus;

  @Column({ type: 'int', nullable: true })
  statusCode: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  metaDescription: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  h1: string;

  @Column({ type: 'text', nullable: true })
  canonical: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  robots: string;

  @Column({ type: 'int', nullable: true })
  wordCount: number;

  @Column({ type: 'int', nullable: true })
  contentLength: number;

  @Column({ type: 'float', nullable: true })
  readabilityScore: number;

  @Column({ type: 'int', nullable: true })
  internalLinks: number;

  @Column({ type: 'int', nullable: true })
  externalLinks: number;

  @Column({ type: 'int', nullable: true })
  totalImages: number;

  @Column({ type: 'int', nullable: true })
  imagesMissingAlt: number;

  @Column({ type: 'jsonb', nullable: true })
  headings: {
    h1?: string[];
    h2?: string[];
    h3?: string[];
    h4?: string[];
    h5?: string[];
    h6?: string[];
  };

  @Column({ type: 'jsonb', nullable: true })
  schemaTypes: string[];

  @Column({ type: 'jsonb', nullable: true })
  openGraph: Record<string, string>;

  @Column({ type: 'jsonb', nullable: true })
  technicalIssues: Array<{
    severity: 'critical' | 'high' | 'medium' | 'low';
    issue: string;
    description: string;
  }>;

  @Column({ type: 'int', nullable: true })
  responseTime: number;

  @Column({ type: 'int', nullable: true })
  pageSize: number;

  @Column({ type: 'float', nullable: true })
  seoScore: number;

  @Column({ type: 'float', nullable: true })
  contentScore: number;

  @Column({ type: 'float', nullable: true })
  technicalScore: number;

  @Column({ type: 'timestamp', nullable: true })
  lastCrawledAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastModifiedAt: Date;

  @Column({ type: 'int', nullable: true })
  crawlDepth: number;

  @Column({ type: 'text', nullable: true })
  parentUrl: string;

  // Relations
  @Column({ type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project, project => project.pages, { onDelete: 'CASCADE' })
  project: Project;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
