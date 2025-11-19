import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { Competitor } from '../database/entities/competitor.entity';

@Injectable()
export class CompetitorRepository {
  constructor(
    @InjectRepository(Competitor)
    private readonly repository: Repository<Competitor>,
  ) {}

  async create(data: Partial<Competitor>): Promise<Competitor> {
    const competitor = this.repository.create(data);
    return await this.repository.save(competitor);
  }

  async bulkCreate(data: Partial<Competitor>[]): Promise<Competitor[]> {
    const competitors = this.repository.create(data);
    return await this.repository.save(competitors);
  }

  async findById(id: string): Promise<Competitor | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant'],
    });
  }

  async findAll(
    projectId?: string,
    tenantId?: string,
    status?: 'active' | 'inactive',
  ): Promise<Competitor[]> {
    const where: FindOptionsWhere<Competitor> = { deletedAt: null };

    if (projectId) {
      where.projectId = projectId;
    }

    if (tenantId) {
      where.tenantId = tenantId;
    }

    if (status) {
      where.status = status;
    }

    return await this.repository.find({
      where,
      relations: ['project', 'tenant'],
      order: { addedAt: 'DESC' },
    });
  }

  async findByProject(projectId: string): Promise<Competitor[]> {
    return await this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { addedAt: 'DESC' },
    });
  }

  async findActiveCompetitors(projectId: string): Promise<Competitor[]> {
    return await this.repository.find({
      where: { projectId, status: 'active', deletedAt: null },
      relations: ['project', 'tenant'],
      order: { addedAt: 'DESC' },
    });
  }

  async findByDomain(domain: string, projectId: string): Promise<Competitor | null> {
    return await this.repository.findOne({
      where: { domain, projectId },
      relations: ['project', 'tenant'],
    });
  }

  async update(id: string, data: Partial<Competitor>): Promise<Competitor> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async updateStatus(id: string, status: 'active' | 'inactive'): Promise<void> {
    await this.repository.update(id, { status });
  }

  async updateLastUpdate(id: string): Promise<void> {
    await this.repository.update(id, { lastUpdated: new Date() });
  }

  async updateMetrics(id: string, metrics: Record<string, any>): Promise<void> {
    await this.repository.update(id, { metrics });
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }

  async countActiveCompetitors(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, status: 'active', deletedAt: null },
    });
  }

  async exists(domain: string, projectId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { domain, projectId, deletedAt: null },
    });
    return count > 0;
  }

  async getCompetitorsByProject(projectId: string): Promise<Competitor[]> {
    return await this.repository.find({
      where: { projectId, status: 'active', deletedAt: null },
      relations: ['project'],
      order: { addedAt: 'DESC' },
    });
  }
}
