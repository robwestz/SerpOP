import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, In, Between } from 'typeorm';
import { Keyword } from '../database/entities/keyword.entity';

@Injectable()
export class KeywordRepository {
  constructor(
    @InjectRepository(Keyword)
    private readonly repository: Repository<Keyword>,
  ) {}

  async create(data: Partial<Keyword>): Promise<Keyword> {
    const keyword = this.repository.create(data);
    return await this.repository.save(keyword);
  }

  async bulkCreate(data: Partial<Keyword>[]): Promise<Keyword[]> {
    const keywords = this.repository.create(data);
    return await this.repository.save(keywords);
  }

  async findById(id: string): Promise<Keyword | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant'],
    });
  }

  async findByIdWithRankings(id: string): Promise<Keyword | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant', 'rankings'],
    });
  }

  async findAll(
    projectId?: string,
    tenantId?: string,
    filters?: {
      minVolume?: number;
      maxVolume?: number;
      minDifficulty?: number;
      maxDifficulty?: number;
      tags?: string[];
      group?: string;
      intent?: string;
    },
  ): Promise<Keyword[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('keyword')
      .leftJoinAndSelect('keyword.project', 'project')
      .leftJoinAndSelect('keyword.tenant', 'tenant')
      .where('keyword.deletedAt IS NULL');

    if (projectId) {
      queryBuilder.andWhere('keyword.projectId = :projectId', { projectId });
    }

    if (tenantId) {
      queryBuilder.andWhere('keyword.tenantId = :tenantId', { tenantId });
    }

    if (filters?.minVolume !== undefined) {
      queryBuilder.andWhere('keyword.searchVolume >= :minVolume', {
        minVolume: filters.minVolume,
      });
    }

    if (filters?.maxVolume !== undefined) {
      queryBuilder.andWhere('keyword.searchVolume <= :maxVolume', {
        maxVolume: filters.maxVolume,
      });
    }

    if (filters?.minDifficulty !== undefined) {
      queryBuilder.andWhere('keyword.difficulty >= :minDifficulty', {
        minDifficulty: filters.minDifficulty,
      });
    }

    if (filters?.maxDifficulty !== undefined) {
      queryBuilder.andWhere('keyword.difficulty <= :maxDifficulty', {
        maxDifficulty: filters.maxDifficulty,
      });
    }

    if (filters?.intent) {
      queryBuilder.andWhere('keyword.intent = :intent', { intent: filters.intent });
    }

    if (filters?.group) {
      queryBuilder.andWhere('keyword.group = :group', { group: filters.group });
    }

    if (filters?.tags && filters.tags.length > 0) {
      queryBuilder.andWhere('keyword.tags && :tags', { tags: filters.tags });
    }

    return await queryBuilder.orderBy('keyword.searchVolume', 'DESC').getMany();
  }

  async findByProject(projectId: string): Promise<Keyword[]> {
    return await this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { searchVolume: 'DESC' },
    });
  }

  async findByTenant(tenantId: string): Promise<Keyword[]> {
    return await this.repository.find({
      where: { tenantId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByKeywordText(keyword: string, projectId: string): Promise<Keyword | null> {
    return await this.repository.findOne({
      where: { keyword, projectId },
      relations: ['project', 'tenant'],
    });
  }

  async update(id: string, data: Partial<Keyword>): Promise<Keyword> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async bulkDelete(ids: string[]): Promise<void> {
    await this.repository.update(
      { id: In(ids) },
      { deletedAt: new Date() },
    );
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async updatePosition(id: string, position: number, change: number): Promise<void> {
    await this.repository.update(id, {
      currentPosition: position,
      positionChange: change,
      lastCheckedAt: new Date(),
    });
  }

  async updateSearchVolume(id: string, volume: number): Promise<void> {
    await this.repository.update(id, { searchVolume: volume });
  }

  async updateDifficulty(id: string, difficulty: number): Promise<void> {
    await this.repository.update(id, { difficulty });
  }

  async updateIntent(id: string, intent: string): Promise<void> {
    await this.repository.update(id, { intent });
  }

  async addTags(id: string, tags: string[]): Promise<void> {
    const keyword = await this.findById(id);
    if (keyword) {
      const existingTags = keyword.tags || [];
      const newTags = [...new Set([...existingTags, ...tags])];
      await this.repository.update(id, { tags: newTags });
    }
  }

  async removeTags(id: string, tags: string[]): Promise<void> {
    const keyword = await this.findById(id);
    if (keyword) {
      const existingTags = keyword.tags || [];
      const newTags = existingTags.filter(tag => !tags.includes(tag));
      await this.repository.update(id, { tags: newTags });
    }
  }

  async setGroup(id: string, group: string): Promise<void> {
    await this.repository.update(id, { group });
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }

  async countByTenant(tenantId: string): Promise<number> {
    return await this.repository.count({
      where: { tenantId, deletedAt: null },
    });
  }

  async getTopKeywordsByVolume(projectId: string, limit: number = 10): Promise<Keyword[]> {
    return await this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project'],
      order: { searchVolume: 'DESC' },
      take: limit,
    });
  }

  async getTopKeywordsByPosition(projectId: string, limit: number = 10): Promise<Keyword[]> {
    return await this.repository
      .createQueryBuilder('keyword')
      .leftJoinAndSelect('keyword.project', 'project')
      .where('keyword.projectId = :projectId', { projectId })
      .andWhere('keyword.deletedAt IS NULL')
      .andWhere('keyword.currentPosition IS NOT NULL')
      .orderBy('keyword.currentPosition', 'ASC')
      .limit(limit)
      .getMany();
  }

  async getKeywordsByIntent(
    projectId: string,
    intent: string,
  ): Promise<Keyword[]> {
    return await this.repository.find({
      where: { projectId, intent, deletedAt: null },
      relations: ['project'],
      order: { searchVolume: 'DESC' },
    });
  }

  async getKeywordsByGroup(projectId: string, group: string): Promise<Keyword[]> {
    return await this.repository.find({
      where: { projectId, group, deletedAt: null },
      relations: ['project'],
      order: { searchVolume: 'DESC' },
    });
  }

  async getKeywordsByTags(projectId: string, tags: string[]): Promise<Keyword[]> {
    return await this.repository
      .createQueryBuilder('keyword')
      .leftJoinAndSelect('keyword.project', 'project')
      .where('keyword.projectId = :projectId', { projectId })
      .andWhere('keyword.deletedAt IS NULL')
      .andWhere('keyword.tags && :tags', { tags })
      .orderBy('keyword.searchVolume', 'DESC')
      .getMany();
  }

  async getKeywordsNeedingCheck(hoursThreshold: number = 24): Promise<Keyword[]> {
    const thresholdDate = new Date();
    thresholdDate.setHours(thresholdDate.getHours() - hoursThreshold);

    return await this.repository
      .createQueryBuilder('keyword')
      .leftJoinAndSelect('keyword.project', 'project')
      .where('keyword.deletedAt IS NULL')
      .andWhere(
        '(keyword.lastCheckedAt < :thresholdDate OR keyword.lastCheckedAt IS NULL)',
        { thresholdDate },
      )
      .getMany();
  }

  async getKeywordStats(projectId: string) {
    const keywords = await this.findByProject(projectId);

    const totalKeywords = keywords.length;
    const avgVolume =
      keywords.reduce((sum, kw) => sum + (kw.searchVolume || 0), 0) / totalKeywords || 0;
    const avgDifficulty =
      keywords.reduce((sum, kw) => sum + (kw.difficulty || 0), 0) / totalKeywords || 0;
    const avgPosition =
      keywords.filter(kw => kw.currentPosition).length > 0
        ? keywords
            .filter(kw => kw.currentPosition)
            .reduce((sum, kw) => sum + kw.currentPosition, 0) /
          keywords.filter(kw => kw.currentPosition).length
        : null;

    const intentDistribution = keywords.reduce((acc, kw) => {
      const intent = kw.intent || 'unknown';
      acc[intent] = (acc[intent] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalKeywords,
      avgVolume: Math.round(avgVolume),
      avgDifficulty: Math.round(avgDifficulty),
      avgPosition: avgPosition ? Math.round(avgPosition) : null,
      intentDistribution,
    };
  }

  async searchKeywords(searchTerm: string, projectId?: string): Promise<Keyword[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('keyword')
      .leftJoinAndSelect('keyword.project', 'project')
      .where('keyword.deletedAt IS NULL')
      .andWhere('keyword.keyword ILIKE :search', { search: `%${searchTerm}%` });

    if (projectId) {
      queryBuilder.andWhere('keyword.projectId = :projectId', { projectId });
    }

    return await queryBuilder.orderBy('keyword.searchVolume', 'DESC').getMany();
  }

  async exists(keyword: string, projectId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { keyword, projectId, deletedAt: null },
    });
    return count > 0;
  }

  async getOpportunities(
    projectId: string,
    minPosition: number = 11,
    maxPosition: number = 20,
  ): Promise<Keyword[]> {
    return await this.repository
      .createQueryBuilder('keyword')
      .leftJoinAndSelect('keyword.project', 'project')
      .where('keyword.projectId = :projectId', { projectId })
      .andWhere('keyword.deletedAt IS NULL')
      .andWhere('keyword.currentPosition BETWEEN :min AND :max', {
        min: minPosition,
        max: maxPosition,
      })
      .orderBy('keyword.searchVolume', 'DESC')
      .getMany();
  }
}
