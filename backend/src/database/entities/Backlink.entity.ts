import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum BacklinkStatus {
  ACTIVE = 'active',
  LOST = 'lost',
  NOFOLLOW = 'nofollow',
  REDIRECT = 'redirect',
}

export enum BacklinkType {
  TEXT = 'text',
  IMAGE = 'image',
  REDIRECT = 'redirect',
  FRAME = 'frame',
}

@Entity('backlinks')
@Index(['projectId'])
@Index(['sourceUrl'])
@Index(['targetUrl'])
@Index(['domain'])
export class Backlink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'text' })
  sourceUrl: string;

  @Column({ type: 'text' })
  targetUrl: string;

  @Column({ type: 'varchar', length: 255 })
  domain: string;

  @Column({ type: 'text', nullable: true })
  anchorText: string;

  @Column({
    type: 'enum',
    enum: BacklinkStatus,
    default: BacklinkStatus.ACTIVE,
  })
  status: BacklinkStatus;

  @Column({
    type: 'enum',
    enum: BacklinkType,
    default: BacklinkType.TEXT,
  })
  linkType: BacklinkType;

  @Column({ type: 'boolean', default: true })
  isDofollow: boolean;

  @Column({ type: 'int', nullable: true })
  domainRating: number;

  @Column({ type: 'int', nullable: true })
  urlRating: number;

  @Column({ type: 'float', nullable: true })
  spamScore: number;

  @Column({ type: 'int', nullable: true })
  trafficEstimate: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  pageTitle: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  language: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string;

  @Column({ type: 'int', nullable: true })
  httpStatus: number;

  @Column({ type: 'timestamp' })
  firstSeen: Date;

  @Column({ type: 'timestamp' })
  lastSeen: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastChecked: Date;

  @Column({ type: 'int', default: 0 })
  checkCount: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  source: string; // ahrefs, semrush, moz, etc.

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    ipAddress?: string;
    asn?: string;
    linkedDomains?: number;
    externalLinks?: number;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;
}
