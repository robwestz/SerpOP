import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Between, LessThan, MoreThan } from 'typeorm';
import { Project } from '../database/entities/Project.entity';
import { Keyword } from '../database/entities/Keyword.entity';
import { Page } from '../database/entities/Page.entity';
import { Backlink } from '../database/entities/Backlink.entity';
import { Competitor } from '../database/entities/Competitor.entity';
import { CrawlJob } from '../database/entities/CrawlJob.entity';
import { Integration } from '../database/entities/Integration.entity';

export interface CreateProjectDto {
  name: string;
  domain: string;
  description?: string;
  targetMarket?: string;
  language?: string;
  timezone?: string;
  goals?: {
    targetTraffic?: number;
    targetKeywords?: number;
    targetConversionRate?: number;
    deadline?: Date;
  };
}

export interface UpdateProjectDto extends Partial<CreateProjectDto> {
  isActive?: boolean;
}

export interface ProjectFilters {
  tenantId: string;
  isActive?: boolean;
  search?: string;
  sortBy?: 'name' | 'createdAt' | 'domain';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ProjectStats {
  totalKeywords: number;
  averagePosition: number;
  organicTraffic: number;
  totalBacklinks: number;
  domainAuthority: number;
  healthScore: number;
}

@Injectable()
export class ProjectService {
  constructor(
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
    @InjectRepository(Keyword)
    private keywordRepository: Repository<Keyword>,
    @InjectRepository(Page)
    private pageRepository: Repository<Page>,
    @InjectRepository(Backlink)
    private backlinkRepository: Repository<Backlink>,
    @InjectRepository(Competitor)
    private competitorRepository: Repository<Competitor>,
    @InjectRepository(CrawlJob)
    private crawlJobRepository: Repository<CrawlJob>,
    @InjectRepository(Integration)
    private integrationRepository: Repository<Integration>,
  ) {}

  async create(tenantId: string, userId: string, dto: CreateProjectDto): Promise<Project> {
    // Validate domain format
    if (!this.isValidDomain(dto.domain)) {
      throw new BadRequestException('Invalid domain format');
    }

    // Check for duplicate domain in tenant
    const existing = await this.projectRepository.findOne({
      where: { tenantId, domain: dto.domain, deletedAt: null },
    });

    if (existing) {
      throw new BadRequestException('Project with this domain already exists');
    }

    const project = this.projectRepository.create({
      ...dto,
      tenantId,
      createdById: userId,
      isActive: true,
    });

    return await this.projectRepository.save(project);
  }

  async findAll(filters: ProjectFilters): Promise<{ projects: Project[]; total: number }> {
    const { tenantId, isActive, search, sortBy = 'createdAt', sortOrder = 'desc', page = 1, limit = 20 } = filters;

    const where: FindOptionsWhere<Project> = {
      tenantId,
      deletedAt: null,
    };

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const queryBuilder = this.projectRepository.createQueryBuilder('project')
      .where(where);

    // Search functionality
    if (search) {
      queryBuilder.andWhere(
        '(project.name ILIKE :search OR project.domain ILIKE :search OR project.description ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Sorting
    const orderDirection = sortOrder.toUpperCase() as 'ASC' | 'DESC';
    queryBuilder.orderBy(`project.${sortBy}`, orderDirection);

    // Pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [projects, total] = await queryBuilder.getManyAndCount();

    return { projects, total };
  }

  async findOne(id: string, tenantId: string): Promise<Project> {
    const project = await this.projectRepository.findOne({
      where: { id, tenantId, deletedAt: null },
      relations: ['createdBy', 'integrations', 'competitors'],
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  async update(id: string, tenantId: string, dto: UpdateProjectDto): Promise<Project> {
    const project = await this.findOne(id, tenantId);

    // Validate domain if being changed
    if (dto.domain && dto.domain !== project.domain) {
      if (!this.isValidDomain(dto.domain)) {
        throw new BadRequestException('Invalid domain format');
      }

      // Check for duplicate
      const existing = await this.projectRepository.findOne({
        where: { tenantId, domain: dto.domain, deletedAt: null },
      });

      if (existing && existing.id !== id) {
        throw new BadRequestException('Project with this domain already exists');
      }
    }

    Object.assign(project, dto);
    return await this.projectRepository.save(project);
  }

  async delete(id: string, tenantId: string): Promise<void> {
    const project = await this.findOne(id, tenantId);
    project.deletedAt = new Date();
    await this.projectRepository.save(project);
  }

  async getOverview(id: string, tenantId: string): Promise<any> {
    const project = await this.findOne(id, tenantId);

    // Get keyword stats
    const keywordStats = await this.keywordRepository
      .createQueryBuilder('keyword')
      .select('COUNT(*)', 'total')
      .addSelect('AVG(COALESCE(keyword.currentPosition, 100))', 'avgPosition')
      .where('keyword.projectId = :projectId', { projectId: id })
      .andWhere('keyword.deletedAt IS NULL')
      .getRawOne();

    // Get backlink stats
    const backlinkStats = await this.backlinkRepository
      .createQueryBuilder('backlink')
      .select('COUNT(*)', 'total')
      .addSelect('COUNT(DISTINCT backlink.sourceDomain)', 'referringDomains')
      .where('backlink.projectId = :projectId', { projectId: id })
      .andWhere('backlink.deletedAt IS NULL')
      .getRawOne();

    // Get recent crawl
    const recentCrawl = await this.crawlJobRepository.findOne({
      where: { projectId: id, deletedAt: null },
      order: { startedAt: 'DESC' },
    });

    // Get competitor count
    const competitorCount = await this.competitorRepository.count({
      where: { projectId: id, deletedAt: null },
    });

    return {
      project,
      stats: {
        totalKeywords: parseInt(keywordStats?.total || '0'),
        averagePosition: parseFloat(keywordStats?.avgPosition || '0'),
        totalBacklinks: parseInt(backlinkStats?.total || '0'),
        referringDomains: parseInt(backlinkStats?.referringDomains || '0'),
        totalPages: recentCrawl?.totalPages || 0,
        competitorCount,
      },
      recentCrawl,
      updatedAt: project.updatedAt,
    };
  }

  async getStats(id: string, tenantId: string, period: '7d' | '30d' | '90d'): Promise<any> {
    const project = await this.findOne(id, tenantId);

    const daysAgo = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    // Get ranking changes
    const rankingChanges = await this.keywordRepository
      .createQueryBuilder('keyword')
      .select('COUNT(CASE WHEN keyword.currentPosition < keyword.previousPosition THEN 1 END)', 'improved')
      .addSelect('COUNT(CASE WHEN keyword.currentPosition > keyword.previousPosition THEN 1 END)', 'declined')
      .addSelect('COUNT(CASE WHEN keyword.currentPosition = keyword.previousPosition THEN 1 END)', 'unchanged')
      .where('keyword.projectId = :projectId', { projectId: id })
      .andWhere('keyword.deletedAt IS NULL')
      .getRawOne();

    // Get backlink changes (simplified - would need historical tracking)
    const backlinkChanges = {
      gained: 0,
      lost: 0,
    };

    return {
      period,
      rankings: rankingChanges || { improved: 0, declined: 0, unchanged: 0 },
      backlinks: backlinkChanges,
      traffic: {
        organic: 0, // Would come from GA integration
        change: 0,
      },
      timeline: [], // Would be populated with daily data
    };
  }

  async getHealth(id: string, tenantId: string): Promise<any> {
    const project = await this.findOne(id, tenantId);

    // Get latest crawl
    const latestCrawl = await this.crawlJobRepository.findOne({
      where: { projectId: id, status: 'completed', deletedAt: null },
      order: { completedAt: 'DESC' },
    });

    if (!latestCrawl) {
      return {
        healthScore: 0,
        message: 'No crawl data available',
        categories: {},
      };
    }

    // Calculate health scores (simplified)
    const technicalScore = this.calculateTechnicalScore(latestCrawl);
    const contentScore = await this.calculateContentScore(id);
    const backlinkScore = await this.calculateBacklinkScore(id);
    const rankingScore = await this.calculateRankingScore(id);

    const overallScore = Math.round(
      (technicalScore + contentScore + backlinkScore + rankingScore) / 4
    );

    return {
      healthScore: overallScore,
      categories: {
        technical: { score: technicalScore, weight: 25 },
        content: { score: contentScore, weight: 25 },
        backlinks: { score: backlinkScore, weight: 25 },
        rankings: { score: rankingScore, weight: 25 },
      },
      lastChecked: latestCrawl.completedAt,
      recommendations: this.generateRecommendations(overallScore, {
        technicalScore,
        contentScore,
        backlinkScore,
        rankingScore,
      }),
    };
  }

  async getTopPages(id: string, tenantId: string, limit: number = 10): Promise<Page[]> {
    await this.findOne(id, tenantId);

    return await this.pageRepository.find({
      where: { projectId: id, deletedAt: null },
      order: { seoScore: 'DESC' },
      take: limit,
    });
  }

  async getIntegrations(id: string, tenantId: string): Promise<Integration[]> {
    await this.findOne(id, tenantId);

    return await this.integrationRepository.find({
      where: { projectId: id, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }

  async validateAccess(projectId: string, tenantId: string): Promise<boolean> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    return !!project;
  }

  // Private helper methods

  private isValidDomain(domain: string): boolean {
    // Remove protocol if present
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Basic domain validation
    const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i;
    return domainRegex.test(cleanDomain);
  }

  private calculateTechnicalScore(crawl: CrawlJob): number {
    if (!crawl.totalPages || crawl.totalPages === 0) return 0;

    const successRate = (crawl.successfulPages / crawl.totalPages) * 100;
    const errorRate = (crawl.failedPages / crawl.totalPages) * 100;

    let score = 100;
    score -= errorRate * 2; // Penalize errors heavily
    score = Math.max(0, Math.min(100, score));

    return Math.round(score);
  }

  private async calculateContentScore(projectId: string): Promise<number> {
    const pages = await this.pageRepository.find({
      where: { projectId, deletedAt: null },
      select: ['seoScore', 'contentScore'],
    });

    if (pages.length === 0) return 0;

    const avgScore = pages.reduce((sum, page) => {
      return sum + ((page.seoScore || 0) + (page.contentScore || 0)) / 2;
    }, 0) / pages.length;

    return Math.round(avgScore);
  }

  private async calculateBacklinkScore(projectId: string): Promise<number> {
    const backlinks = await this.backlinkRepository.find({
      where: { projectId, deletedAt: null, status: 'active' },
      select: ['domainRating', 'urlRating', 'dofollow'],
    });

    if (backlinks.length === 0) return 50; // Neutral score if no backlinks

    const avgDomainRating = backlinks.reduce((sum, bl) => sum + (bl.domainRating || 0), 0) / backlinks.length;
    const dofollowRatio = backlinks.filter(bl => bl.dofollow).length / backlinks.length;

    const score = (avgDomainRating * 0.7) + (dofollowRatio * 30);
    return Math.round(Math.min(100, score));
  }

  private async calculateRankingScore(projectId: string): Promise<number> {
    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
      select: ['currentPosition', 'searchVolume'],
    });

    if (keywords.length === 0) return 0;

    // Score based on position distribution
    const top3 = keywords.filter(k => k.currentPosition && k.currentPosition <= 3).length;
    const top10 = keywords.filter(k => k.currentPosition && k.currentPosition <= 10).length;
    const top20 = keywords.filter(k => k.currentPosition && k.currentPosition <= 20).length;

    const total = keywords.length;
    const score = ((top3 * 3) + (top10 * 2) + (top20 * 1)) / (total * 3) * 100;

    return Math.round(score);
  }

  private generateRecommendations(overallScore: number, scores: any): string[] {
    const recommendations: string[] = [];

    if (scores.technicalScore < 70) {
      recommendations.push('Fix technical SEO issues found in recent crawl');
    }

    if (scores.contentScore < 60) {
      recommendations.push('Improve content quality and optimization on key pages');
    }

    if (scores.backlinkScore < 50) {
      recommendations.push('Build more high-quality backlinks from authoritative domains');
    }

    if (scores.rankingScore < 40) {
      recommendations.push('Focus on improving rankings for target keywords');
    }

    if (overallScore < 50) {
      recommendations.push('Critical: Multiple areas need immediate attention');
    } else if (overallScore < 70) {
      recommendations.push('Good progress, but several areas can be improved');
    } else {
      recommendations.push('Excellent SEO health, maintain current efforts');
    }

    return recommendations;
  }
}
