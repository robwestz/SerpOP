/**
 * @fileoverview Analytics Dashboard Service
 * 
 * Performance tracking and reporting:
 * - Traffic analytics
 * - Ranking performance
 * - Content ROI
 * - Link building metrics
 * - Competitor benchmarks
 * - Custom reports
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import {
  DashboardSnapshot,
  MetricDataPoint,
  Report,
  ReportSchedule,
} from './entities/analytics.entity';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface DashboardData {
  overview: OverviewMetrics;
  traffic: TrafficMetrics;
  rankings: RankingMetrics;
  content: ContentMetrics;
  links: LinkMetrics;
  competitors: CompetitorMetrics;
  trends: TrendData[];
}

export interface OverviewMetrics {
  organicTraffic: number;
  organicTrafficChange: number;
  rankings: {
    top3: number;
    top10: number;
    top100: number;
    changes: { improved: number; declined: number; stable: number };
  };
  contentPublished: number;
  linksAcquired: number;
  domainRating: number;
  domainRatingChange: number;
}

export interface TrafficMetrics {
  total: number;
  organic: number;
  direct: number;
  referral: number;
  social: number;
  byPage: Array<{ url: string; sessions: number; change: number }>;
  byCountry: Array<{ country: string; sessions: number }>;
  byDevice: { desktop: number; mobile: number; tablet: number };
}

export interface RankingMetrics {
  avgPosition: number;
  avgPositionChange: number;
  distribution: { top3: number; top10: number; top20: number; top50: number; top100: number };
  topKeywords: Array<{
    keyword: string;
    position: number;
    change: number;
    volume: number;
    url: string;
  }>;
  featuredSnippets: number;
  serpFeatures: Record<string, number>;
}

export interface ContentMetrics {
  totalContent: number;
  publishedThisPeriod: number;
  avgWordCount: number;
  avgTimeOnPage: number;
  topPerforming: Array<{
    url: string;
    title: string;
    traffic: number;
    conversions: number;
    backlinks: number;
  }>;
  byStatus: Record<string, number>;
  contentVelocity: number; // pieces per week
}

export interface LinkMetrics {
  totalBacklinks: number;
  referringDomains: number;
  newLinksThisPeriod: number;
  lostLinksThisPeriod: number;
  avgDR: number;
  byType: Record<string, number>;
  topSources: Array<{ domain: string; dr: number; links: number }>;
  anchorDistribution: Array<{ anchor: string; count: number }>;
}

export interface CompetitorMetrics {
  comparison: Array<{
    domain: string;
    traffic: number;
    trafficChange: number;
    keywords: number;
    backlinks: number;
    dr: number;
  }>;
  keywordGaps: number;
  contentGaps: number;
  backlinkGaps: number;
  marketShare: Array<{ domain: string; share: number }>;
}

export interface TrendData {
  date: string;
  traffic: number;
  rankings: number;
  backlinks: number;
}

export interface ReportConfig {
  title: string;
  sections: string[];
  format: 'pdf' | 'html' | 'csv' | 'json';
  dateRange: { start: Date; end: Date };
  compareWithPrevious: boolean;
  includeRecommendations: boolean;
  branding?: {
    logo?: string;
    primaryColor?: string;
    companyName?: string;
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class AnalyticsDashboardService {
  private readonly logger = new Logger(AnalyticsDashboardService.name);
  private readonly CACHE_TTL = 300; // 5 minutes

  constructor(
    @InjectRepository(DashboardSnapshot)
    private readonly snapshotRepo: Repository<DashboardSnapshot>,
    @InjectRepository(MetricDataPoint)
    private readonly metricRepo: Repository<MetricDataPoint>,
    @InjectRepository(Report)
    private readonly reportRepo: Repository<Report>,
    @InjectRedis()
    private readonly redis: Redis,
  ) {}

  /**
   * Get complete dashboard data
   */
  async getDashboard(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<DashboardData> {
    const cacheKey = `dashboard:${tenantId}:${projectId}:${dateRange.start.toISOString()}`;
    
    // Check cache
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Build dashboard
    const [overview, traffic, rankings, content, links, competitors, trends] =
      await Promise.all([
        this.getOverviewMetrics(tenantId, projectId, dateRange),
        this.getTrafficMetrics(tenantId, projectId, dateRange),
        this.getRankingMetrics(tenantId, projectId, dateRange),
        this.getContentMetrics(tenantId, projectId, dateRange),
        this.getLinkMetrics(tenantId, projectId, dateRange),
        this.getCompetitorMetrics(tenantId, projectId, dateRange),
        this.getTrendData(tenantId, projectId, dateRange),
      ]);

    const dashboard: DashboardData = {
      overview,
      traffic,
      rankings,
      content,
      links,
      competitors,
      trends,
    };

    // Cache
    await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(dashboard));

    return dashboard;
  }

  /**
   * Get overview metrics
   */
  async getOverviewMetrics(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<OverviewMetrics> {
    // Fetch from data points
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'overview',
      },
      order: { date: 'DESC' },
      take: 1,
    });

    const latest = metrics[0]?.value || {};

    // Get previous period for comparison
    const prevPeriodLength = dateRange.end.getTime() - dateRange.start.getTime();
    const prevStart = new Date(dateRange.start.getTime() - prevPeriodLength);
    const prevEnd = new Date(dateRange.start.getTime() - 1);

    const prevMetrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(prevStart, prevEnd),
        metricType: 'overview',
      },
      order: { date: 'DESC' },
      take: 1,
    });

    const previous = prevMetrics[0]?.value || {};

    return {
      organicTraffic: latest.organicTraffic || 0,
      organicTrafficChange: this.calculateChange(
        latest.organicTraffic,
        previous.organicTraffic,
      ),
      rankings: {
        top3: latest.rankingsTop3 || 0,
        top10: latest.rankingsTop10 || 0,
        top100: latest.rankingsTop100 || 0,
        changes: latest.rankingChanges || { improved: 0, declined: 0, stable: 0 },
      },
      contentPublished: latest.contentPublished || 0,
      linksAcquired: latest.linksAcquired || 0,
      domainRating: latest.domainRating || 0,
      domainRatingChange: this.calculateChange(
        latest.domainRating,
        previous.domainRating,
      ),
    };
  }

  /**
   * Get traffic metrics
   */
  async getTrafficMetrics(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<TrafficMetrics> {
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'traffic',
      },
    });

    // Aggregate data
    let total = 0, organic = 0, direct = 0, referral = 0, social = 0;
    const byPage: Map<string, { sessions: number; prev: number }> = new Map();
    const byCountry: Map<string, number> = new Map();
    let desktop = 0, mobile = 0, tablet = 0;

    for (const m of metrics) {
      const v = m.value;
      total += v.total || 0;
      organic += v.organic || 0;
      direct += v.direct || 0;
      referral += v.referral || 0;
      social += v.social || 0;
      desktop += v.desktop || 0;
      mobile += v.mobile || 0;
      tablet += v.tablet || 0;

      if (v.byPage) {
        for (const [url, sessions] of Object.entries(v.byPage)) {
          const current = byPage.get(url) || { sessions: 0, prev: 0 };
          current.sessions += sessions as number;
          byPage.set(url, current);
        }
      }

      if (v.byCountry) {
        for (const [country, sessions] of Object.entries(v.byCountry)) {
          byCountry.set(country, (byCountry.get(country) || 0) + (sessions as number));
        }
      }
    }

    return {
      total,
      organic,
      direct,
      referral,
      social,
      byPage: Array.from(byPage.entries())
        .map(([url, data]) => ({
          url,
          sessions: data.sessions,
          change: this.calculateChange(data.sessions, data.prev),
        }))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 10),
      byCountry: Array.from(byCountry.entries())
        .map(([country, sessions]) => ({ country, sessions }))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 10),
      byDevice: { desktop, mobile, tablet },
    };
  }

  /**
   * Get ranking metrics
   */
  async getRankingMetrics(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<RankingMetrics> {
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'rankings',
      },
      order: { date: 'DESC' },
      take: 1,
    });

    const latest = metrics[0]?.value || {};

    return {
      avgPosition: latest.avgPosition || 0,
      avgPositionChange: latest.avgPositionChange || 0,
      distribution: latest.distribution || { top3: 0, top10: 0, top20: 0, top50: 0, top100: 0 },
      topKeywords: latest.topKeywords || [],
      featuredSnippets: latest.featuredSnippets || 0,
      serpFeatures: latest.serpFeatures || {},
    };
  }

  /**
   * Get content metrics
   */
  async getContentMetrics(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<ContentMetrics> {
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'content',
      },
      order: { date: 'DESC' },
      take: 1,
    });

    const latest = metrics[0]?.value || {};

    // Calculate content velocity
    const periodDays = Math.ceil(
      (dateRange.end.getTime() - dateRange.start.getTime()) / (24 * 60 * 60 * 1000)
    );
    const contentVelocity = ((latest.publishedThisPeriod || 0) / periodDays) * 7;

    return {
      totalContent: latest.totalContent || 0,
      publishedThisPeriod: latest.publishedThisPeriod || 0,
      avgWordCount: latest.avgWordCount || 0,
      avgTimeOnPage: latest.avgTimeOnPage || 0,
      topPerforming: latest.topPerforming || [],
      byStatus: latest.byStatus || {},
      contentVelocity: Math.round(contentVelocity * 10) / 10,
    };
  }

  /**
   * Get link metrics
   */
  async getLinkMetrics(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<LinkMetrics> {
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'links',
      },
      order: { date: 'DESC' },
      take: 1,
    });

    const latest = metrics[0]?.value || {};

    return {
      totalBacklinks: latest.totalBacklinks || 0,
      referringDomains: latest.referringDomains || 0,
      newLinksThisPeriod: latest.newLinksThisPeriod || 0,
      lostLinksThisPeriod: latest.lostLinksThisPeriod || 0,
      avgDR: latest.avgDR || 0,
      byType: latest.byType || {},
      topSources: latest.topSources || [],
      anchorDistribution: latest.anchorDistribution || [],
    };
  }

  /**
   * Get competitor metrics
   */
  async getCompetitorMetrics(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<CompetitorMetrics> {
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'competitors',
      },
      order: { date: 'DESC' },
      take: 1,
    });

    const latest = metrics[0]?.value || {};

    return {
      comparison: latest.comparison || [],
      keywordGaps: latest.keywordGaps || 0,
      contentGaps: latest.contentGaps || 0,
      backlinkGaps: latest.backlinkGaps || 0,
      marketShare: latest.marketShare || [],
    };
  }

  /**
   * Get trend data for charts
   */
  async getTrendData(
    tenantId: string,
    projectId: string,
    dateRange: { start: Date; end: Date },
  ): Promise<TrendData[]> {
    const metrics = await this.metricRepo.find({
      where: {
        tenantId,
        projectId,
        date: Between(dateRange.start, dateRange.end),
        metricType: 'daily_summary',
      },
      order: { date: 'ASC' },
    });

    return metrics.map((m) => ({
      date: m.date.toISOString().split('T')[0],
      traffic: m.value.traffic || 0,
      rankings: m.value.avgPosition || 0,
      backlinks: m.value.backlinks || 0,
    }));
  }

  /**
   * Generate custom report
   */
  async generateReport(
    tenantId: string,
    projectId: string,
    createdBy: string,
    config: ReportConfig,
  ): Promise<Report> {
    const dashboard = await this.getDashboard(tenantId, projectId, config.dateRange);

    // Build report content based on sections
    const content: Record<string, any> = {};
    
    for (const section of config.sections) {
      switch (section) {
        case 'overview':
          content.overview = dashboard.overview;
          break;
        case 'traffic':
          content.traffic = dashboard.traffic;
          break;
        case 'rankings':
          content.rankings = dashboard.rankings;
          break;
        case 'content':
          content.content = dashboard.content;
          break;
        case 'links':
          content.links = dashboard.links;
          break;
        case 'competitors':
          content.competitors = dashboard.competitors;
          break;
        case 'trends':
          content.trends = dashboard.trends;
          break;
      }
    }

    // Add recommendations if requested
    if (config.includeRecommendations) {
      content.recommendations = this.generateRecommendations(dashboard);
    }

    const report = this.reportRepo.create({
      tenantId,
      projectId,
      createdBy,
      title: config.title,
      config,
      content,
      format: config.format,
      status: 'completed',
      generatedAt: new Date(),
    });

    await this.reportRepo.save(report);

    return report;
  }

  /**
   * Store daily metrics snapshot
   */
  async storeMetrics(
    tenantId: string,
    projectId: string,
    metricType: string,
    value: Record<string, any>,
  ): Promise<MetricDataPoint> {
    const metric = this.metricRepo.create({
      tenantId,
      projectId,
      metricType,
      date: new Date(),
      value,
    });

    return this.metricRepo.save(metric);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private calculateChange(current: number, previous: number): number {
    if (!previous || previous === 0) return 0;
    return Math.round(((current - previous) / previous) * 100);
  }

  private generateRecommendations(dashboard: DashboardData): string[] {
    const recommendations: string[] = [];

    // Traffic-based
    if (dashboard.overview.organicTrafficChange < -10) {
      recommendations.push(
        'Traffic declined significantly. Review recent algorithm updates and content changes.'
      );
    }

    // Ranking-based
    if (dashboard.rankings.distribution.top10 < 10) {
      recommendations.push(
        'Few keywords in top 10. Focus on content optimization for positions 11-20.'
      );
    }

    // Content-based
    if (dashboard.content.contentVelocity < 2) {
      recommendations.push(
        'Publishing velocity is low. Increase content production to 3-4 pieces per week.'
      );
    }

    // Link-based
    if (dashboard.links.newLinksThisPeriod < dashboard.links.lostLinksThisPeriod) {
      recommendations.push(
        'Losing more links than gaining. Review lost backlinks and increase outreach.'
      );
    }

    // Competitor-based
    if (dashboard.competitors.keywordGaps > 100) {
      recommendations.push(
        `${dashboard.competitors.keywordGaps} keyword gaps identified. Prioritize high-volume opportunities.`
      );
    }

    return recommendations;
  }
}
