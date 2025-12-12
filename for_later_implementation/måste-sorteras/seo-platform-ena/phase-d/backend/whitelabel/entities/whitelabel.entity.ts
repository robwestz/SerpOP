/**
 * @fileoverview White-label Entities
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

// ═══════════════════════════════════════════════════════════════════════════
// WHITE LABEL CONFIG
// ═══════════════════════════════════════════════════════════════════════════

@Entity('whitelabel_configs')
@Index(['tenantId'], { unique: true })
export class WhiteLabelConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column({ type: 'jsonb' })
  branding: {
    logo: {
      light: string;
      dark: string;
      favicon: string;
    };
    colors: {
      primary: string;
      secondary: string;
      accent: string;
      background: string;
      text: string;
      error: string;
      success: string;
      warning: string;
    };
    fonts: {
      heading: string;
      body: string;
      mono: string;
    };
    borderRadius: string;
    customCss?: string;
  };

  @Column({ type: 'jsonb' })
  ui: {
    appName: string;
    tagline?: string;
    showPoweredBy: boolean;
    navigation: {
      showModule: Record<string, boolean>;
      customLinks: Array<{ label: string; url: string; icon?: string }>;
    };
    dashboard: {
      defaultWidgets: string[];
      allowCustomization: boolean;
    };
    features: Record<string, boolean>;
  };

  @Column({ type: 'jsonb' })
  email: {
    fromName: string;
    fromEmail: string;
    replyTo?: string;
    signature?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  seo?: {
    defaultTitle: string;
    titleSuffix: string;
    defaultDescription: string;
    socialImage: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  integrations?: {
    googleAnalyticsId?: string;
    intercomAppId?: string;
    crispWebsiteId?: string;
    customScripts?: string[];
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOM DOMAIN
// ═══════════════════════════════════════════════════════════════════════════

@Entity('custom_domains')
@Index(['tenantId'])
@Index(['domain'], { unique: true })
export class CustomDomain {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column()
  domain: string;

  @Column()
  verificationToken: string;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ type: 'timestamp', nullable: true })
  verifiedAt?: Date;

  @Column({ default: false })
  sslEnabled: boolean;

  @Column({ type: 'timestamp', nullable: true })
  sslExpiresAt?: Date;

  @Column({ default: true })
  isPrimary: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// EMAIL TEMPLATE
// ═══════════════════════════════════════════════════════════════════════════

@Entity('email_templates')
@Index(['tenantId', 'templateType'], { unique: true })
export class EmailTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column()
  templateType: string; // welcome, password_reset, invite, weekly_report, etc.

  @Column({ nullable: true })
  subject?: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// THEME PRESET
// ═══════════════════════════════════════════════════════════════════════════

@Entity('theme_presets')
@Index(['isPublic'])
export class ThemePreset {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { nullable: true })
  tenantId?: string; // null = system preset

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'jsonb' })
  theme: {
    colors: Record<string, string>;
    fonts: Record<string, string>;
    borderRadius: string;
  };

  @Column({ nullable: true })
  previewImage?: string;

  @Column({ default: false })
  isPublic: boolean;

  @Column({ default: false })
  isDefault: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
