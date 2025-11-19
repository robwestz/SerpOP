import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum SectionType {
  HERO = 'HERO',
  FEATURES = 'FEATURES',
  PRICING = 'PRICING',
  TESTIMONIALS = 'TESTIMONIALS',
  FAQ = 'FAQ',
  CTA = 'CTA',
  CONTACT = 'CONTACT',
  FOOTER = 'FOOTER',
  CUSTOM = 'CUSTOM',
}

export interface PageSection {
  id: string;
  type: SectionType;
  templateId: string;
  content: Record<string, any>;
  styles?: Record<string, any>;
  order: number;
  visible: boolean;
}

export interface SEOSettings {
  title: string;
  description: string;
  keywords: string[];
  ogImage?: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  canonicalUrl?: string;
  noIndex?: boolean;
  noFollow?: boolean;
}

export interface PageAnalytics {
  pageId: string;
  views: number;
  uniqueVisitors: number;
  bounceRate: number;
  avgTimeOnPage: number;
  conversions: number;
  conversionRate: number;
  topReferrers: { source: string; visits: number }[];
  deviceBreakdown: { device: string; percentage: number }[];
}

@Entity('landing_pages')
@Index(['tenantId'])
@Index(['tenantId', 'slug'], { unique: true })
@Index(['published'])
export class LandingPage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  tenantId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  slug: string;

  @Column({ type: 'jsonb' })
  sections: PageSection[];

  @Column({ type: 'jsonb' })
  seoSettings: SEOSettings;

  @Column({ type: 'text', nullable: true })
  customCSS?: string;

  @Column({ type: 'text', nullable: true })
  customJS?: string;

  @Column({ type: 'boolean', default: false })
  published: boolean;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt?: Date;

  @Column({ type: 'varchar', length: 512 })
  previewUrl: string;

  @Column({ type: 'varchar', length: 512, nullable: true })
  liveUrl?: string;

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ type: 'jsonb', nullable: true })
  analytics?: PageAnalytics;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
