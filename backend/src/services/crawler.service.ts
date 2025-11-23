import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrawlJob, CrawlStatus } from '../database/entities/CrawlJob.entity';
import { CrawledPage } from '../database/entities/CrawledPage.entity';
import { Project } from '../database/entities/Project.entity';
import { Page } from '../database/entities/Page.entity';

export interface CreateCrawlDto {
  projectId: string;
  name?: string;
  config: {
    startUrl?: string;
    maxPages?: number;
    maxDepth?: number;
    respectRobots?: boolean;
    followExternalLinks?: boolean;
    delay?: number;
    timeout?: number;
    maxConcurrent?: number;
    urlPatterns?: {
      include?: string[];
      exclude?: string[];
    };
  };
  priority?: 'low' | 'normal' | 'high';
}

@Injectable()
export class CrawlerService {
  constructor(
    @InjectRepository(CrawlJob)
    private crawlJobRepository: Repository<CrawlJob>,
    @InjectRepository(CrawledPage)
    private crawledPageRepository: Repository<CrawledPage>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
    @InjectRepository(Page)
    private pageRepository: Repository<Page>,
  ) {}

  async createCrawl(tenantId: string, dto: CreateCrawlDto): Promise<CrawlJob> {
    const project = await this.projectRepository.findOne({
      where: { id: dto.projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const config = {
      startUrl: dto.config.startUrl || `https://${project.domain}`,
      maxPages: dto.config.maxPages || 1000,
      maxDepth: dto.config.maxDepth || 5,
      respectRobots: dto.config.respectRobots !== false,
      followExternalLinks: dto.config.followExternalLinks || false,
      delay: dto.config.delay || 100,
      timeout: dto.config.timeout || 30000,
      maxConcurrent: dto.config.maxConcurrent || 5,
      urlPatterns: dto.config.urlPatterns || {},
    };

    const crawlJob = this.crawlJobRepository.create({
      projectId: dto.projectId,
      tenantId,
      name: dto.name || `Crawl ${new Date().toISOString()}`,
      config,
      status: 'pending',
    });

    await this.crawlJobRepository.save(crawlJob);

    // In production, queue the crawl job to background worker
    // this.queueCrawlJob(crawlJob.id);

    return crawlJob;
  }

  async getCrawlStatus(id: string, tenantId: string): Promise<any> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id, tenantId, deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Crawl job not found');
    }

    const progress = crawl.totalPages > 0
      ? Math.round((crawl.successfulPages / crawl.totalPages) * 100)
      : 0;

    let estimatedTimeRemaining = 0;
    if (crawl.status === 'running' && crawl.startedAt) {
      const elapsed = Date.now() - crawl.startedAt.getTime();
      const pagesPerMs = crawl.successfulPages / elapsed;
      const remainingPages = (crawl.config as any).maxPages - crawl.totalPages;
      estimatedTimeRemaining = Math.round(remainingPages / pagesPerMs / 1000);
    }

    return {
      id: crawl.id,
      status: crawl.status,
      progress,
      totalPages: crawl.totalPages,
      successfulPages: crawl.successfulPages,
      failedPages: crawl.failedPages,
      currentUrl: null, // Would track in real-time
      estimatedTimeRemaining,
      pagesPerMinute: this.calculatePagesPerMinute(crawl),
    };
  }

  async pauseCrawl(id: string, tenantId: string): Promise<void> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id, tenantId, status: 'running', deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Running crawl job not found');
    }

    crawl.status = 'paused';
    await this.crawlJobRepository.save(crawl);

    // Signal worker to pause
  }

  async resumeCrawl(id: string, tenantId: string): Promise<void> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id, tenantId, status: 'paused', deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Paused crawl job not found');
    }

    crawl.status = 'running';
    await this.crawlJobRepository.save(crawl);

    // Signal worker to resume
  }

  async cancelCrawl(id: string, tenantId: string): Promise<void> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id, tenantId, deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Crawl job not found');
    }

    if (crawl.status === 'completed') {
      throw new BadRequestException('Cannot cancel completed crawl');
    }

    crawl.status = 'cancelled';
    crawl.completedAt = new Date();
    await this.crawlJobRepository.save(crawl);
  }

  async getCrawledPages(crawlId: string, tenantId: string, status: 'all' | 'success' | 'failed' = 'all'): Promise<CrawledPage[]> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id: crawlId, tenantId, deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Crawl job not found');
    }

    const where: any = { crawlJobId: crawlId };

    if (status === 'success') {
      where.statusCode = 200;
    } else if (status === 'failed') {
      // Any non-200 status
    }

    return await this.crawledPageRepository.find({
      where,
      order: { crawledAt: 'DESC' },
      take: 1000,
    });
  }

  async getErrors(crawlId: string, tenantId: string): Promise<any> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id: crawlId, tenantId, deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Crawl job not found');
    }

    const errors = await this.crawledPageRepository
      .createQueryBuilder('page')
      .where('page.crawlJobId = :crawlId', { crawlId })
      .andWhere('page.statusCode != 200')
      .select([
        'page.url',
        'page.statusCode',
        'page.error',
        'page.crawledAt',
      ])
      .orderBy('page.statusCode', 'ASC')
      .getMany();

    const grouped: Record<number, any[]> = {};
    errors.forEach(error => {
      const code = error.statusCode || 0;
      if (!grouped[code]) grouped[code] = [];
      grouped[code].push(error);
    });

    return {
      crawlId,
      errors,
      total: errors.length,
      byStatusCode: grouped,
    };
  }

  async getAnalytics(crawlId: string, tenantId: string): Promise<any> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id: crawlId, tenantId, deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Crawl job not found');
    }

    const pages = await this.crawledPageRepository.find({
      where: { crawlJobId: crawlId },
    });

    const statusCodes: Record<number, number> = {};
    const responseTimes: number[] = [];
    let totalSize = 0;

    pages.forEach(page => {
      statusCodes[page.statusCode || 0] = (statusCodes[page.statusCode || 0] || 0) + 1;

      if (page.responseTime) {
        responseTimes.push(page.responseTime);
      }

      totalSize += page.contentLength || 0;
    });

    const avgResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((sum, t) => sum + t, 0) / responseTimes.length
      : 0;

    const duration = crawl.completedAt && crawl.startedAt
      ? (crawl.completedAt.getTime() - crawl.startedAt.getTime()) / 1000
      : 0;

    return {
      crawlId,
      summary: {
        totalPages: crawl.totalPages,
        successfulPages: crawl.successfulPages,
        failedPages: crawl.failedPages,
        averageResponseTime: Math.round(avgResponseTime),
        totalSize,
        duration,
      },
      statusCodes: Object.entries(statusCodes).map(([code, count]) => ({ code: parseInt(code), count })),
    };
  }

  async detectIssues(crawlId: string, tenantId: string, severity?: 'low' | 'medium' | 'high' | 'critical'): Promise<any> {
    const crawl = await this.crawlJobRepository.findOne({
      where: { id: crawlId, tenantId, deletedAt: null },
    });

    if (!crawl) {
      throw new NotFoundException('Crawl job not found');
    }

    const pages = await this.crawledPageRepository.find({
      where: { crawlJobId: crawlId },
    });

    const issues: any[] = [];

    pages.forEach(page => {
      // Check for common SEO issues
      if (!page.title || page.title.length === 0) {
        issues.push({
          url: page.url,
          type: 'missing_title',
          severity: 'high',
          message: 'Missing page title',
        });
      }

      if (!page.metaDescription) {
        issues.push({
          url: page.url,
          type: 'missing_meta_description',
          severity: 'medium',
          message: 'Missing meta description',
        });
      }

      if (page.statusCode && page.statusCode >= 400) {
        issues.push({
          url: page.url,
          type: 'error_page',
          severity: 'critical',
          message: `HTTP ${page.statusCode} error`,
        });
      }

      if (page.contentLength && page.contentLength < 100) {
        issues.push({
          url: page.url,
          type: 'thin_content',
          severity: 'low',
          message: 'Very low content length',
        });
      }
    });

    const filtered = severity
      ? issues.filter(i => i.severity === severity)
      : issues;

    const bySeverity = {
      critical: issues.filter(i => i.severity === 'critical').length,
      high: issues.filter(i => i.severity === 'high').length,
      medium: issues.filter(i => i.severity === 'medium').length,
      low: issues.filter(i => i.severity === 'low').length,
    };

    return {
      crawlId,
      issues: filtered,
      total: filtered.length,
      bySeverity,
    };
  }

  private calculatePagesPerMinute(crawl: CrawlJob): number {
    if (!crawl.startedAt || crawl.successfulPages === 0) return 0;

    const elapsed = Date.now() - crawl.startedAt.getTime();
    const minutes = elapsed / 60000;
    return Math.round(crawl.successfulPages / minutes);
  }
}
