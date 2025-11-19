import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { Keyword } from './Keyword.entity';

export enum SearchEngine {
  GOOGLE = 'google',
  BING = 'bing',
  YAHOO = 'yahoo',
  DUCKDUCKGO = 'duckduckgo',
}

export enum DeviceType {
  DESKTOP = 'desktop',
  MOBILE = 'mobile',
  TABLET = 'tablet',
}

@Entity('keyword_rankings')
@Index(['keywordId', 'checkedAt'])
@Index(['keywordId', 'searchEngine', 'deviceType', 'location'])
export class KeywordRanking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int' })
  position: number;

  @Column({ type: 'int', nullable: true })
  previousPosition: number;

  @Column({ type: 'int', default: 0 })
  positionChange: number;

  @Column({
    type: 'enum',
    enum: SearchEngine,
    default: SearchEngine.GOOGLE,
  })
  searchEngine: SearchEngine;

  @Column({
    type: 'enum',
    enum: DeviceType,
    default: DeviceType.DESKTOP,
  })
  deviceType: DeviceType;

  @Column({ type: 'varchar', length: 100, default: 'United States' })
  location: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  rankingUrl: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  snippet: string;

  @Column({ type: 'jsonb', nullable: true })
  serpFeatures: string[];

  @Column({ type: 'jsonb', nullable: true })
  competitors: Array<{
    position: number;
    domain: string;
    url: string;
  }>;

  @Column({ type: 'int', nullable: true })
  clicks: number;

  @Column({ type: 'int', nullable: true })
  impressions: number;

  @Column({ type: 'float', nullable: true })
  ctr: number;

  @Column({ type: 'timestamp' })
  checkedAt: Date;

  // Relations
  @Column({ type: 'uuid' })
  keywordId: string;

  @ManyToOne(() => Keyword, keyword => keyword.rankings, { onDelete: 'CASCADE' })
  keyword: Keyword;

  @CreateDateColumn()
  createdAt: Date;
}
