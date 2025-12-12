/**
 * @fileoverview Rank Tracker Service
 * 
 * Automated keyword position monitoring:
 * - Daily/weekly rank checks
 * - Position change tracking
 * - SERP feature monitoring
 * - Alerts for rank drops
 * - Historical trends
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  KeywordTracking,
  RankHistory,
} from '../keyword-intelligence/entities/keyword-cluster.entity';
import { SerpClientService } from '../integrations/serp/serp-client.service';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface RankingResult {
  keyword: string;
  position: number | null;
  previousPosition: number | null;
  change: number;
  url: string | null;
  serpFeatures: string[];
  checkedAt: Date;
}

export interface RankingTrend {
  keyword: string;
  currentPosition: number | null;
  bestPosition: number | null;
  worstPosition: number | null;
  avgPosition: number;
  direction: 'up' | 'down' | 'stable';
  volatility: number;
  history: Array<{
    date: Date;
    position: number | null;
  }>;
}

export interface RankingAlert {
  type: 'drop' | 'improvement' | 'lost' | 'gained';
  severity: 'critical' | 'warning' | 'info';
  keyword: string;
  previousPosition: number | null;
  currentPosition: number | null;
  change: number;
  message: string;
}

export interface RankingReport {
  projectId: string;
  generatedAt: Date;
  period: { from: Date; to: Date };
  summary: {
    totalKeywords: number;
    improved: number;
    declined: number;
    stable: number;
    notRanking: number;
    avgPosition: number;
    avgPositionChange: number;
  };
  topImprovers: RankingTrend[];
  biggestDrops: RankingTrend[];
  alerts: RankingAlert[];
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class RankTrackerService {
  private readonly logger = new Logger(RankTrackerService.name);

  constructor(
    @InjectRepository(KeywordTracking)
    private readonly trackingRepo: Repository<KeywordTracking>,
    @InjectRepository(RankHistory)
    private readonly historyRepo: Repository<RankHistory>,
    private readonly serp: SerpClientService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Add keyword to tracking
   */
  async addTracking(
    tenantId: string,
    projectId: string,
    keyword: string,
    targetUrl: string,
    options?: {
      location?: string;
      device?: string;
    },
  ): Promise<KeywordTracking> {
    // Check if already tracking
    const existing = await this.trackingRepo.findOne({
      where: {
        tenantId,
        projectId,
        keyword,
        targetUrl,
        device: options?.device || 'desktop',
      },
    });

    if (existing) {
      return existing;
    }

    const tracking = this.trackingRepo.create({
      tenantId,
      projectId,
      keyword,
      targetUrl,
      location: options?.location,
      device: options?.device || 'desktop',
      isActive: true,
    });

    await this.trackingRepo.save(tracking);

    // Run initial check
    await this.checkRanking(tracking.id);

    return tracking;
  }

  /**
   * Check ranking for a single keyword
   */
  async checkRanking(trackingId: string): Promise<RankingResult> {
    const tracking = await this.trackingRepo.findOne({
      where: { id: trackingId },
    });

    if (!tracking) {
      throw new Error(`Tracking ${trackingId} not found`);
    }

    this.logger.debug(`Checking ranking for "${tracking.keyword}"`);

    try {
      // Get SERP data
      const serpData = await this.serp.getFullSerpData(tracking.keyword, {
        location: tracking.location,
        device: tracking.device,
        limit: 100,
      });

      // Find our position
      const targetDomain = new URL(tracking.targetUrl).hostname;
      const ourResult = serpData.results?.find((r: any) => {
        try {
          const resultDomain = new URL(r.url).hostname;
          return resultDomain.includes(targetDomain) || targetDomain.includes(resultDomain);
        } catch {
          return false;
        }
      });

      const currentPosition = ourResult?.position || null;
      const previousPosition = tracking.currentRank;

      // Calculate change
      let change = 0;
      if (currentPosition && previousPosition) {
        change = previousPosition - currentPosition; // Positive = improvement
      } else if (currentPosition && !previousPosition) {
        change = 100 - currentPosition; // Entered rankings
      } else if (!currentPosition && previousPosition) {
        change = -previousPosition; // Lost rankings
      }

      // Update tracking
      tracking.previousRank = previousPosition;
      tracking.currentRank = currentPosition;
      tracking.rankingUrl = ourResult?.url;
      tracking.serpFeatures = this.extractFeatures(serpData);
      tracking.lastChecked = new Date();

      // Update best rank
      if (currentPosition && (!tracking.bestRank || currentPosition < tracking.bestRank)) {
        tracking.bestRank = currentPosition;
        tracking.bestRankDate = new Date();
      }

      await this.trackingRepo.save(tracking);

      // Save history
      const history = this.historyRepo.create({
        trackingId: tracking.id,
        rank: currentPosition,
        url: ourResult?.url,
        serpFeatures: tracking.serpFeatures,
        serpSnapshot: {
          topResults: serpData.results?.slice(0, 10).map((r: any) => ({
            position: r.position,
            url: r.url,
            title: r.title,
          })),
        },
        checkedAt: new Date(),
      });

      await this.historyRepo.save(history);

      // Emit alerts for significant changes
      await this.checkAndEmitAlerts(tracking, currentPosition, previousPosition, change);

      return {
        keyword: tracking.keyword,
        position: currentPosition,
        previousPosition,
        change,
        url: ourResult?.url || null,
        serpFeatures: tracking.serpFeatures || [],
        checkedAt: new Date(),
      };

    } catch (error) {
      this.logger.error(`Rank check failed for "${tracking.keyword}": ${error.message}`);
      throw error;
    }
  }

  /**
   * Check all active trackings for a project
   */
  async checkProjectRankings(
    tenantId: string,
    projectId: string,
  ): Promise<RankingResult[]> {
    const trackings = await this.trackingRepo.find({
      where: { tenantId, projectId, isActive: true },
    });

    const results: RankingResult[] = [];

    // Process in batches to avoid rate limits
    const batchSize = 10;
    for (let i = 0; i < trackings.length; i += batchSize) {
      const batch = trackings.slice(i, i + batchSize);
      
      const batchResults = await Promise.all(
        batch.map(t => this.checkRanking(t.id).catch(e => {
          this.logger.warn(`Check failed for ${t.keyword}: ${e.message}`);
          return null;
        }))
      );

      results.push(...batchResults.filter((r): r is RankingResult => r !== null));

      // Rate limiting delay
      if (i + batchSize < trackings.length) {
        await this.delay(2000);
      }
    }

    return results;
  }

  /**
   * Get ranking trends for a keyword
   */
  async getRankingTrend(
    trackingId: string,
    days: number = 30,
  ): Promise<RankingTrend> {
    const tracking = await this.trackingRepo.findOne({
      where: { id: trackingId },
    });

    if (!tracking) {
      throw new Error(`Tracking ${trackingId} not found`);
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const history = await this.historyRepo.find({
      where: {
        trackingId,
        checkedAt: MoreThan(since),
      },
      order: { checkedAt: 'ASC' },
    });

    const positions = history
      .filter(h => h.rank !== null)
      .map(h => h.rank!);

    const avgPosition = positions.length > 0
      ? positions.reduce((a, b) => a + b, 0) / positions.length
      : 0;

    const bestPosition = positions.length > 0
      ? Math.min(...positions)
      : null;

    const worstPosition = positions.length > 0
      ? Math.max(...positions)
      : null;

    // Calculate volatility (standard deviation)
    const volatility = positions.length > 1
      ? Math.sqrt(
          positions.reduce((sum, p) => sum + Math.pow(p - avgPosition, 2), 0) / positions.length
        )
      : 0;

    // Determine direction
    let direction: 'up' | 'down' | 'stable' = 'stable';
    if (history.length >= 2) {
      const recentAvg = this.calculateRecentAvg(history.slice(-7));
      const olderAvg = this.calculateRecentAvg(history.slice(0, 7));
      
      if (recentAvg && olderAvg) {
        const diff = olderAvg - recentAvg;
        if (diff > 3) direction = 'up';
        else if (diff < -3) direction = 'down';
      }
    }

    return {
      keyword: tracking.keyword,
      currentPosition: tracking.currentRank,
      bestPosition,
      worstPosition,
      avgPosition: Math.round(avgPosition * 10) / 10,
      direction,
      volatility: Math.round(volatility * 10) / 10,
      history: history.map(h => ({
        date: h.checkedAt,
        position: h.rank,
      })),
    };
  }

  /**
   * Generate ranking report
   */
  async generateReport(
    tenantId: string,
    projectId: string,
    days: number = 7,
  ): Promise<RankingReport> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const trackings = await this.trackingRepo.find({
      where: { tenantId, projectId, isActive: true },
    });

    const trends: RankingTrend[] = [];
    const alerts: RankingAlert[] = [];

    for (const tracking of trackings) {
      const trend = await this.getRankingTrend(tracking.id, days);
      trends.push(trend);

      // Check for alerts
      if (tracking.currentRank && tracking.previousRank) {
        const change = tracking.previousRank - tracking.currentRank;
        
        if (change <= -10) {
          alerts.push({
            type: 'drop',
            severity: change <= -20 ? 'critical' : 'warning',
            keyword: tracking.keyword,
            previousPosition: tracking.previousRank,
            currentPosition: tracking.currentRank,
            change,
            message: `Dropped ${Math.abs(change)} positions`,
          });
        } else if (change >= 10) {
          alerts.push({
            type: 'improvement',
            severity: 'info',
            keyword: tracking.keyword,
            previousPosition: tracking.previousRank,
            currentPosition: tracking.currentRank,
            change,
            message: `Improved ${change} positions`,
          });
        }
      }
    }

    // Calculate summary
    const ranking = trackings.filter(t => t.currentRank !== null);
    const avgPosition = ranking.length > 0
      ? ranking.reduce((sum, t) => sum + (t.currentRank || 0), 0) / ranking.length
      : 0;

    const improved = trends.filter(t => t.direction === 'up').length;
    const declined = trends.filter(t => t.direction === 'down').length;
    const stable = trends.filter(t => t.direction === 'stable').length;

    // Sort trends for top improvers and biggest drops
    const sortedByChange = [...trends].sort((a, b) => {
      const aChange = a.currentPosition && a.history[0]?.position
        ? a.history[0].position - a.currentPosition
        : 0;
      const bChange = b.currentPosition && b.history[0]?.position
        ? b.history[0].position - b.currentPosition
        : 0;
      return bChange - aChange;
    });

    return {
      projectId,
      generatedAt: new Date(),
      period: { from: since, to: new Date() },
      summary: {
        totalKeywords: trackings.length,
        improved,
        declined,
        stable,
        notRanking: trackings.length - ranking.length,
        avgPosition: Math.round(avgPosition * 10) / 10,
        avgPositionChange: 0, // Would calculate from history
      },
      topImprovers: sortedByChange.slice(0, 5),
      biggestDrops: sortedByChange.slice(-5).reverse(),
      alerts: alerts.sort((a, b) => {
        const severityOrder = { critical: 0, warning: 1, info: 2 };
        return severityOrder[a.severity] - severityOrder[b.severity];
      }),
    };
  }

  /**
   * Scheduled daily rank check
   */
  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  async scheduledDailyCheck() {
    this.logger.log('Starting scheduled daily rank check');

    // Get all active trackings grouped by tenant/project
    const trackings = await this.trackingRepo
      .createQueryBuilder('t')
      .select(['t.tenantId', 't.projectId'])
      .where('t.isActive = true')
      .distinct(true)
      .getRawMany();

    for (const { tenantId, projectId } of trackings) {
      try {
        await this.checkProjectRankings(tenantId, projectId);
        await this.delay(5000); // Rate limiting between projects
      } catch (error) {
        this.logger.error(`Scheduled check failed for project ${projectId}: ${error.message}`);
      }
    }

    this.logger.log('Scheduled daily rank check completed');
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private extractFeatures(serpData: any): string[] {
    const features: string[] = [];

    if (serpData.featuredSnippet) features.push('featured_snippet');
    if (serpData.peopleAlsoAsk?.length) features.push('paa');
    if (serpData.localPack) features.push('local_pack');
    if (serpData.knowledgePanel) features.push('knowledge_panel');
    if (serpData.images?.length) features.push('images');
    if (serpData.videos?.length) features.push('videos');
    if (serpData.shopping?.length) features.push('shopping');
    if (serpData.news?.length) features.push('news');
    if (serpData.sitelinks) features.push('sitelinks');

    return features;
  }

  private async checkAndEmitAlerts(
    tracking: KeywordTracking,
    currentPosition: number | null,
    previousPosition: number | null,
    change: number,
  ) {
    // Critical drop (more than 20 positions)
    if (change <= -20 && previousPosition) {
      this.eventEmitter.emit('ranking.critical-drop', {
        trackingId: tracking.id,
        tenantId: tracking.tenantId,
        projectId: tracking.projectId,
        keyword: tracking.keyword,
        previousPosition,
        currentPosition,
        change,
      });
    }

    // Lost ranking
    if (!currentPosition && previousPosition && previousPosition <= 50) {
      this.eventEmitter.emit('ranking.lost', {
        trackingId: tracking.id,
        tenantId: tracking.tenantId,
        projectId: tracking.projectId,
        keyword: tracking.keyword,
        previousPosition,
      });
    }

    // Entered top 10
    if (currentPosition && currentPosition <= 10 && (!previousPosition || previousPosition > 10)) {
      this.eventEmitter.emit('ranking.top10', {
        trackingId: tracking.id,
        tenantId: tracking.tenantId,
        projectId: tracking.projectId,
        keyword: tracking.keyword,
        position: currentPosition,
      });
    }

    // Reached #1
    if (currentPosition === 1 && previousPosition !== 1) {
      this.eventEmitter.emit('ranking.number1', {
        trackingId: tracking.id,
        tenantId: tracking.tenantId,
        projectId: tracking.projectId,
        keyword: tracking.keyword,
      });
    }
  }

  private calculateRecentAvg(history: RankHistory[]): number | null {
    const positions = history.filter(h => h.rank !== null).map(h => h.rank!);
    if (positions.length === 0) return null;
    return positions.reduce((a, b) => a + b, 0) / positions.length;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
