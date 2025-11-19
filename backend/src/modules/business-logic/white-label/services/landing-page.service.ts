import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  LandingPage,
  PageSection,
  SectionType,
  SEOSettings,
  PageAnalytics,
} from '../../white-label/entities/landing-page.entity';

/**
 * Landing Page Service
 * Manages landing pages, sections, SEO, and analytics
 */
@Injectable()
export class LandingPageService {
  private readonly logger = new Logger(LandingPageService.name);
  private readonly CACHE_PREFIX = 'landing_page';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor(
    @InjectRepository(LandingPage)
    private pageRepository: Repository<LandingPage>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Get all landing pages for tenant
   */
  async getAllPages(tenantId: string) {
    return this.pageRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get landing page by ID
   */
  async getPageById(tenantId: string, pageId: string) {
    const cacheKey = `${this.CACHE_PREFIX}:${pageId}`;
    const cached = await this.cacheManager.get<LandingPage>(cacheKey);

    if (cached) {
      return cached;
    }

    const page = await this.pageRepository.findOne({
      where: { id: pageId, tenantId },
    });

    if (!page) {
      throw new NotFoundException('Landing page not found');
    }

    await this.cacheManager.set(cacheKey, page, this.CACHE_TTL);
    return page;
  }

  /**
   * Create landing page
   */
  async createPage(
    tenantId: string,
    data: {
      name: string;
      slug: string;
      sections: Partial<PageSection>[];
      seoSettings: SEOSettings;
    },
  ) {
    this.logger.log(`Creating landing page ${data.slug} for tenant ${tenantId}`);

    // Validate slug uniqueness
    const existing = await this.pageRepository.findOne({
      where: { tenantId, slug: data.slug },
    });

    if (existing) {
      throw new BadRequestException('Page slug already in use');
    }

    // Validate SEO settings
    this.validateSEOSettings(data.seoSettings);

    // Validate sections
    this.validateSections(data.sections);

    const previewUrl = `${process.env.APP_URL || 'http://localhost:3000'}/preview/${tenantId}/${data.slug}`;

    const page = this.pageRepository.create({
      tenantId,
      name: data.name,
      slug: data.slug,
      sections: this.prepareSections(data.sections),
      seoSettings: data.seoSettings,
      previewUrl,
      published: false,
      version: 1,
    });

    const saved = await this.pageRepository.save(page);
    return {
      page: saved,
      previewUrl,
    };
  }

  /**
   * Update landing page
   */
  async updatePage(
    tenantId: string,
    pageId: string,
    updates: {
      name?: string;
      sections?: Partial<PageSection>[];
      seoSettings?: Partial<SEOSettings>;
      customCSS?: string;
      customJS?: string;
    },
  ) {
    this.logger.log(`Updating landing page ${pageId} for tenant ${tenantId}`);

    const page = await this.getPageById(tenantId, pageId);

    if (updates.name) {
      page.name = updates.name;
    }

    if (updates.sections) {
      this.validateSections(updates.sections);
      page.sections = this.prepareSections(updates.sections);
    }

    if (updates.seoSettings) {
      this.validateSEOSettings(updates.seoSettings);
      page.seoSettings = { ...page.seoSettings, ...updates.seoSettings };
    }

    if (updates.customCSS !== undefined) {
      this.validateCSS(updates.customCSS);
      page.customCSS = updates.customCSS;
    }

    if (updates.customJS !== undefined) {
      this.validateJS(updates.customJS);
      page.customJS = updates.customJS;
    }

    page.version = (page.version || 1) + 1;
    const saved = await this.pageRepository.save(page);

    await this.invalidateCache(pageId);

    return {
      page: saved,
      version: saved.version,
    };
  }

  /**
   * Publish/unpublish landing page
   */
  async publishPage(
    tenantId: string,
    pageId: string,
    publish: boolean,
  ) {
    this.logger.log(`${publish ? 'Publishing' : 'Unpublishing'} page ${pageId}`);

    const page = await this.getPageById(tenantId, pageId);

    if (publish && !page.seoSettings.title) {
      throw new BadRequestException('SEO title is required before publishing');
    }

    page.published = publish;

    if (publish) {
      page.publishedAt = new Date();
      page.liveUrl = `${process.env.APP_URL || 'http://localhost:3000'}/${page.slug}`;
    } else {
      page.publishedAt = undefined;
      page.liveUrl = undefined;
    }

    const saved = await this.pageRepository.save(page);
    await this.invalidateCache(pageId);

    return {
      page: saved,
      liveUrl: saved.liveUrl,
    };
  }

  /**
   * Delete landing page
   */
  async deletePage(tenantId: string, pageId: string) {
    const page = await this.getPageById(tenantId, pageId);

    if (page.published) {
      throw new BadRequestException('Cannot delete published pages');
    }

    await this.pageRepository.remove(page);
    await this.invalidateCache(pageId);

    return { success: true };
  }

  /**
   * Duplicate landing page
   */
  async duplicatePage(tenantId: string, pageId: string) {
    this.logger.log(`Duplicating page ${pageId}`);

    const original = await this.getPageById(tenantId, pageId);

    // Generate unique slug
    let newSlug = `${original.slug}-copy`;
    let counter = 1;

    while (await this.pageRepository.findOne({
      where: { tenantId, slug: newSlug },
    })) {
      newSlug = `${original.slug}-copy-${counter}`;
      counter++;
    }

    const duplicate = this.pageRepository.create({
      tenantId,
      name: `${original.name} (Copy)`,
      slug: newSlug,
      sections: JSON.parse(JSON.stringify(original.sections)),
      seoSettings: JSON.parse(JSON.stringify(original.seoSettings)),
      customCSS: original.customCSS,
      customJS: original.customJS,
      previewUrl: `${process.env.APP_URL || 'http://localhost:3000'}/preview/${tenantId}/${newSlug}`,
      published: false,
      version: 1,
    });

    return this.pageRepository.save(duplicate);
  }

  /**
   * Get landing page analytics
   */
  async getPageAnalytics(tenantId: string, pageId: string): Promise<PageAnalytics> {
    const page = await this.getPageById(tenantId, pageId);

    // Return stored analytics or default
    return (
      page.analytics || {
        pageId,
        views: 0,
        uniqueVisitors: 0,
        bounceRate: 0,
        avgTimeOnPage: 0,
        conversions: 0,
        conversionRate: 0,
        topReferrers: [],
        deviceBreakdown: [],
      }
    );
  }

  /**
   * Update page analytics
   */
  async updatePageAnalytics(
    tenantId: string,
    pageId: string,
    analytics: Partial<PageAnalytics>,
  ) {
    const page = await this.getPageById(tenantId, pageId);

    page.analytics = {
      ...(page.analytics || {
        pageId,
        views: 0,
        uniqueVisitors: 0,
        bounceRate: 0,
        avgTimeOnPage: 0,
        conversions: 0,
        conversionRate: 0,
        topReferrers: [],
        deviceBreakdown: [],
      }),
      ...analytics,
    };

    return this.pageRepository.save(page);
  }

  /**
   * Get section templates
   */
  getSectionTemplates() {
    return [
      {
        id: 'hero',
        type: SectionType.HERO,
        name: 'Hero Section',
        description: 'Large banner section with headline and CTA',
        thumbnail: '/templates/hero.png',
        defaultContent: {
          headline: 'Welcome to Our Platform',
          subheadline: 'Build amazing things with us',
          ctaText: 'Get Started',
          ctaUrl: '#',
          backgroundImage: '',
        },
        customizable: ['headline', 'subheadline', 'ctaText', 'ctaUrl', 'backgroundImage'],
      },
      {
        id: 'features',
        type: SectionType.FEATURES,
        name: 'Features Section',
        description: 'Showcase key features with icons',
        thumbnail: '/templates/features.png',
        defaultContent: {
          title: 'Our Features',
          features: [
            {
              icon: 'star',
              title: 'Feature One',
              description: 'Description of first feature',
            },
          ],
        },
        customizable: ['title', 'features'],
      },
      {
        id: 'pricing',
        type: SectionType.PRICING,
        name: 'Pricing Section',
        description: 'Display pricing tiers',
        thumbnail: '/templates/pricing.png',
        defaultContent: {
          title: 'Pricing Plans',
          plans: [],
        },
        customizable: ['title', 'plans'],
      },
      {
        id: 'testimonials',
        type: SectionType.TESTIMONIALS,
        name: 'Testimonials Section',
        description: 'Display customer testimonials',
        thumbnail: '/templates/testimonials.png',
        defaultContent: {
          title: 'What Customers Say',
          testimonials: [],
        },
        customizable: ['title', 'testimonials'],
      },
      {
        id: 'cta',
        type: SectionType.CTA,
        name: 'Call to Action',
        description: 'Simple CTA section',
        thumbnail: '/templates/cta.png',
        defaultContent: {
          heading: 'Ready to get started?',
          buttonText: 'Start Free Trial',
          buttonUrl: '#',
        },
        customizable: ['heading', 'buttonText', 'buttonUrl'],
      },
      {
        id: 'faq',
        type: SectionType.FAQ,
        name: 'FAQ Section',
        description: 'Frequently asked questions',
        thumbnail: '/templates/faq.png',
        defaultContent: {
          title: 'Frequently Asked Questions',
          faqs: [],
        },
        customizable: ['title', 'faqs'],
      },
    ];
  }

  // Private helper methods

  private prepareSections(sections: Partial<PageSection>[]): PageSection[] {
    return sections.map((section, index) => ({
      ...section,
      id: section.id || `section_${Date.now()}_${index}`,
      order: section.order || index,
      visible: section.visible !== false,
    } as PageSection));
  }

  private validateSections(sections: Partial<PageSection>[]) {
    if (!sections || sections.length === 0) {
      throw new BadRequestException('At least one section is required');
    }

    if (sections.length > 50) {
      throw new BadRequestException('Maximum 50 sections allowed');
    }

    sections.forEach((section, index) => {
      if (!section.type || !section.templateId) {
        throw new BadRequestException(`Section ${index} missing required fields`);
      }

      if (!Object.values(SectionType).includes(section.type as SectionType)) {
        throw new BadRequestException(`Invalid section type: ${section.type}`);
      }
    });
  }

  private validateSEOSettings(seo: Partial<SEOSettings>) {
    if (seo.title && seo.title.length > 60) {
      throw new BadRequestException('SEO title must be 60 characters or less');
    }

    if (seo.description && seo.description.length > 160) {
      throw new BadRequestException('SEO description must be 160 characters or less');
    }

    if (seo.keywords && seo.keywords.length > 10) {
      throw new BadRequestException('Maximum 10 keywords allowed');
    }
  }

  private validateCSS(css: string) {
    if (/<script|javascript:|@import/i.test(css)) {
      throw new BadRequestException('CSS cannot contain dangerous content');
    }

    if (css.length > 50000) {
      throw new BadRequestException('CSS exceeds 50KB limit');
    }
  }

  private validateJS(js: string) {
    if (/<script|eval|document\.write/i.test(js)) {
      throw new BadRequestException('JavaScript contains potentially dangerous content');
    }

    if (js.length > 50000) {
      throw new BadRequestException('JavaScript exceeds 50KB limit');
    }
  }

  private async invalidateCache(pageId: string) {
    await this.cacheManager.del(`${this.CACHE_PREFIX}:${pageId}`);
  }
}
