import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { KeywordRanking, SearchEngine, DeviceType } from '../database/entities/KeywordRanking.entity';
import { Keyword } from '../database/entities/Keyword.entity';
import { Project } from '../database/entities/Project.entity';

export interface RankingCheckDto {
  keywordIds: string[];
  searchEngine?: SearchEngine;
  deviceType?: DeviceType;
  location?: string;
  priority?: 'low' | 'normal' | 'high';
}

export interface RankingFilters {
  projectId?: string;
  keywordId?: string;
  searchEngine?: SearchEngine;
  deviceType?: DeviceType;
  location?: string;
  startDate?: Date;
  endDate?: Date;
  minPosition?: number;
  maxPosition?: number;
}

export interface RankingTrends {
  improved: number;
  declined: number;
  unchanged: number;
  newRankings: number;
  lostRankings: number;
  averagePosition: number;
  medianPosition: number;
}

@Injectable()
export class RankingService {
  constructor(
    @InjectRepository(KeywordRanking)
    private rankingRepository: Repository<KeywordRanking>,
    @InjectRepository(Keyword)
    private keywordRepository: Repository<Keyword>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
  ) {}

  async checkRankings(tenantId: string, dto: RankingCheckDto): Promise<{ jobIds: string[]; queued: number }> {
    // Verify keywords belong to tenant
    const keywords = await this.keywordRepository.find({
      where: { id: In(dto.keywordIds), tenantId, deletedAt: null },
      relations: ['project'],
    });

    if (keywords.length === 0) {
      throw new NotFoundException('No valid keywords found');
    }

    // In real implementation, this would queue jobs to background workers
    // For now, simulate job IDs
    const jobIds = keywords.map(k => `ranking-check-${k.id}-${Date.now()}`);

    return {
      jobIds,
      queued: keywords.length,
    };
  }

  async recordRanking(
    keywordId: string,
    position: number,
    url: string,
    searchEngine: SearchEngine = 'google',
    deviceType: DeviceType = 'desktop',
    location: string = 'US',
    serpData?: any
  ): Promise<KeywordRanking> {
    const keyword = await this.keywordRepository.findOne({
      where: { id: keywordId, deletedAt: null },
    });

    if (!keyword) {
      throw new NotFoundException('Keyword not found');
    }

    // Create ranking record
    const ranking = this.rankingRepository.create({
      keywordId,
      position,
      url,
      searchEngine,
      deviceType,
      location,
      serpFeatures: serpData?.features || [],
      competitorPositions: serpData?.competitors || {},
      checkedAt: new Date(),
    });

    await this.rankingRepository.save(ranking);

    // Update keyword's current position
    keyword.previousPosition = keyword.currentPosition;
    keyword.currentPosition = position;
    keyword.lastCheckedAt = new Date();
    await this.keywordRepository.save(keyword);

    return ranking;
  }

  async getRankings(tenantId: string, filters: RankingFilters): Promise<{ rankings: KeywordRanking[]; total: number }> {
    const queryBuilder = this.rankingRepository.createQueryBuilder('ranking')
      .leftJoinAndSelect('ranking.keyword', 'keyword')
      .where('keyword.tenantId = :tenantId', { tenantId });

    if (filters.projectId) {
      queryBuilder.andWhere('keyword.projectId = :projectId', { projectId: filters.projectId });
    }

    if (filters.keywordId) {
      queryBuilder.andWhere('ranking.keywordId = :keywordId', { keywordId: filters.keywordId });
    }

    if (filters.searchEngine) {
      queryBuilder.andWhere('ranking.searchEngine = :searchEngine', { searchEngine: filters.searchEngine });
    }

    if (filters.deviceType) {
      queryBuilder.andWhere('ranking.deviceType = :deviceType', { deviceType: filters.deviceType });
    }

    if (filters.location) {
      queryBuilder.andWhere('ranking.location = :location', { location: filters.location });
    }

    if (filters.startDate && filters.endDate) {
      queryBuilder.andWhere('ranking.checkedAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    if (filters.minPosition !== undefined) {
      queryBuilder.andWhere('ranking.position >= :minPosition', { minPosition: filters.minPosition });
    }

    if (filters.maxPosition !== undefined) {
      queryBuilder.andWhere('ranking.position <= :maxPosition', { maxPosition: filters.maxPosition });
    }

    queryBuilder.orderBy('ranking.checkedAt', 'DESC');

    const [rankings, total] = await queryBuilder.getManyAndCount();
    return { rankings, total };
  }

  async getTrends(projectId: string, tenantId: string, period: '7d' | '30d' | '90d'): Promise<RankingTrends> {
    // Verify project
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const daysAgo = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    // Get all keywords for project
    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
    });

    let improved = 0;
    let declined = 0;
    let unchanged = 0;
    let newRankings = 0;
    let lostRankings = 0;
    const positions: number[] = [];

    keywords.forEach(keyword => {
      if (keyword.currentPosition && keyword.previousPosition) {
        if (keyword.currentPosition < keyword.previousPosition) {
          improved++;
        } else if (keyword.currentPosition > keyword.previousPosition) {
          declined++;
        } else {
          unchanged++;
        }
      } else if (keyword.currentPosition && !keyword.previousPosition) {
        newRankings++;
      } else if (!keyword.currentPosition && keyword.previousPosition) {
        lostRankings++;
      }

      if (keyword.currentPosition) {
        positions.push(keyword.currentPosition);
      }
    });

    const averagePosition = positions.length > 0
      ? positions.reduce((sum, pos) => sum + pos, 0) / positions.length
      : 0;

    const sortedPositions = [...positions].sort((a, b) => a - b);
    const medianPosition = sortedPositions.length > 0
      ? sortedPositions[Math.floor(sortedPositions.length / 2)]
      : 0;

    return {
      improved,
      declined,
      unchanged,
      newRankings,
      lostRankings,
      averagePosition: Math.round(averagePosition * 10) / 10,
      medianPosition,
    };
  }

  async getDistribution(projectId: string, tenantId: string, groupBy: 'position' | 'searchIntent' = 'position'): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
    });

    if (groupBy === 'position') {
      const distribution = {
        top3: 0,
        top10: 0,
        top20: 0,
        top50: 0,
        top100: 0,
        beyond100: 0,
      };

      keywords.forEach(keyword => {
        const pos = keyword.currentPosition;
        if (!pos) return;

        if (pos <= 3) distribution.top3++;
        else if (pos <= 10) distribution.top10++;
        else if (pos <= 20) distribution.top20++;
        else if (pos <= 50) distribution.top50++;
        else if (pos <= 100) distribution.top100++;
        else distribution.beyond100++;
      });

      return {
        projectId,
        groupBy,
        distribution,
      };
    } else {
      // Group by search intent
      const distribution: Record<string, number> = {};

      keywords.forEach(keyword => {
        const intent = keyword.searchIntent || 'unknown';
        distribution[intent] = (distribution[intent] || 0) + 1;
      });

      return {
        projectId,
        groupBy,
        distribution,
      };
    }
  }

  async getVolatility(projectId: string, tenantId: string, period: '30d' | '90d'): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const daysAgo = period === '30d' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    // Get ranking history for all keywords
    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
      relations: ['rankings'],
    });

    const volatilityScores: number[] = [];
    const mostVolatile: Array<{ keyword: string; volatility: number }> = [];
    const mostStable: Array<{ keyword: string; volatility: number }> = [];

    keywords.forEach(keyword => {
      const recentRankings = keyword.rankings
        ?.filter(r => r.checkedAt >= startDate)
        .sort((a, b) => a.checkedAt.getTime() - b.checkedAt.getTime()) || [];

      if (recentRankings.length < 2) return;

      // Calculate volatility as standard deviation of positions
      const positions = recentRankings.map(r => r.position);
      const mean = positions.reduce((sum, p) => sum + p, 0) / positions.length;
      const variance = positions.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / positions.length;
      const volatility = Math.sqrt(variance);

      volatilityScores.push(volatility);

      if (mostVolatile.length < 10) {
        mostVolatile.push({ keyword: keyword.keyword, volatility });
      } else {
        const minVolatile = Math.min(...mostVolatile.map(m => m.volatility));
        if (volatility > minVolatile) {
          const index = mostVolatile.findIndex(m => m.volatility === minVolatile);
          mostVolatile[index] = { keyword: keyword.keyword, volatility };
        }
      }

      if (mostStable.length < 10) {
        mostStable.push({ keyword: keyword.keyword, volatility });
      } else {
        const maxStable = Math.max(...mostStable.map(m => m.volatility));
        if (volatility < maxStable) {
          const index = mostStable.findIndex(m => m.volatility === maxStable);
          mostStable[index] = { keyword: keyword.keyword, volatility };
        }
      }
    });

    const avgVolatility = volatilityScores.length > 0
      ? volatilityScores.reduce((sum, v) => sum + v, 0) / volatilityScores.length
      : 0;

    let volatilityLevel: 'low' | 'medium' | 'high';
    if (avgVolatility < 3) volatilityLevel = 'low';
    else if (avgVolatility < 7) volatilityLevel = 'medium';
    else volatilityLevel = 'high';

    return {
      projectId,
      period,
      volatilityScore: Math.round(avgVolatility * 10) / 10,
      volatilityLevel,
      mostVolatileKeywords: mostVolatile.sort((a, b) => b.volatility - a.volatility),
      mostStableKeywords: mostStable.sort((a, b) => a.volatility - b.volatility),
    };
  }

  async getOpportunities(
    projectId: string,
    tenantId: string,
    type: 'quick-wins' | 'high-potential' | 'declining'
  ): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
    });

    let opportunities: Keyword[] = [];

    switch (type) {
      case 'quick-wins':
        // Keywords ranking 11-20 with good volume
        opportunities = keywords.filter(k =>
          k.currentPosition &&
          k.currentPosition >= 11 &&
          k.currentPosition <= 20 &&
          (k.searchVolume || 0) >= 100
        );
        break;

      case 'high-potential':
        // Keywords with high volume, moderate difficulty, not ranking yet
        opportunities = keywords.filter(k =>
          (!k.currentPosition || k.currentPosition > 20) &&
          (k.searchVolume || 0) >= 500 &&
          (k.difficulty || 100) < 70
        );
        break;

      case 'declining':
        // Keywords losing positions
        opportunities = keywords.filter(k =>
          k.currentPosition &&
          k.previousPosition &&
          k.currentPosition > k.previousPosition &&
          k.currentPosition - k.previousPosition >= 3
        );
        break;
    }

    // Calculate estimated impact
    const estimatedImpact = {
      potentialTraffic: opportunities.reduce((sum, k) => {
        const volume = k.searchVolume || 0;
        const ctr = this.estimateCTR(k.currentPosition || 100);
        return sum + (volume * ctr / 100);
      }, 0),
      estimatedValue: 0, // Would calculate based on CPC
      timeToRank: type === 'quick-wins' ? 30 : type === 'high-potential' ? 90 : 60,
    };

    return {
      projectId,
      type,
      opportunities: opportunities.slice(0, 20),
      estimatedImpact,
    };
  }

  async detectCannibalization(projectId: string, tenantId: string): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
      relations: ['rankings'],
    });

    // Group keywords by similarity
    const groups: Map<string, Keyword[]> = new Map();

    keywords.forEach(keyword => {
      const normalized = this.normalizeKeyword(keyword.keyword);
      if (!groups.has(normalized)) {
        groups.set(normalized, []);
      }
      groups.get(normalized)!.push(keyword);
    });

    const issues: any[] = [];

    groups.forEach((group, normalized) => {
      if (group.length > 1) {
        // Check if different pages are ranking for similar keywords
        const urls = new Set(group.map(k => k.targetUrl).filter(Boolean));

        if (urls.size > 1) {
          issues.push({
            keywords: group.map(k => k.keyword),
            pages: Array.from(urls),
            severity: 'high',
            recommendation: 'Consolidate these keywords to target a single page',
          });
        }
      }
    });

    return {
      projectId,
      issues,
      severity: issues.length > 5 ? 'high' : issues.length > 2 ? 'medium' : 'low',
    };
  }

  async calculateVisibilityScore(projectId: string, tenantId: string, period: '7d' | '30d' | '90d' = '30d'): Promise<any> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const keywords = await this.keywordRepository.find({
      where: { projectId, deletedAt: null },
    });

    let currentScore = 0;

    keywords.forEach(keyword => {
      if (!keyword.currentPosition || !keyword.searchVolume) return;

      const volume = keyword.searchVolume;
      const position = keyword.currentPosition;
      const ctr = this.estimateCTR(position);

      // Visibility score is weighted by search volume and expected CTR
      currentScore += (volume * ctr) / 100;
    });

    // Normalize to 0-100 scale
    const normalizedScore = Math.min(100, (currentScore / 1000) * 100);

    return {
      projectId,
      period,
      currentScore: Math.round(normalizedScore),
      previousScore: 0, // Would track historical data
      change: 0,
      breakdown: {
        top3: this.calculateVisibilityForRange(keywords, 1, 3),
        top10: this.calculateVisibilityForRange(keywords, 4, 10),
        top20: this.calculateVisibilityForRange(keywords, 11, 20),
        top50: this.calculateVisibilityForRange(keywords, 21, 50),
      },
    };
  }

  // Private helper methods

  private estimateCTR(position: number): number {
    // Based on industry average CTR by position
    const ctrMap: Record<number, number> = {
      1: 28.5,
      2: 15.7,
      3: 11.0,
      4: 8.0,
      5: 7.2,
      6: 5.1,
      7: 4.0,
      8: 3.2,
      9: 2.8,
      10: 2.5,
    };

    if (position <= 10) return ctrMap[position] || 2.0;
    if (position <= 20) return 1.5;
    if (position <= 30) return 1.0;
    if (position <= 50) return 0.5;
    return 0.2;
  }

  private normalizeKeyword(keyword: string): string {
    return keyword.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private calculateVisibilityForRange(keywords: Keyword[], minPos: number, maxPos: number): number {
    let score = 0;

    keywords.forEach(keyword => {
      if (!keyword.currentPosition || !keyword.searchVolume) return;

      const position = keyword.currentPosition;
      if (position >= minPos && position <= maxPos) {
        const volume = keyword.searchVolume;
        const ctr = this.estimateCTR(position);
        score += (volume * ctr) / 100;
      }
    });

    return Math.round(score);
  }
}
