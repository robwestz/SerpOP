import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Between, LessThan, MoreThan } from 'typeorm';
import { Project } from '../database/entities/project.entity';

@Injectable()
export class ProjectRepository {
  constructor(
    @InjectRepository(Project)
    private readonly repository: Repository<Project>,
  ) {}

  async create(data: Partial<Project>): Promise<Project> {
    const project = this.repository.create(data);
    return await this.repository.save(project);
  }

  async findById(id: string): Promise<Project | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['tenant', 'createdBy'],
    });
  }

  async findByIdWithRelations(id: string): Promise<Project | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['tenant', 'createdBy', 'keywords', 'competitors'],
    });
  }

  async findAll(
    tenantId?: string,
    status?: 'active' | 'paused' | 'archived',
    search?: string,
  ): Promise<Project[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.tenant', 'tenant')
      .leftJoinAndSelect('project.createdBy', 'createdBy')
      .where('project.deletedAt IS NULL');

    if (tenantId) {
      queryBuilder.andWhere('project.tenantId = :tenantId', { tenantId });
    }

    if (status) {
      queryBuilder.andWhere('project.status = :status', { status });
    }

    if (search) {
      queryBuilder.andWhere(
        '(project.name ILIKE :search OR project.url ILIKE :search OR project.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    return await queryBuilder.orderBy('project.createdAt', 'DESC').getMany();
  }

  async findByTenant(tenantId: string): Promise<Project[]> {
    return await this.repository.find({
      where: { tenantId, deletedAt: null },
      relations: ['tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByTenantAndStatus(
    tenantId: string,
    status: 'active' | 'paused' | 'archived',
  ): Promise<Project[]> {
    return await this.repository.find({
      where: { tenantId, status, deletedAt: null },
      relations: ['tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByUrl(url: string): Promise<Project | null> {
    return await this.repository.findOne({
      where: { url },
      relations: ['tenant', 'createdBy'],
    });
  }

  async update(id: string, data: Partial<Project>): Promise<Project> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async updateStatus(
    id: string,
    status: 'active' | 'paused' | 'archived',
  ): Promise<void> {
    await this.repository.update(id, { status });
  }

  async updateLastCrawl(id: string): Promise<void> {
    await this.repository.update(id, { lastCrawledAt: new Date() });
  }

  async updateHealthScore(id: string, healthScore: number): Promise<void> {
    await this.repository.update(id, { healthScore });
  }

  async countByTenant(tenantId: string): Promise<number> {
    return await this.repository.count({
      where: { tenantId, deletedAt: null },
    });
  }

  async countByStatus(
    status: 'active' | 'paused' | 'archived',
    tenantId?: string,
  ): Promise<number> {
    const where: FindOptionsWhere<Project> = { status, deletedAt: null };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.count({ where });
  }

  async getProjectStats(projectId: string) {
    const project = await this.repository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.keywords', 'keywords')
      .leftJoinAndSelect('project.competitors', 'competitors')
      .where('project.id = :projectId', { projectId })
      .getOne();

    if (!project) {
      return null;
    }

    return {
      totalKeywords: project.keywords?.length || 0,
      totalCompetitors: project.competitors?.length || 0,
      healthScore: project.healthScore,
      lastCrawledAt: project.lastCrawledAt,
    };
  }

  async getProjectsNeedingCrawl(hoursThreshold: number = 24): Promise<Project[]> {
    const thresholdDate = new Date();
    thresholdDate.setHours(thresholdDate.getHours() - hoursThreshold);

    return await this.repository.find({
      where: [
        {
          status: 'active',
          lastCrawledAt: LessThan(thresholdDate),
          deletedAt: null,
        },
        {
          status: 'active',
          lastCrawledAt: null,
          deletedAt: null,
        },
      ],
      relations: ['tenant'],
    });
  }

  async getActiveProjects(tenantId?: string): Promise<Project[]> {
    const where: FindOptionsWhere<Project> = {
      status: 'active',
      deletedAt: null,
    };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.find({
      where,
      relations: ['tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async getProjectsByHealthScore(
    minScore: number,
    maxScore: number,
    tenantId?: string,
  ): Promise<Project[]> {
    const where: FindOptionsWhere<Project> = {
      healthScore: Between(minScore, maxScore),
      deletedAt: null,
    };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.find({
      where,
      relations: ['tenant', 'createdBy'],
      order: { healthScore: 'ASC' },
    });
  }

  async getRecentProjects(limit: number = 10, tenantId?: string): Promise<Project[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.tenant', 'tenant')
      .leftJoinAndSelect('project.createdBy', 'createdBy')
      .where('project.deletedAt IS NULL');

    if (tenantId) {
      queryBuilder.andWhere('project.tenantId = :tenantId', { tenantId });
    }

    return await queryBuilder
      .orderBy('project.createdAt', 'DESC')
      .limit(limit)
      .getMany();
  }

  async exists(url: string, tenantId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { url, tenantId, deletedAt: null },
    });
    return count > 0;
  }

  async searchProjects(searchTerm: string, tenantId?: string): Promise<Project[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.tenant', 'tenant')
      .leftJoinAndSelect('project.createdBy', 'createdBy')
      .where('project.deletedAt IS NULL')
      .andWhere(
        '(project.name ILIKE :search OR project.url ILIKE :search OR project.description ILIKE :search)',
        { search: `%${searchTerm}%` },
      );

    if (tenantId) {
      queryBuilder.andWhere('project.tenantId = :tenantId', { tenantId });
    }

    return await queryBuilder.orderBy('project.createdAt', 'DESC').getMany();
  }

  async updateConfig(id: string, config: Record<string, any>): Promise<void> {
    await this.repository.update(id, { config });
  }

  async incrementKeywordCount(id: string): Promise<void> {
    await this.repository.increment({ id }, 'keywordCount', 1);
  }

  async decrementKeywordCount(id: string): Promise<void> {
    await this.repository.decrement({ id }, 'keywordCount', 1);
  }
}
