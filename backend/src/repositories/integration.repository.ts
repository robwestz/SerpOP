import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { Integration } from '../database/entities/integration.entity';

@Injectable()
export class IntegrationRepository {
  constructor(
    @InjectRepository(Integration)
    private readonly repository: Repository<Integration>,
  ) {}

  async create(data: Partial<Integration>): Promise<Integration> {
    const integration = this.repository.create(data);
    return await this.repository.save(integration);
  }

  async findById(id: string): Promise<Integration | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant'],
    });
  }

  async findAll(
    projectId?: string,
    tenantId?: string,
    provider?: 'gsc' | 'ga' | 'ahrefs' | 'semrush' | 'moz',
    status?: 'active' | 'inactive' | 'error',
  ): Promise<Integration[]> {
    const where: FindOptionsWhere<Integration> = { deletedAt: null };

    if (projectId) {
      where.projectId = projectId;
    }

    if (tenantId) {
      where.tenantId = tenantId;
    }

    if (provider) {
      where.provider = provider;
    }

    if (status) {
      where.status = status;
    }

    return await this.repository.find({
      where,
      relations: ['project', 'tenant'],
      order: { connectedAt: 'DESC' },
    });
  }

  async findByProject(projectId: string): Promise<Integration[]> {
    return await this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { connectedAt: 'DESC' },
    });
  }

  async findActiveIntegrations(projectId: string): Promise<Integration[]> {
    return await this.repository.find({
      where: { projectId, status: 'active', deletedAt: null },
      relations: ['project', 'tenant'],
      order: { connectedAt: 'DESC' },
    });
  }

  async findByProvider(
    provider: 'gsc' | 'ga' | 'ahrefs' | 'semrush' | 'moz',
    projectId?: string,
  ): Promise<Integration[]> {
    const where: FindOptionsWhere<Integration> = {
      provider,
      deletedAt: null,
    };

    if (projectId) {
      where.projectId = projectId;
    }

    return await this.repository.find({
      where,
      relations: ['project', 'tenant'],
      order: { connectedAt: 'DESC' },
    });
  }

  async findByProjectAndProvider(
    projectId: string,
    provider: 'gsc' | 'ga' | 'ahrefs' | 'semrush' | 'moz',
  ): Promise<Integration | null> {
    return await this.repository.findOne({
      where: { projectId, provider, deletedAt: null },
      relations: ['project', 'tenant'],
    });
  }

  async update(id: string, data: Partial<Integration>): Promise<Integration> {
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
    status: 'active' | 'inactive' | 'error',
  ): Promise<void> {
    await this.repository.update(id, { status });
  }

  async updateLastSync(id: string): Promise<void> {
    await this.repository.update(id, { lastSyncedAt: new Date() });
  }

  async updateConfig(id: string, config: Record<string, any>): Promise<void> {
    await this.repository.update(id, { config });
  }

  async setError(id: string, error: string): Promise<void> {
    await this.repository.update(id, {
      status: 'error',
      lastError: error,
    });
  }

  async clearError(id: string): Promise<void> {
    await this.repository.update(id, {
      status: 'active',
      lastError: null,
    });
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }

  async countActiveIntegrations(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, status: 'active', deletedAt: null },
    });
  }

  async countByProvider(
    provider: 'gsc' | 'ga' | 'ahrefs' | 'semrush' | 'moz',
    tenantId?: string,
  ): Promise<number> {
    const where: FindOptionsWhere<Integration> = {
      provider,
      status: 'active',
      deletedAt: null,
    };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.count({ where });
  }

  async exists(
    projectId: string,
    provider: 'gsc' | 'ga' | 'ahrefs' | 'semrush' | 'moz',
  ): Promise<boolean> {
    const count = await this.repository.count({
      where: { projectId, provider, deletedAt: null },
    });
    return count > 0;
  }

  async getIntegrationStats(projectId: string) {
    const integrations = await this.findByProject(projectId);

    return {
      total: integrations.length,
      active: integrations.filter(i => i.status === 'active').length,
      inactive: integrations.filter(i => i.status === 'inactive').length,
      error: integrations.filter(i => i.status === 'error').length,
      byProvider: {
        gsc: integrations.filter(i => i.provider === 'gsc').length,
        ga: integrations.filter(i => i.provider === 'ga').length,
        ahrefs: integrations.filter(i => i.provider === 'ahrefs').length,
        semrush: integrations.filter(i => i.provider === 'semrush').length,
        moz: integrations.filter(i => i.provider === 'moz').length,
      },
    };
  }
}
