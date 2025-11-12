import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { Report } from '../database/entities/report.entity';

@Injectable()
export class ReportRepository {
  constructor(
    @InjectRepository(Report)
    private readonly repository: Repository<Report>,
  ) {}

  async create(data: Partial<Report>): Promise<Report> {
    const report = this.repository.create(data);
    return await this.repository.save(report);
  }

  async findById(id: string): Promise<Report | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant', 'createdBy'],
    });
  }

  async findAll(
    projectId?: string,
    tenantId?: string,
    status?: 'draft' | 'generating' | 'ready' | 'failed',
  ): Promise<Report[]> {
    const where: FindOptionsWhere<Report> = { deletedAt: null };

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
      relations: ['project', 'tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByProject(projectId: string): Promise<Report[]> {
    return await this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project', 'tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByTenant(tenantId: string): Promise<Report[]> {
    return await this.repository.find({
      where: { tenantId, deletedAt: null },
      relations: ['project', 'tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByStatus(
    status: 'draft' | 'generating' | 'ready' | 'failed',
    tenantId?: string,
  ): Promise<Report[]> {
    const where: FindOptionsWhere<Report> = { status, deletedAt: null };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.find({
      where,
      relations: ['project', 'tenant', 'createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async findScheduled(projectId?: string): Promise<Report[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.project', 'project')
      .leftJoinAndSelect('report.tenant', 'tenant')
      .leftJoinAndSelect('report.createdBy', 'createdBy')
      .where('report.deletedAt IS NULL')
      .andWhere("report.schedule->>'isActive' = 'true'");

    if (projectId) {
      queryBuilder.andWhere('report.projectId = :projectId', { projectId });
    }

    return await queryBuilder.orderBy('report.createdAt', 'DESC').getMany();
  }

  async update(id: string, data: Partial<Report>): Promise<Report> {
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
    status: 'draft' | 'generating' | 'ready' | 'failed',
  ): Promise<void> {
    const updateData: Partial<Report> = { status };

    if (status === 'ready') {
      updateData.generatedAt = new Date();
    }

    await this.repository.update(id, updateData);
  }

  async setFileUrl(id: string, fileUrl: string): Promise<void> {
    await this.repository.update(id, {
      fileUrl,
      status: 'ready',
      generatedAt: new Date(),
    });
  }

  async updateSchedule(id: string, schedule: any): Promise<void> {
    await this.repository.update(id, { schedule });
  }

  async cancelSchedule(id: string): Promise<void> {
    const report = await this.findById(id);
    if (report && report.schedule) {
      const updatedSchedule = { ...report.schedule, isActive: false };
      await this.repository.update(id, { schedule: updatedSchedule });
    }
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }

  async countByStatus(
    status: 'draft' | 'generating' | 'ready' | 'failed',
    tenantId?: string,
  ): Promise<number> {
    const where: FindOptionsWhere<Report> = { status, deletedAt: null };

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.count({ where });
  }

  async getRecentReports(limit: number = 10, tenantId?: string): Promise<Report[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.project', 'project')
      .leftJoinAndSelect('report.tenant', 'tenant')
      .leftJoinAndSelect('report.createdBy', 'createdBy')
      .where('report.deletedAt IS NULL')
      .andWhere('report.status = :status', { status: 'ready' });

    if (tenantId) {
      queryBuilder.andWhere('report.tenantId = :tenantId', { tenantId });
    }

    return await queryBuilder
      .orderBy('report.generatedAt', 'DESC')
      .limit(limit)
      .getMany();
  }

  async duplicate(id: string, userId: string): Promise<Report> {
    const original = await this.findById(id);
    if (!original) {
      throw new Error('Report not found');
    }

    const duplicateData: Partial<Report> = {
      projectId: original.projectId,
      tenantId: original.tenantId,
      name: `${original.name} (Copy)`,
      description: original.description,
      templateId: original.templateId,
      config: original.config,
      status: 'draft',
      createdById: userId,
    };

    return await this.create(duplicateData);
  }

  async exists(name: string, projectId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: { name, projectId, deletedAt: null },
    });
    return count > 0;
  }
}
