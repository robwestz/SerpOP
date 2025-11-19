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
import { User } from './User.entity';

export enum ReportType {
  RANKINGS = 'rankings',
  KEYWORDS = 'keywords',
  BACKLINKS = 'backlinks',
  COMPETITORS = 'competitors',
  TECHNICAL_SEO = 'technical_seo',
  CONTENT = 'content',
  COMPREHENSIVE = 'comprehensive',
  CUSTOM = 'custom',
}

export enum ReportFormat {
  PDF = 'pdf',
  EXCEL = 'excel',
  CSV = 'csv',
  JSON = 'json',
  HTML = 'html',
}

export enum ReportStatus {
  PENDING = 'pending',
  GENERATING = 'generating',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Entity('reports')
@Index(['projectId'])
@Index(['createdById'])
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({
    type: 'enum',
    enum: ReportType,
  })
  reportType: ReportType;

  @Column({
    type: 'enum',
    enum: ReportFormat,
  })
  format: ReportFormat;

  @Column({
    type: 'enum',
    enum: ReportStatus,
    default: ReportStatus.PENDING,
  })
  status: ReportStatus;

  @Column({ type: 'timestamp' })
  dateFrom: Date;

  @Column({ type: 'timestamp' })
  dateTo: Date;

  @Column({ type: 'text', nullable: true })
  filePath: string;

  @Column({ type: 'int', nullable: true })
  fileSize: number;

  @Column({ type: 'int', nullable: true })
  pageCount: number;

  @Column({ type: 'int', nullable: true })
  recordCount: number;

  @Column({ type: 'jsonb', nullable: true })
  config: {
    includeCharts?: boolean;
    includeRawData?: boolean;
    compareWithPrevious?: boolean;
    sections?: string[];
    filters?: Record<string, any>;
  };

  @Column({ type: 'jsonb', nullable: true })
  summary: {
    totalKeywords?: number;
    avgPosition?: number;
    trafficChange?: number;
    backlinksGained?: number;
    backlinksLost?: number;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  recipients: string[];

  @Column({ type: 'timestamp', nullable: true })
  generatedAt: Date;

  @Column({ type: 'int', nullable: true })
  generationTime: number; // milliseconds

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'timestamp', nullable: true })
  emailedAt: Date;

  @Column({ type: 'int', default: 0 })
  downloadCount: number;

  @Column({ type: 'timestamp', nullable: true })
  lastDownloadedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  // Relations
  @Column({ type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project, project => project.reports, { onDelete: 'CASCADE' })
  project: Project;

  @Column({ type: 'uuid' })
  createdById: string;

  @ManyToOne(() => User)
  createdBy: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
