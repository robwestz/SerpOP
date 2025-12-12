/**
 * @fileoverview White-label Configuration Service
 * 
 * Tenant-specific branding and customization:
 * - Custom domains
 * - Branding (logo, colors, fonts)
 * - Email templates
 * - UI customization
 * - Feature flags
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import {
  WhiteLabelConfig,
  EmailTemplate,
  CustomDomain,
} from './entities/whitelabel.entity';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface BrandingConfig {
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
}

export interface UIConfig {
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
}

export interface EmailConfig {
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  signature?: string;
  templates: Record<string, string>; // template_id -> template_content
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class WhiteLabelService {
  private readonly logger = new Logger(WhiteLabelService.name);
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor(
    @InjectRepository(WhiteLabelConfig)
    private readonly configRepo: Repository<WhiteLabelConfig>,
    @InjectRepository(EmailTemplate)
    private readonly templateRepo: Repository<EmailTemplate>,
    @InjectRepository(CustomDomain)
    private readonly domainRepo: Repository<CustomDomain>,
    @InjectRedis()
    private readonly redis: Redis,
  ) {}

  /**
   * Get complete white-label config for tenant
   */
  async getConfig(tenantId: string): Promise<WhiteLabelConfig | null> {
    const cacheKey = `whitelabel:${tenantId}`;

    // Check cache
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const config = await this.configRepo.findOne({
      where: { tenantId },
    });

    if (config) {
      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(config));
    }

    return config;
  }

  /**
   * Get config by custom domain
   */
  async getConfigByDomain(domain: string): Promise<WhiteLabelConfig | null> {
    const cacheKey = `whitelabel:domain:${domain}`;

    // Check cache
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const customDomain = await this.domainRepo.findOne({
      where: { domain, isVerified: true },
    });

    if (!customDomain) {
      return null;
    }

    const config = await this.getConfig(customDomain.tenantId);

    if (config) {
      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(config));
    }

    return config;
  }

  /**
   * Update branding configuration
   */
  async updateBranding(
    tenantId: string,
    branding: Partial<BrandingConfig>,
  ): Promise<WhiteLabelConfig> {
    let config = await this.configRepo.findOne({ where: { tenantId } });

    if (!config) {
      config = this.configRepo.create({
        tenantId,
        branding: this.getDefaultBranding(),
        ui: this.getDefaultUI(),
        email: this.getDefaultEmail(),
      });
    }

    config.branding = {
      ...config.branding,
      ...branding,
    };

    await this.configRepo.save(config);
    await this.invalidateCache(tenantId);

    return config;
  }

  /**
   * Update UI configuration
   */
  async updateUI(
    tenantId: string,
    ui: Partial<UIConfig>,
  ): Promise<WhiteLabelConfig> {
    let config = await this.configRepo.findOne({ where: { tenantId } });

    if (!config) {
      config = this.configRepo.create({
        tenantId,
        branding: this.getDefaultBranding(),
        ui: this.getDefaultUI(),
        email: this.getDefaultEmail(),
      });
    }

    config.ui = {
      ...config.ui,
      ...ui,
    };

    await this.configRepo.save(config);
    await this.invalidateCache(tenantId);

    return config;
  }

  /**
   * Add custom domain
   */
  async addCustomDomain(
    tenantId: string,
    domain: string,
  ): Promise<CustomDomain> {
    // Generate verification token
    const verificationToken = this.generateVerificationToken();

    const customDomain = this.domainRepo.create({
      tenantId,
      domain: domain.toLowerCase(),
      verificationToken,
      isVerified: false,
    });

    await this.domainRepo.save(customDomain);

    return customDomain;
  }

  /**
   * Verify custom domain
   */
  async verifyDomain(domainId: string): Promise<CustomDomain> {
    const domain = await this.domainRepo.findOneOrFail({
      where: { id: domainId },
    });

    // Check DNS TXT record
    const isVerified = await this.checkDnsVerification(
      domain.domain,
      domain.verificationToken,
    );

    if (isVerified) {
      domain.isVerified = true;
      domain.verifiedAt = new Date();
      await this.domainRepo.save(domain);
    }

    return domain;
  }

  /**
   * Get email template
   */
  async getEmailTemplate(
    tenantId: string,
    templateType: string,
  ): Promise<string> {
    // Check for custom template
    const customTemplate = await this.templateRepo.findOne({
      where: { tenantId, templateType },
    });

    if (customTemplate) {
      return customTemplate.content;
    }

    // Return default template
    return this.getDefaultEmailTemplate(templateType);
  }

  /**
   * Set custom email template
   */
  async setEmailTemplate(
    tenantId: string,
    templateType: string,
    content: string,
    subject?: string,
  ): Promise<EmailTemplate> {
    let template = await this.templateRepo.findOne({
      where: { tenantId, templateType },
    });

    if (template) {
      template.content = content;
      template.subject = subject;
    } else {
      template = this.templateRepo.create({
        tenantId,
        templateType,
        content,
        subject,
      });
    }

    return this.templateRepo.save(template);
  }

  /**
   * Generate CSS from branding config
   */
  generateCustomCss(branding: BrandingConfig): string {
    return `
:root {
  --color-primary: ${branding.colors.primary};
  --color-secondary: ${branding.colors.secondary};
  --color-accent: ${branding.colors.accent};
  --color-background: ${branding.colors.background};
  --color-text: ${branding.colors.text};
  --color-error: ${branding.colors.error};
  --color-success: ${branding.colors.success};
  --color-warning: ${branding.colors.warning};
  
  --font-heading: ${branding.fonts.heading};
  --font-body: ${branding.fonts.body};
  --font-mono: ${branding.fonts.mono};
  
  --border-radius: ${branding.borderRadius};
}

${branding.customCss || ''}
    `.trim();
  }

  /**
   * Get feature flags for tenant
   */
  async getFeatureFlags(tenantId: string): Promise<Record<string, boolean>> {
    const config = await this.getConfig(tenantId);
    return config?.ui?.features || this.getDefaultFeatures();
  }

  /**
   * Check if feature is enabled
   */
  async isFeatureEnabled(tenantId: string, feature: string): Promise<boolean> {
    const features = await this.getFeatureFlags(tenantId);
    return features[feature] ?? false;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async invalidateCache(tenantId: string) {
    await this.redis.del(`whitelabel:${tenantId}`);

    // Also invalidate domain caches
    const domains = await this.domainRepo.find({ where: { tenantId } });
    for (const domain of domains) {
      await this.redis.del(`whitelabel:domain:${domain.domain}`);
    }
  }

  private generateVerificationToken(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let token = 'seo-verify-';
    for (let i = 0; i < 32; i++) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
    return token;
  }

  private async checkDnsVerification(
    domain: string,
    token: string,
  ): Promise<boolean> {
    // In production, use DNS lookup
    // For now, simulate
    try {
      const dns = await import('dns').then(m => m.promises);
      const records = await dns.resolveTxt(domain);
      return records.flat().some(r => r.includes(token));
    } catch {
      return false;
    }
  }

  private getDefaultBranding(): BrandingConfig {
    return {
      logo: {
        light: '/logo-light.svg',
        dark: '/logo-dark.svg',
        favicon: '/favicon.ico',
      },
      colors: {
        primary: '#3B82F6',
        secondary: '#10B981',
        accent: '#8B5CF6',
        background: '#FFFFFF',
        text: '#1F2937',
        error: '#EF4444',
        success: '#22C55E',
        warning: '#F59E0B',
      },
      fonts: {
        heading: 'Inter, sans-serif',
        body: 'Inter, sans-serif',
        mono: 'JetBrains Mono, monospace',
      },
      borderRadius: '0.5rem',
    };
  }

  private getDefaultUI(): UIConfig {
    return {
      appName: 'SEO Platform',
      showPoweredBy: true,
      navigation: {
        showModule: {
          dashboard: true,
          content: true,
          keywords: true,
          links: true,
          competitors: true,
          analytics: true,
          pipelines: true,
        },
        customLinks: [],
      },
      dashboard: {
        defaultWidgets: ['traffic', 'rankings', 'content', 'links'],
        allowCustomization: true,
      },
      features: this.getDefaultFeatures(),
    };
  }

  private getDefaultEmail(): EmailConfig {
    return {
      fromName: 'SEO Platform',
      fromEmail: 'noreply@seoplatform.com',
      templates: {},
    };
  }

  private getDefaultFeatures(): Record<string, boolean> {
    return {
      aiContent: true,
      linkPlanning: true,
      keywordClustering: true,
      competitorAnalysis: true,
      rankTracking: true,
      collaboration: true,
      apiAccess: true,
      customReports: true,
      whiteLabel: false,
      ssoIntegration: false,
    };
  }

  private getDefaultEmailTemplate(type: string): string {
    const templates: Record<string, string> = {
      welcome: `
        <h1>Welcome to {{appName}}!</h1>
        <p>Hello {{userName}},</p>
        <p>Your account has been created successfully.</p>
        <a href="{{loginUrl}}">Get Started</a>
      `,
      passwordReset: `
        <h1>Password Reset</h1>
        <p>Click the link below to reset your password:</p>
        <a href="{{resetUrl}}">Reset Password</a>
        <p>This link expires in 24 hours.</p>
      `,
      invite: `
        <h1>You've been invited!</h1>
        <p>{{inviterName}} has invited you to join {{teamName}} on {{appName}}.</p>
        <a href="{{inviteUrl}}">Accept Invitation</a>
      `,
      weeklyReport: `
        <h1>Weekly SEO Report</h1>
        <p>Here's your SEO performance summary for the week.</p>
        <h2>Traffic: {{traffic}}</h2>
        <h2>Rankings: {{rankingsTop10}} in top 10</h2>
        <h2>New Backlinks: {{newLinks}}</h2>
        <a href="{{dashboardUrl}}">View Full Report</a>
      `,
    };

    return templates[type] || templates.welcome;
  }
}
