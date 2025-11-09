import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
import { Backlink, BacklinkStatus, BacklinkType } from '../database/entities/Backlink.entity';
import { Project } from '../database/entities/Project.entity';

export interface AddBacklinkDto {
  projectId: string;
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  type?: BacklinkType;
  dofollow?: boolean;
  notes?: string;
}

export interface BacklinkFilters {
  projectId?: string;
  status?: BacklinkStatus;
  type?: BacklinkType;
  minDomainRating?: number;
  maxDomainRating?: number;
  dofollow?: boolean;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  sortBy?: 'firstSeenAt' | 'lastSeenAt' | 'domainRating' | 'urlRating';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

@Injectable()
export class BacklinkService {
  constructor(
    @InjectRepository(Backlink)
    private backlinkRepository: Repository<Backlink>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
  ) {}

  async add(tenantId: string, dto: AddBacklinkDto): Promise<Backlink> {
    // Verify project
    const project = await this.projectRepository.findOne({
      where: { id: dto.projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Extract domain from source URL
    const sourceDomain = this.extractDomain(dto.sourceUrl);

    // Check for duplicate
    const existing = await this.backlinkRepository.findOne({
      where: {
        projectId: dto.projectId,
        sourceUrl: dto.sourceUrl,
        targetUrl: dto.targetUrl,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new BadRequestException('Backlink already exists');
    }

    const backlink = this.backlinkRepository.create({
      ...dto,
      tenantId,
      sourceDomain,
      status: 'active',
      firstSeenAt: new Date(),
      lastSeenAt: new Date(),
    });

    return await this.backlinkRepository.save(backlink);
  }

  async findAll(tenantId: string, filters: BacklinkFilters): Promise<{ backlinks: Backlink[]; total: number }> {
    const {
      projectId,
      status,
      type,
      minDomainRating,
      maxDomainRating,
      dofollow,
      startDate,
      endDate,
      search,
      sortBy = 'lastSeenAt',
      sortOrder = 'desc',
      page = 1,
      limit = 50,
    } = filters;

    const queryBuilder = this.backlinkRepository.createQueryBuilder('backlink')
      .where('backlink.tenantId = :tenantId', { tenantId })
      .andWhere('backlink.deletedAt IS NULL');

    if (projectId) {
      queryBuilder.andWhere('backlink.projectId = :projectId', { projectId });
    }

    if (status) {
      queryBuilder.andWhere('backlink.status = :status', { status });
    }

    if (type) {
      queryBuilder.andWhere('backlink.type = :type', { type });
    }

    if (minDomainRating !== undefined) {
      queryBuilder.andWhere('backlink.domainRating >= :minDomainRating', { minDomainRating });
    }

    if (maxDomainRating !== undefined) {
      queryBuilder.andWhere('backlink.domainRating <= :maxDomainRating', { maxDomainRating });
    }

    if (dofollow !== undefined) {
      queryBuilder.andWhere('backlink.dofollow = :dofollow', { dofollow });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('backlink.firstSeenAt BETWEEN :startDate AND :endDate', { startDate, endDate });
    }

    if (search) {
      queryBuilder.andWhere(
        '(backlink.sourceUrl ILIKE :search OR backlink.sourceDomain ILIKE :search OR backlink.anchorText ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    const orderDirection = sortOrder.toUpperCase() as 'ASC' | 'DESC';
    queryBuilder.orderBy(`backlink.${sortBy}`, orderDirection);

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [backlinks, total] = await queryBuilder.getManyAndCount();
    return { backlinks, total };
  }

  async findOne(id: string, tenantId: string): Promise<Backlink> {
    const backlink = await this.backlinkRepository.findOne({
      where: { id, tenantId, deletedAt: null },
      relations: ['project'],
    });

    if (!backlink) {
      throw new NotFoundException('Backlink not found');
    }

    return backlink;
  }

  async update(id: string, tenantId: string, updates: Partial<AddBacklinkDto>): Promise<Backlink> {
    const backlink = await this.findOne(id, tenantId);
    Object.assign(backlink, updates);
    return await this.backlinkRepository.save(backlink);
  }

  async delete(id: string, tenantId: string): Promise<void> {
    const backlink = await this.findOne(id, tenantId);
    backlink.deletedAt = new Date();
    await this.backlinkRepository.save(backlink);
  }

  async getOverview(projectId: string, tenantId: string): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const stats = await this.backlinkRepository
      .createQueryBuilder('backlink')
      .select('COUNT(*)', 'total')
      .addSelect('COUNT(CASE WHEN backlink.status = \'active\' THEN 1 END)', 'active')
      .addSelect('COUNT(CASE WHEN backlink.status = \'lost\' THEN 1 END)', 'lost')
      .addSelect('COUNT(CASE WHEN backlink.dofollow = true THEN 1 END)', 'dofollow')
      .addSelect('COUNT(CASE WHEN backlink.dofollow = false THEN 1 END)', 'nofollow')
      .addSelect('COUNT(DISTINCT backlink.sourceDomain)', 'referringDomains')
      .addSelect('AVG(backlink.domainRating)', 'avgDomainRating')
      .addSelect('AVG(backlink.urlRating)', 'avgUrlRating')
      .where('backlink.projectId = :projectId', { projectId })
      .andWhere('backlink.deletedAt IS NULL')
      .getRawOne();

    // Get new backlinks (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const newBacklinks = await this.backlinkRepository.count({
      where: {
        projectId,
        firstSeenAt: Between(thirtyDaysAgo, new Date()),
        deletedAt: null,
      },
    });

    return {
      projectId,
      summary: {
        total: parseInt(stats?.total || '0'),
        active: parseInt(stats?.active || '0'),
        lost: parseInt(stats?.lost || '0'),
        new: newBacklinks,
        dofollow: parseInt(stats?.dofollow || '0'),
        nofollow: parseInt(stats?.nofollow || '0'),
      },
      metrics: {
        averageDomainRating: parseFloat(stats?.avgDomainRating || '0').toFixed(1),
        averageUrlRating: parseFloat(stats?.avgUrlRating || '0').toFixed(1),
        totalReferringDomains: parseInt(stats?.referringDomains || '0'),
      },
    };
  }

  async getGrowth(projectId: string, tenantId: string, period: '7d' | '30d' | '90d' | '1y' = '30d'): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const daysAgo = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    const gained = await this.backlinkRepository.count({
      where: {
        projectId,
        firstSeenAt: Between(startDate, new Date()),
        deletedAt: null,
      },
    });

    const lost = await this.backlinkRepository.count({
      where: {
        projectId,
        status: 'lost',
        lastSeenAt: Between(startDate, new Date()),
        deletedAt: null,
      },
    });

    return {
      projectId,
      period,
      gained,
      lost,
      netGrowth: gained - lost,
    };
  }

  async getQuality(projectId: string, tenantId: string): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const backlinks = await this.backlinkRepository.find({
      where: { projectId, status: 'active', deletedAt: null },
    });

    let highQuality = 0;
    let mediumQuality = 0;
    let lowQuality = 0;
    let toxic = 0;

    backlinks.forEach(backlink => {
      const dr = backlink.domainRating || 0;
      const spam = backlink.spamScore || 0;

      if (spam >= 50) {
        toxic++;
      } else if (dr >= 70) {
        highQuality++;
      } else if (dr >= 40) {
        mediumQuality++;
      } else {
        lowQuality++;
      }
    });

    const total = backlinks.length || 1;
    const qualityScore = Math.round(
      ((highQuality * 100) + (mediumQuality * 60) + (lowQuality * 30)) / total
    );

    return {
      projectId,
      qualityScore,
      distribution: {
        highQuality,
        mediumQuality,
        lowQuality,
        toxic,
      },
      issues: toxic > 0 ? [`${toxic} toxic backlinks detected`] : [],
      recommendations: this.generateQualityRecommendations(qualityScore, { highQuality, lowQuality, toxic }),
    };
  }

  async getToxicBacklinks(projectId: string, tenantId: string, minSpamScore: number = 50): Promise<Backlink[]> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return await this.backlinkRepository
      .createQueryBuilder('backlink')
      .where('backlink.projectId = :projectId', { projectId })
      .andWhere('backlink.spamScore >= :minSpamScore', { minSpamScore })
      .andWhere('backlink.deletedAt IS NULL')
      .orderBy('backlink.spamScore', 'DESC')
      .getMany();
  }

  async generateDisavowFile(projectId: string, tenantId: string): Promise<{ content: string; totalLinks: number; totalDomains: number }> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Get toxic backlinks
    const toxicBacklinks = await this.getToxicBacklinks(projectId, tenantId);

    const domains = new Set<string>();
    const urls: string[] = [];

    toxicBacklinks.forEach(backlink => {
      if (backlink.spamScore && backlink.spamScore >= 70) {
        // Disavow entire domain for very toxic links
        domains.add(backlink.sourceDomain);
      } else {
        // Disavow specific URLs
        urls.push(backlink.sourceUrl);
      }
    });

    // Generate disavow file content
    let content = '# Disavow file generated by SEO Intelligence Platform\n';
    content += `# Generated: ${new Date().toISOString()}\n\n`;

    domains.forEach(domain => {
      content += `domain:${domain}\n`;
    });

    if (domains.size > 0 && urls.length > 0) {
      content += '\n';
    }

    urls.forEach(url => {
      content += `${url}\n`;
    });

    return {
      content,
      totalLinks: urls.length,
      totalDomains: domains.size,
    };
  }

  async getReferringDomains(projectId: string, tenantId: string): Promise<any[]> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const result = await this.backlinkRepository
      .createQueryBuilder('backlink')
      .select('backlink.sourceDomain', 'domain')
      .addSelect('COUNT(*)', 'backlinks')
      .addSelect('AVG(backlink.domainRating)', 'avgDomainRating')
      .addSelect('MAX(backlink.firstSeenAt)', 'firstSeen')
      .where('backlink.projectId = :projectId', { projectId })
      .andWhere('backlink.deletedAt IS NULL')
      .groupBy('backlink.sourceDomain')
      .orderBy('COUNT(*)', 'DESC')
      .getRawMany();

    return result.map(r => ({
      domain: r.domain,
      backlinks: parseInt(r.backlinks),
      avgDomainRating: parseFloat(r.avgDomainRating || '0').toFixed(1),
      firstSeen: r.firstSeen,
    }));
  }

  async getAnchorTextDistribution(projectId: string, tenantId: string): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const backlinks = await this.backlinkRepository.find({
      where: { projectId, status: 'active', deletedAt: null },
    });

    const distribution: Record<string, number> = {};
    let exact = 0;
    let partial = 0;
    let branded = 0;
    let generic = 0;
    let naked = 0;

    const projectDomain = project.domain.toLowerCase();
    const brandName = projectDomain.split('.')[0];

    backlinks.forEach(backlink => {
      const anchor = backlink.anchorText.toLowerCase();

      // Count by anchor text
      distribution[anchor] = (distribution[anchor] || 0) + 1;

      // Classify anchor types
      if (anchor === projectDomain || anchor.includes(projectDomain)) {
        naked++;
      } else if (anchor.includes(brandName)) {
        branded++;
      } else if (anchor.match(/^(click here|read more|learn more|visit|website)$/i)) {
        generic++;
      } else {
        // This is simplified - would need keyword matching
        partial++;
      }
    });

    return {
      projectId,
      distribution: Object.entries(distribution)
        .map(([anchor, count]) => ({ anchor, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 50),
      types: {
        exact,
        partial,
        branded,
        generic,
        naked,
      },
    };
  }

  // Private helper methods

  private extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  private generateQualityRecommendations(score: number, distribution: any): string[] {
    const recommendations: string[] = [];

    if (distribution.toxic > 0) {
      recommendations.push('Disavow toxic backlinks immediately');
    }

    if (distribution.lowQuality > distribution.highQuality) {
      recommendations.push('Focus on acquiring high-quality backlinks from authoritative domains');
    }

    if (score < 50) {
      recommendations.push('Backlink profile needs significant improvement');
    } else if (score < 70) {
      recommendations.push('Good progress, continue building quality backlinks');
    } else {
      recommendations.push('Excellent backlink profile, maintain quality');
    }

    return recommendations;
  }
}
