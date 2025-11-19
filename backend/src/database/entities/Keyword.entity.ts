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
import { KeywordRanking } from './KeywordRanking.entity';

export enum KeywordStatus {
  TRACKING = 'tracking',
  PAUSED = 'paused',
  ARCHIVED = 'archived',
}

export enum SearchIntent {
  INFORMATIONAL = 'informational',
  NAVIGATIONAL = 'navigational',
  TRANSACTIONAL = 'transactional',
  COMMERCIAL = 'commercial',
}

@Entity('keywords')
@Index(['projectId'])
@Index(['keyword'])
@Index(['projectId', 'keyword'], { unique: true })
export class Keyword {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  keyword: string;

  @Column({
    type: 'enum',
    enum: KeywordStatus,
    default: KeywordStatus.TRACKING,
  })
  status: KeywordStatus;

  @Column({
    type: 'enum',
    enum: SearchIntent,
    nullable: true,
  })
  searchIntent: SearchIntent;

  @Column({ type: 'int', nullable: true })
  searchVolume: number;

  @Column({ type: 'float', nullable: true })
  difficulty: number;

  @Column({ type: 'float', nullable: true })
  cpc: number;

  @Column({ type: 'float', nullable: true })
  competition: number;

  @Column({ type: 'int', nullable: true })
  currentPosition: number;

  @Column({ type: 'int', nullable: true })
  previousPosition: number;

  @Column({ type: 'int', nullable: true })
  bestPosition: number;

  @Column({ type: 'int', default: 0 })
  positionChange: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  rankingUrl: string;

  @Column({ type: 'jsonb', nullable: true })
  serpFeatures: string[];

  @Column({ type: 'jsonb', nullable: true })
  relatedKeywords: Array<{
    keyword: string;
    searchVolume: number;
    relevance: number;
  }>;

  @Column({ type: 'int', nullable: true })
  clicks: number;

  @Column({ type: 'int', nullable: true })
  impressions: number;

  @Column({ type: 'float', nullable: true })
  ctr: number;

  @Column({ type: 'float', nullable: true })
  averagePosition: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  groupName: string;

  @Column({ type: 'jsonb', nullable: true })
  tags: string[];

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'timestamp', nullable: true })
  firstTrackedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastCheckedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  targetedSince: Date;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // Relations
  @Column({ type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project, project => project.keywords, { onDelete: 'CASCADE' })
  project: Project;

  @OneToMany(() => KeywordRanking, ranking => ranking.keyword)
  rankings: KeywordRanking[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
