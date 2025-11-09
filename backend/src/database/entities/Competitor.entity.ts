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

export enum CompetitorStatus {
  TRACKING = 'tracking',
  PAUSED = 'paused',
  ARCHIVED = 'archived',
}

@Entity('competitors')
@Index(['projectId'])
@Index(['domain'])
@Index(['projectId', 'domain'], { unique: true })
export class Competitor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 255 })
  domain: string;

  @Column({
    type: 'enum',
    enum: CompetitorStatus,
    default: CompetitorStatus.TRACKING,
  })
  status: CompetitorStatus;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  logo: string;

  @Column({ type: 'int', nullable: true })
  domainAuthority: number;

  @Column({ type: 'int', nullable: true })
  organicTraffic: number;

  @Column({ type: 'int', nullable: true })
  organicKeywords: number;

  @Column({ type: 'int', nullable: true })
  totalBacklinks: number;

  @Column({ type: 'int', nullable: true })
  referringDomains: number;

  @Column({ type: 'float', nullable: true })
  spamScore: number;

  @Column({ type: 'int', default: 0 })
  commonKeywords: number;

  @Column({ type: 'float', nullable: true })
  competitorScore: number;

  @Column({ type: 'jsonb', nullable: true })
  topKeywords: Array<{
    keyword: string;
    position: number;
    searchVolume: number;
    traffic: number;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  topPages: Array<{
    url: string;
    traffic: number;
    keywords: number;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  contentStrategy: {
    avgWordCount?: number;
    avgPublishFrequency?: number;
    topContentTypes?: string[];
    topTopics?: string[];
  };

  @Column({ type: 'jsonb', nullable: true })
  socialMedia: {
    facebook?: string;
    twitter?: string;
    linkedin?: string;
    instagram?: string;
  };

  @Column({ type: 'timestamp', nullable: true })
  lastAnalyzedAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'jsonb', nullable: true })
  tags: string[];

  // Relations
  @Column({ type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project, project => project.competitors, { onDelete: 'CASCADE' })
  project: Project;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
