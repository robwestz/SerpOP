import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Between, MoreThan, LessThan } from 'typeorm';
import { Ranking } from '../database/entities/ranking.entity';

@Injectable()
export class RankingRepository {
  constructor(
    @InjectRepository(Ranking)
    private readonly repository: Repository<Ranking>,
  ) {}

  async create(data: Partial<Ranking>): Promise<Ranking> {
    const ranking = this.repository.create(data);
    return await this.repository.save(ranking);
  }

  async bulkCreate(data: Partial<Ranking>[]): Promise<Ranking[]> {
    const rankings = this.repository.create(data);
    return await this.repository.save(rankings);
  }

  async findById(id: string): Promise<Ranking | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['keyword', 'project', 'tenant'],
    });
  }

  async findAll(
    projectId?: string,
    keywordId?: string,
    tenantId?: string,
  ): Promise<Ranking[]> {
    const where: FindOptionsWhere<Ranking> = { deletedAt: null };

    if (projectId) {
      where.projectId = projectId;
    }

    if (keywordId) {
      where.keywordId = keywordId;
    }

    if (tenantId) {
      where.tenantId = tenantId;
    }

    return await this.repository.find({
      where,
      relations: ['keyword', 'project'],
      order: { checkedAt: 'DESC' },
    });
  }

  async findByKeyword(keywordId: string, limit?: number): Promise<Ranking[]> {
    const query = this.repository.find({
      where: { keywordId, deletedAt: null },
      relations: ['keyword', 'project'],
      order: { checkedAt: 'DESC' },
    });

    if (limit) {
      return await this.repository.find({
        where: { keywordId, deletedAt: null },
        relations: ['keyword', 'project'],
        order: { checkedAt: 'DESC' },
        take: limit,
      });
    }

    return await query;
  }

  async findByProject(projectId: string, limit?: number): Promise<Ranking[]> {
    const queryBuilder = this.repository
      .createQueryBuilder('ranking')
      .leftJoinAndSelect('ranking.keyword', 'keyword')
      .leftJoinAndSelect('ranking.project', 'project')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.deletedAt IS NULL')
      .orderBy('ranking.checkedAt', 'DESC');

    if (limit) {
      queryBuilder.limit(limit);
    }

    return await queryBuilder.getMany();
  }

  async findByDateRange(
    projectId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Ranking[]> {
    return await this.repository.find({
      where: {
        projectId,
        checkedAt: Between(startDate, endDate),
        deletedAt: null,
      },
      relations: ['keyword', 'project'],
      order: { checkedAt: 'DESC' },
    });
  }

  async findLatestByKeyword(keywordId: string): Promise<Ranking | null> {
    return await this.repository.findOne({
      where: { keywordId, deletedAt: null },
      relations: ['keyword', 'project'],
      order: { checkedAt: 'DESC' },
    });
  }

  async findLatestByProject(projectId: string): Promise<Ranking[]> {
    // Get latest ranking for each keyword in project
    const rankings = await this.repository
      .createQueryBuilder('ranking')
      .leftJoinAndSelect('ranking.keyword', 'keyword')
      .leftJoinAndSelect('ranking.project', 'project')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.deletedAt IS NULL')
      .distinctOn(['ranking.keywordId'])
      .orderBy('ranking.keywordId')
      .addOrderBy('ranking.checkedAt', 'DESC')
      .getMany();

    return rankings;
  }

  async update(id: string, data: Partial<Ranking>): Promise<Ranking> {
    await this.repository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.update(id, { deletedAt: new Date() });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async getAveragePosition(projectId: string, period?: Date): Promise<number | null> {
    const queryBuilder = this.repository
      .createQueryBuilder('ranking')
      .select('AVG(ranking.position)', 'avgPosition')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.deletedAt IS NULL');

    if (period) {
      queryBuilder.andWhere('ranking.checkedAt >= :period', { period });
    }

    const result = await queryBuilder.getRawOne();
    return result?.avgPosition ? parseFloat(result.avgPosition) : null;
  }

  async getPositionDistribution(projectId: string): Promise<Record<string, number>> {
    const rankings = await this.findLatestByProject(projectId);

    const distribution = {
      top3: 0,
      top10: 0,
      top20: 0,
      top50: 0,
      top100: 0,
      beyond100: 0,
    };

    rankings.forEach(ranking => {
      const pos = ranking.position;
      if (pos <= 3) distribution.top3++;
      else if (pos <= 10) distribution.top10++;
      else if (pos <= 20) distribution.top20++;
      else if (pos <= 50) distribution.top50++;
      else if (pos <= 100) distribution.top100++;
      else distribution.beyond100++;
    });

    return distribution;
  }

  async getTrendingKeywords(
    projectId: string,
    days: number = 7,
  ): Promise<Array<{ keywordId: string; change: number }>> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const rankings = await this.repository
      .createQueryBuilder('ranking')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.checkedAt >= :startDate', { startDate })
      .andWhere('ranking.deletedAt IS NULL')
      .orderBy('ranking.checkedAt', 'ASC')
      .getMany();

    // Group by keyword and calculate change
    const keywordChanges = new Map<string, { first: number; last: number }>();

    rankings.forEach(ranking => {
      if (!keywordChanges.has(ranking.keywordId)) {
        keywordChanges.set(ranking.keywordId, {
          first: ranking.position,
          last: ranking.position,
        });
      } else {
        const current = keywordChanges.get(ranking.keywordId)!;
        current.last = ranking.position;
      }
    });

    const trends: Array<{ keywordId: string; change: number }> = [];
    keywordChanges.forEach((value, keywordId) => {
      const change = value.first - value.last; // Positive = improved
      trends.push({ keywordId, change });
    });

    return trends.sort((a, b) => b.change - a.change);
  }

  async getVolatilityScore(projectId: string, days: number = 30): Promise<number> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const rankings = await this.repository
      .createQueryBuilder('ranking')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.checkedAt >= :startDate', { startDate })
      .andWhere('ranking.deletedAt IS NULL')
      .orderBy('ranking.checkedAt', 'ASC')
      .getMany();

    if (rankings.length === 0) return 0;

    // Calculate position changes
    const keywordPositions = new Map<string, number[]>();

    rankings.forEach(ranking => {
      if (!keywordPositions.has(ranking.keywordId)) {
        keywordPositions.set(ranking.keywordId, []);
      }
      keywordPositions.get(ranking.keywordId)!.push(ranking.position);
    });

    // Calculate standard deviation for each keyword
    let totalVolatility = 0;
    let keywordCount = 0;

    keywordPositions.forEach(positions => {
      if (positions.length < 2) return;

      const mean = positions.reduce((a, b) => a + b, 0) / positions.length;
      const variance =
        positions.reduce((sum, pos) => sum + Math.pow(pos - mean, 2), 0) /
        positions.length;
      const stdDev = Math.sqrt(variance);

      totalVolatility += stdDev;
      keywordCount++;
    });

    return keywordCount > 0 ? totalVolatility / keywordCount : 0;
  }

  async getImprovedKeywords(
    projectId: string,
    days: number = 7,
  ): Promise<Ranking[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return await this.repository
      .createQueryBuilder('ranking')
      .leftJoinAndSelect('ranking.keyword', 'keyword')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.checkedAt >= :startDate', { startDate })
      .andWhere('ranking.positionChange > 0')
      .andWhere('ranking.deletedAt IS NULL')
      .orderBy('ranking.positionChange', 'DESC')
      .getMany();
  }

  async getDeclinedKeywords(
    projectId: string,
    days: number = 7,
  ): Promise<Ranking[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return await this.repository
      .createQueryBuilder('ranking')
      .leftJoinAndSelect('ranking.keyword', 'keyword')
      .where('ranking.projectId = :projectId', { projectId })
      .andWhere('ranking.checkedAt >= :startDate', { startDate })
      .andWhere('ranking.positionChange < 0')
      .andWhere('ranking.deletedAt IS NULL')
      .orderBy('ranking.positionChange', 'ASC')
      .getMany();
  }

  async getRankingHistory(
    keywordId: string,
    days: number = 30,
  ): Promise<Ranking[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return await this.repository.find({
      where: {
        keywordId,
        checkedAt: MoreThan(startDate),
        deletedAt: null,
      },
      relations: ['keyword'],
      order: { checkedAt: 'ASC' },
    });
  }

  async countByProject(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, deletedAt: null },
    });
  }

  async getVisibilityScore(projectId: string): Promise<number> {
    const latestRankings = await this.findLatestByProject(projectId);

    if (latestRankings.length === 0) return 0;

    // Calculate weighted score based on position
    let totalScore = 0;
    latestRankings.forEach(ranking => {
      const position = ranking.position;
      let score = 0;

      if (position === 1) score = 100;
      else if (position <= 3) score = 80;
      else if (position <= 10) score = 50;
      else if (position <= 20) score = 20;
      else if (position <= 50) score = 5;
      else score = 1;

      totalScore += score;
    });

    return Math.round(totalScore / latestRankings.length);
  }

  async getSerpFeatures(keywordId: string): Promise<string[]> {
    const latestRanking = await this.findLatestByKeyword(keywordId);
    return latestRanking?.serpFeatures || [];
  }
}
