import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, MoreThan, LessThan, Between } from 'typeorm';
import { Backlink } from '../database/entities/backlink.entity';

@Injectable()
export class BacklinkRepository {
  constructor(
    @InjectRepository(Backlink)
    private readonly repository: Repository<Backlink>,
  ) {}

  async create(data: Partial<Backlink>): Promise<Backlink> {
    const backlink = this.repository.create(data);
    return await this.repository.save(backlink);
  }

  async bulkCreate(data: Partial<Backlink>[]): Promise<Backlink[]> {
    const backlinks = this.repository.create(data);
    return await this.repository.save(backlinks);
  }

  async findById(id: string): Promise<Backlink | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant'],
    });
  }

  async findAll(
    projectId?: string,
    tenantId?: string,
    filters?: {
      linkType?: 'dofollow' | 'nofollow';
      isActive?: boolean;
      isToxic?: boolean;
      minDA?: number;
      maxSpamScore?: number;
      sourceDomain?: string;
    },
  ): Promise<Backlink[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('backlink')
      .leftJoinAndSelect('backlink.project', 'project')
      .leftJoinAndSelect('backlink.tenant', 'tenant')
      .where('backlink.deletedAt IS NULL');

    if (projectId) {
      queryBuilder.andWhere('backlink.projectId = :projectId', { projectId });
    }

    if (tenantId) {
      queryBuilder.andWhere('backlink.tenantId = :tenantId', { tenantId });
    }

    if (filters?.linkType) {
      queryBuilder.andWhere('backlink.linkType = :linkType', {
        linkType: filters.linkType,
      });
    }

    if (filters?.isActive !== undefined) {
      queryBuilder.andWhere('backlink.isActive = :isActive', {
        isActive: filters.isActive,
      });
    }

    if (filters?.isToxic !== undefined) {
      queryBuilder.andWhere('backlink.isToxic = :isToxic', {
        isToxic: filters.isToxic,
      });
    }

    if (filters?.minDA !== undefined) {
      queryBuilder.andWhere('backlink.domainAuthority >= :minDA', {
        minDA: filters.minDA,
      });
    }

    if (filters?.maxSpamScore !== undefined) {
      queryBuilder.andWhere('backlink.spamScore <= :maxSpamScore', {
        maxSpamScore: filters.maxSpamScore,
      });
    }

    if (filters?.sourceDomain) {
      queryBuilder.andWhere('backlink.sourceDomain = :sourceDomain', {
        sourceDomain: filters.sourceDomain,
      });
    }

    return await queryBuilder.orderBy('backlink.domainAuthority', 'DESC').getMany();
  }

  async findByProject(projectId: string): Promise<Backlink[]> {
    return await this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { domainAuthority: 'DESC' },
    });
  }

  async findByTenant(tenantId: string): Promise<Backlink[]> {
    return await this.repository.find({
      where: { tenantId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { createdAt: 'DESC' },
    });
  }

  async findBySourceUrl(sourceUrl: string, projectId: string): Promise<Backlink | null> {
    return await this.repository.findOne({
      where: { sourceUrl, projectId },
      relations: ['project'],
    });
  }

  async findActiveBacklinks(projectId: string): Promise<Backlink[]> {
    return await this.repository.find({
      where: { projectId, isActive: true, deletedAt: null },
      relations: ['project'],
      order: { domainAuthority: 'DESC' },
    });
  }

  async findLostBacklinks(projectId: string, days?: number): Promise<Backlink[]> {
    const where: FindOptionsWhere<Backlink> = {
      projectId,
      isActive: false,
      deletedAt: null,
    };

    if (days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      where.lastSeen = MoreThan(startDate);
    }

    return await this.repository.find({
      where,
      relations: ['project'],
      order: { lastSeen: 'DESC' },
    });
  }

  async findNewBacklinks(projectId: string, days: number = 7): Promise<Backlink[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return await this.repository.find({
      where: {
        projectId,
        firstSeen: MoreThan(startDate),
        deletedAt: null,
      },
      relations: ['project'],
      order: { firstSeen: 'DESC' },
    });
  }

  async findToxicBacklinks(projectId: string): Promise<Backlink[]> {
    return await this.repository.find({
      where: { projectId, isToxic: true, deletedAt: null },
      relations: ['project'],
      order: { spamScore: 'DESC' },
    });
  }

  async findByLinkType(
    projectId: string,
    linkType: 'dofollow' | 'nofollow',
  ): Promise<Backlink[]> {
    return await this.repository.find({
      where: { projectId, linkType, deletedAt: null },
      relations: ['project'],
      order: { domainAuthority: 'DESC' },
    });
  }

  async findTopBacklinks(projectId: string, limit: number = 10): Promise<Backlink[]> {
    return await this.repository.find({
      where: { projectId, isActive: true, deletedAt: null },
      relations: ['project'],
      order: { domainAuthority: 'DESC' },
      take: limit,
    });
  }

  async update(id: string, data: Partial<Backlink>): Promise<Backlink> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async updateStatus(id: string, isActive: boolean): Promise<void> {
    const updateData: Partial<Backlink> = { isActive };
    if (!isActive) {
      updateData.lastSeen = new Date();
    }
    await this.repository.update(id, updateData);
  }

  async markAsToxic(id: string): Promise<void> {
    await this.repository.update(id, { isToxic: true });
  }

  async markAsSafe(id: string): Promise<void> {
    await this.repository.update(id, { isToxic: false });
  }

  async updateMetrics(
    id: string,
    metrics: {
      domainAuthority?: number;
      pageAuthority?: number;
      spamScore?: number;
    },
  ): Promise<void> {
    await this.repository.update(id, metrics);
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }

  async countActiveBacklinks(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, isActive: true, deletedAt: null },
    });
  }

  async countByLinkType(
    projectId: string,
    linkType: 'dofollow' | 'nofollow',
  ): Promise<number> {
    return await this.repository.count({
      where: { projectId, linkType, isActive: true, deletedAt: null },
    });
  }

  async countToxicBacklinks(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, isToxic: true, deletedAt: null },
    });
  }

  async getBacklinkStats(projectId: string) {
    const backlinks = await this.findByProject(projectId);

    const total = backlinks.length;
    const active = backlinks.filter(bl => bl.isActive).length;
    const dofollow = backlinks.filter(
      bl => bl.linkType === 'dofollow' && bl.isActive,
    ).length;
    const nofollow = backlinks.filter(
      bl => bl.linkType === 'nofollow' && bl.isActive,
    ).length;
    const toxic = backlinks.filter(bl => bl.isToxic).length;

    const avgDA =
      active > 0
        ? backlinks
            .filter(bl => bl.isActive)
            .reduce((sum, bl) => sum + bl.domainAuthority, 0) / active
        : 0;

    const avgSpamScore =
      active > 0
        ? backlinks
            .filter(bl => bl.isActive)
            .reduce((sum, bl) => sum + bl.spamScore, 0) / active
        : 0;

    // Count unique referring domains
    const uniqueDomains = new Set(
      backlinks.filter(bl => bl.isActive).map(bl => bl.sourceDomain),
    );

    return {
      total,
      active,
      lost: total - active,
      dofollow,
      nofollow,
      toxic,
      avgDomainAuthority: Math.round(avgDA),
      avgSpamScore: Math.round(avgSpamScore),
      referringDomains: uniqueDomains.size,
    };
  }

  async getAnchorTextDistribution(
    projectId: string,
  ): Promise<Array<{ text: string; count: number }>> {
    const backlinks = await this.repository.find({
      where: { projectId, isActive: true, deletedAt: null },
    });

    const distribution = new Map<string, number>();

    backlinks.forEach(bl => {
      const anchor = bl.anchorText || 'No anchor';
      distribution.set(anchor, (distribution.get(anchor) || 0) + 1);
    });

    return Array.from(distribution.entries())
      .map(([text, count]) => ({ text, count }))
      .sort((a, b) => b.count - a.count);
  }

  async getReferringDomains(
    projectId: string,
  ): Promise<Array<{ domain: string; backlinks: number; avgDA: number }>> {
    const backlinks = await this.repository.find({
      where: { projectId, isActive: true, deletedAt: null },
    });

    const domains = new Map<
      string,
      { count: number; totalDA: number; domainAuthority: number }
    >();

    backlinks.forEach(bl => {
      if (!domains.has(bl.sourceDomain)) {
        domains.set(bl.sourceDomain, {
          count: 0,
          totalDA: 0,
          domainAuthority: bl.domainAuthority,
        });
      }
      const current = domains.get(bl.sourceDomain)!;
      current.count++;
      current.totalDA += bl.domainAuthority;
    });

    return Array.from(domains.entries())
      .map(([domain, data]) => ({
        domain,
        backlinks: data.count,
        avgDA: Math.round(data.totalDA / data.count),
      }))
      .sort((a, b) => b.backlinks - a.backlinks);
  }

  async exists(sourceUrl: string, projectId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { sourceUrl, projectId, deletedAt: null },
    });
    return count > 0;
  }

  async getBacklinksNeedingCheck(hoursThreshold: number = 24): Promise<Backlink[]> {
    const thresholdDate = new Date();
    thresholdDate.setHours(thresholdDate.getHours() - hoursThreshold);

    return await this.repository
      .createQueryBuilder('backlink')
      .leftJoinAndSelect('backlink.project', 'project')
      .where('backlink.isActive = true')
      .andWhere('backlink.deletedAt IS NULL')
      .andWhere(
        '(backlink.lastSeen < :thresholdDate OR backlink.lastSeen IS NULL)',
        { thresholdDate },
      )
      .getMany();
  }
}
