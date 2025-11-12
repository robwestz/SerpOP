import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Between, MoreThan } from 'typeorm';
import { Analytics } from '../database/entities/analytics.entity';

@Injectable()
export class AnalyticsRepository {
  constructor(
    @InjectRepository(Analytics)
    private readonly repository: Repository<Analytics>,
  ) {}

  async create(data: Partial<Analytics>): Promise<Analytics> {
    const analytics = this.repository.create(data);
    return await this.repository.save(analytics);
  }

  async bulkCreate(data: Partial<Analytics>[]): Promise<Analytics[]> {
    const analytics = this.repository.create(data);
    return await this.repository.save(analytics);
  }

  async findById(id: string): Promise<Analytics | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project', 'tenant'],
    });
  }

  async findAll(
    projectId?: string,
    tenantId?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<Analytics[]> {
    const where: FindOptionsWhere<Analytics> = { deletedAt: null };

    if (projectId) {
      where.projectId = projectId;
    }

    if (tenantId) {
      where.tenantId = tenantId;
    }

    if (startDate && endDate) {
      where.date = Between(startDate, endDate);
    }

    return await this.repository.find({
      where,
      relations: ['project', 'tenant'],
      order: { date: 'DESC' },
    });
  }

  async findByProject(projectId: string, limit?: number): Promise<Analytics[]> {
    const query = this.repository.find({
      where: { projectId, deletedAt: null },
      relations: ['project', 'tenant'],
      order: { date: 'DESC' },
    });

    if (limit) {
      return await this.repository.find({
        where: { projectId, deletedAt: null },
        relations: ['project', 'tenant'],
        order: { date: 'DESC' },
        take: limit,
      });
    }

    return await query;
  }

  async findByDateRange(
    projectId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Analytics[]> {
    return await this.repository.find({
      where: {
        projectId,
        date: Between(startDate, endDate),
        deletedAt: null,
      },
      relations: ['project'],
      order: { date: 'ASC' },
    });
  }

  async findByDate(projectId: string, date: Date): Promise<Analytics | null> {
    return await this.repository.findOne({
      where: { projectId, date },
      relations: ['project'],
    });
  }

  async findLatest(projectId: string): Promise<Analytics | null> {
    return await this.repository.findOne({
      where: { projectId, deletedAt: null },
      relations: ['project'],
      order: { date: 'DESC' },
    });
  }

  async update(id: string, data: Partial<Analytics>): Promise<Analytics> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async getTotalTraffic(projectId: string, days: number = 30): Promise<number> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await this.repository
      .createQueryBuilder('analytics')
      .select('SUM(analytics.sessions)', 'total')
      .where('analytics.projectId = :projectId', { projectId })
      .andWhere('analytics.date >= :startDate', { startDate })
      .andWhere('analytics.deletedAt IS NULL')
      .getRawOne();

    return result?.total ? parseInt(result.total) : 0;
  }

  async getAverageMetrics(projectId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await this.repository
      .createQueryBuilder('analytics')
      .select('AVG(analytics.sessions)', 'avgSessions')
      .addSelect('AVG(analytics.pageviews)', 'avgPageviews')
      .addSelect('AVG(analytics.bounceRate)', 'avgBounceRate')
      .addSelect('AVG(analytics.avgSessionDuration)', 'avgDuration')
      .where('analytics.projectId = :projectId', { projectId })
      .andWhere('analytics.date >= :startDate', { startDate })
      .andWhere('analytics.deletedAt IS NULL')
      .getRawOne();

    return {
      sessions: result?.avgSessions ? parseFloat(result.avgSessions) : 0,
      pageviews: result?.avgPageviews ? parseFloat(result.avgPageviews) : 0,
      bounceRate: result?.avgBounceRate ? parseFloat(result.avgBounceRate) : 0,
      avgSessionDuration: result?.avgDuration ? parseFloat(result.avgDuration) : 0,
    };
  }

  async getTrafficTrend(
    projectId: string,
    days: number = 30,
  ): Promise<Array<{ date: Date; sessions: number }>> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const data = await this.repository.find({
      where: {
        projectId,
        date: MoreThan(startDate),
        deletedAt: null,
      },
      order: { date: 'ASC' },
    });

    return data.map(item => ({
      date: item.date,
      sessions: item.sessions,
    }));
  }

  async getConversionRate(projectId: string, days: number = 30): Promise<number> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await this.repository
      .createQueryBuilder('analytics')
      .select('SUM(analytics.conversions)', 'totalConversions')
      .addSelect('SUM(analytics.sessions)', 'totalSessions')
      .where('analytics.projectId = :projectId', { projectId })
      .andWhere('analytics.date >= :startDate', { startDate })
      .andWhere('analytics.deletedAt IS NULL')
      .getRawOne();

    const conversions = result?.totalConversions
      ? parseInt(result.totalConversions)
      : 0;
    const sessions = result?.totalSessions ? parseInt(result.totalSessions) : 0;

    return sessions > 0 ? (conversions / sessions) * 100 : 0;
  }

  async getTopPages(
    projectId: string,
    days: number = 30,
    limit: number = 10,
  ): Promise<Array<{ page: string; pageviews: number }>> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const data = await this.repository.find({
      where: {
        projectId,
        date: MoreThan(startDate),
        deletedAt: null,
      },
    });

    // Aggregate page data
    const pageMap = new Map<string, number>();

    data.forEach(item => {
      if (item.topPages) {
        item.topPages.forEach((page: any) => {
          const current = pageMap.get(page.path) || 0;
          pageMap.set(page.path, current + page.pageviews);
        });
      }
    });

    return Array.from(pageMap.entries())
      .map(([page, pageviews]) => ({ page, pageviews }))
      .sort((a, b) => b.pageviews - a.pageviews)
      .slice(0, limit);
  }

  async exists(projectId: string, date: Date): Promise<boolean> {
    const count = await this.repository.count({
      where: { projectId, date, deletedAt: null },
    });
    return count > 0;
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }
}
