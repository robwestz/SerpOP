/**
 * @fileoverview Competitor Analysis Service
 * 
 * Comprehensive competitor intelligence:
 * - Content gap analysis
 * - Backlink comparison
 * - SERP overlap tracking
 * - Content strategy reverse engineering
 * - Opportunity identification
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Competitor,
  CompetitorAnalysis,
  AnalysisType,
} from './entities/competitor.entity';
import { SieXClientService } from '../integrations/sie-x/sie-x-client.service';
import { SerpClientService } from '../integrations/serp/serp-client.service';
import { BacowrClientService } from '../integrations/bacowr/bacowr-client.service';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface CompetitorOverview {
  domain: string;
  metrics: {
    estimatedTraffic: number;
    domainRating: number;
    backlinks: number;
    referringDomains: number;
    organicKeywords: number;
  };
  topKeywords: Array<{
    keyword: string;
    position: number;
    volume: number;
    url: string;
  }>;
  recentContent: Array<{
    url: string;
    title: string;
    publishedAt?: Date;
    estimatedTraffic: number;
  }>;
}

export interface ContentGapResult {
  ourCoverage: number;
  competitorCoverage: number;
  gaps: Array<{
    keyword: string;
    volume: number;
    difficulty: number;
    competitorUrl: string;
    competitorPosition: number;
    opportunity: 'high' | 'medium' | 'low';
  }>;
  overlaps: Array<{
    keyword: string;
    ourPosition: number;
    competitorPosition: number;
    volume: number;
    winner: 'us' | 'them' | 'tie';
  }>;
  recommendations: string[];
}

export interface BacklinkGapResult {
  ourBacklinks: number;
  competitorBacklinks: number;
  gaps: Array<{
    domain: string;
    dr: number;
    traffic: number;
    linkType: string;
    competitorUrl: string;
    contactInfo?: string;
  }>;
  opportunities: Array<{
    domain: string;
    reason: string;
    difficulty: 'easy' | 'medium' | 'hard';
    estimatedValue: number;
  }>;
}

export interface SerpComparisonResult {
  keyword: string;
  ourPosition?: number;
  ourUrl?: string;
  competitors: Array<{
    domain: string;
    position: number;
    url: string;
    title: string;
  }>;
  serpFeatures: string[];
  featuredSnippetOwner?: string;
  recommendation: string;
}

export interface ContentStrategyAnalysis {
  competitor: string;
  contentVolume: {
    total: number;
    lastMonth: number;
    lastQuarter: number;
  };
  topCategories: Array<{
    category: string;
    articleCount: number;
    avgTraffic: number;
  }>;
  contentFormats: Array<{
    format: string;
    percentage: number;
  }>;
  publishingFrequency: string;
  avgWordCount: number;
  topPerformingContent: Array<{
    url: string;
    title: string;
    traffic: number;
    backlinks: number;
    topic: string;
  }>;
  weaknesses: string[];
  opportunities: string[];
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class CompetitorAnalysisService {
  private readonly logger = new Logger(CompetitorAnalysisService.name);

  constructor(
    @InjectRepository(Competitor)
    private readonly competitorRepo: Repository<Competitor>,
    @InjectRepository(CompetitorAnalysis)
    private readonly analysisRepo: Repository<CompetitorAnalysis>,
    private readonly sieX: SieXClientService,
    private readonly serp: SerpClientService,
    private readonly bacowr: BacowrClientService,
  ) {}

  /**
   * Add a competitor to track
   */
  async addCompetitor(
    tenantId: string,
    projectId: string,
    domain: string,
    name?: string,
  ): Promise<Competitor> {
    // Check if already exists
    const existing = await this.competitorRepo.findOne({
      where: { tenantId, projectId, domain },
    });

    if (existing) {
      return existing;
    }

    const competitor = this.competitorRepo.create({
      tenantId,
      projectId,
      domain,
      name: name || domain,
      isActive: true,
    });

    await this.competitorRepo.save(competitor);

    // Trigger initial analysis
    await this.runAnalysis(competitor.id, AnalysisType.OVERVIEW);

    return competitor;
  }

  /**
   * Get competitor overview
   */
  async getCompetitorOverview(competitorId: string): Promise<CompetitorOverview> {
    const competitor = await this.competitorRepo.findOne({
      where: { id: competitorId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found`);
    }

    // Get latest analysis or run new one
    let analysis = await this.analysisRepo.findOne({
      where: { competitorId, type: AnalysisType.OVERVIEW },
      order: { createdAt: 'DESC' },
    });

    if (!analysis || this.isStale(analysis.createdAt, 7)) {
      await this.runAnalysis(competitorId, AnalysisType.OVERVIEW);
      analysis = await this.analysisRepo.findOne({
        where: { competitorId, type: AnalysisType.OVERVIEW },
        order: { createdAt: 'DESC' },
      });
    }

    return analysis?.data as CompetitorOverview || this.getEmptyOverview(competitor.domain);
  }

  /**
   * Analyze content gaps between us and competitor
   */
  async analyzeContentGap(
    tenantId: string,
    projectId: string,
    competitorId: string,
    ourDomain: string,
  ): Promise<ContentGapResult> {
    const competitor = await this.competitorRepo.findOne({
      where: { id: competitorId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found`);
    }

    this.logger.log(`Analyzing content gap: ${ourDomain} vs ${competitor.domain}`);

    // Get keywords for both domains
    const [ourKeywords, theirKeywords] = await Promise.all([
      this.getOrganicKeywords(ourDomain),
      this.getOrganicKeywords(competitor.domain),
    ]);

    const ourKeywordSet = new Set(ourKeywords.map(k => k.keyword.toLowerCase()));
    const theirKeywordSet = new Set(theirKeywords.map(k => k.keyword.toLowerCase()));

    // Find gaps (they rank, we don't)
    const gaps = theirKeywords
      .filter(k => !ourKeywordSet.has(k.keyword.toLowerCase()))
      .map(k => ({
        keyword: k.keyword,
        volume: k.volume || 0,
        difficulty: k.difficulty || 50,
        competitorUrl: k.url,
        competitorPosition: k.position,
        opportunity: this.assessOpportunity(k.position, k.difficulty) as 'high' | 'medium' | 'low',
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 100);

    // Find overlaps (both rank)
    const overlaps = ourKeywords
      .filter(k => theirKeywordSet.has(k.keyword.toLowerCase()))
      .map(ourKw => {
        const theirKw = theirKeywords.find(
          tk => tk.keyword.toLowerCase() === ourKw.keyword.toLowerCase()
        );
        return {
          keyword: ourKw.keyword,
          ourPosition: ourKw.position,
          competitorPosition: theirKw?.position || 100,
          volume: ourKw.volume || 0,
          winner: this.determineWinner(ourKw.position, theirKw?.position) as 'us' | 'them' | 'tie',
        };
      })
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 50);

    // Generate recommendations
    const recommendations = this.generateContentGapRecommendations(gaps, overlaps);

    // Save analysis
    const analysis = this.analysisRepo.create({
      competitorId,
      type: AnalysisType.CONTENT_GAP,
      data: { gaps, overlaps, recommendations },
    });
    await this.analysisRepo.save(analysis);

    return {
      ourCoverage: ourKeywords.length,
      competitorCoverage: theirKeywords.length,
      gaps,
      overlaps,
      recommendations,
    };
  }

  /**
   * Analyze backlink gaps
   */
  async analyzeBacklinkGap(
    competitorId: string,
    ourDomain: string,
  ): Promise<BacklinkGapResult> {
    const competitor = await this.competitorRepo.findOne({
      where: { id: competitorId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found`);
    }

    this.logger.log(`Analyzing backlink gap: ${ourDomain} vs ${competitor.domain}`);

    // Get backlinks for both (would integrate with Ahrefs/Moz)
    const [ourBacklinks, theirBacklinks] = await Promise.all([
      this.getBacklinks(ourDomain),
      this.getBacklinks(competitor.domain),
    ]);

    const ourDomains = new Set(ourBacklinks.map(b => b.domain));

    // Find gaps
    const gaps = theirBacklinks
      .filter(b => !ourDomains.has(b.domain))
      .map(b => ({
        domain: b.domain,
        dr: b.dr,
        traffic: b.traffic,
        linkType: b.linkType || 'unknown',
        competitorUrl: b.targetUrl,
        contactInfo: b.contactEmail,
      }))
      .sort((a, b) => b.dr - a.dr)
      .slice(0, 100);

    // Identify opportunities
    const opportunities = gaps
      .filter(g => g.dr >= 30 && g.dr <= 70) // Sweet spot
      .slice(0, 20)
      .map(g => ({
        domain: g.domain,
        reason: `Links to competitor, DR ${g.dr}`,
        difficulty: this.assessLinkDifficulty(g.dr) as 'easy' | 'medium' | 'hard',
        estimatedValue: g.dr * 5 + (g.traffic || 0) * 0.01,
      }));

    // Save analysis
    const analysis = this.analysisRepo.create({
      competitorId,
      type: AnalysisType.BACKLINK_GAP,
      data: { gaps, opportunities },
    });
    await this.analysisRepo.save(analysis);

    return {
      ourBacklinks: ourBacklinks.length,
      competitorBacklinks: theirBacklinks.length,
      gaps,
      opportunities,
    };
  }

  /**
   * Compare SERP positions for keywords
   */
  async compareSerpPositions(
    tenantId: string,
    ourDomain: string,
    competitorDomains: string[],
    keywords: string[],
  ): Promise<SerpComparisonResult[]> {
    const results: SerpComparisonResult[] = [];

    for (const keyword of keywords.slice(0, 20)) {
      try {
        const serpData = await this.serp.getFullSerpData(keyword, { limit: 20 });

        // Find our position
        const ourResult = serpData.results?.find((r: any) =>
          r.url?.toLowerCase().includes(ourDomain.toLowerCase())
        );

        // Find competitor positions
        const competitors = competitorDomains.map(domain => {
          const result = serpData.results?.find((r: any) =>
            r.url?.toLowerCase().includes(domain.toLowerCase())
          );
          return {
            domain,
            position: result?.position || 0,
            url: result?.url || '',
            title: result?.title || '',
          };
        }).filter(c => c.position > 0);

        results.push({
          keyword,
          ourPosition: ourResult?.position,
          ourUrl: ourResult?.url,
          competitors,
          serpFeatures: serpData.features || [],
          featuredSnippetOwner: serpData.featuredSnippet?.domain,
          recommendation: this.generateSerpRecommendation(
            ourResult?.position,
            competitors,
            serpData
          ),
        });
      } catch (error) {
        this.logger.warn(`SERP check failed for "${keyword}": ${error.message}`);
      }
    }

    return results;
  }

  /**
   * Analyze competitor content strategy
   */
  async analyzeContentStrategy(competitorId: string): Promise<ContentStrategyAnalysis> {
    const competitor = await this.competitorRepo.findOne({
      where: { id: competitorId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found`);
    }

    this.logger.log(`Analyzing content strategy for ${competitor.domain}`);

    // Get content data (would integrate with Ahrefs/SEMrush content explorer)
    const contentData = await this.getContentData(competitor.domain);

    // Analyze with AI
    const strategyInsights = await this.bacowr.analyzePublisher(competitor.domain);

    const analysis: ContentStrategyAnalysis = {
      competitor: competitor.domain,
      contentVolume: {
        total: contentData.total,
        lastMonth: contentData.lastMonth,
        lastQuarter: contentData.lastQuarter,
      },
      topCategories: contentData.categories,
      contentFormats: contentData.formats,
      publishingFrequency: this.calculateFrequency(contentData.lastMonth),
      avgWordCount: strategyInsights.avg_word_count || 1200,
      topPerformingContent: contentData.topContent,
      weaknesses: this.identifyWeaknesses(contentData, strategyInsights),
      opportunities: this.identifyOpportunities(contentData, strategyInsights),
    };

    // Save analysis
    const record = this.analysisRepo.create({
      competitorId,
      type: AnalysisType.CONTENT_STRATEGY,
      data: analysis,
    });
    await this.analysisRepo.save(record);

    return analysis;
  }

  /**
   * Run a specific analysis type
   */
  async runAnalysis(competitorId: string, type: AnalysisType): Promise<void> {
    const competitor = await this.competitorRepo.findOne({
      where: { id: competitorId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found`);
    }

    switch (type) {
      case AnalysisType.OVERVIEW:
        await this.runOverviewAnalysis(competitor);
        break;
      case AnalysisType.CONTENT_GAP:
        // Requires our domain, skip in automated run
        break;
      case AnalysisType.BACKLINK_GAP:
        // Requires our domain, skip in automated run
        break;
      case AnalysisType.CONTENT_STRATEGY:
        await this.analyzeContentStrategy(competitorId);
        break;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async runOverviewAnalysis(competitor: Competitor): Promise<void> {
    const overview: CompetitorOverview = {
      domain: competitor.domain,
      metrics: await this.getDomainMetrics(competitor.domain),
      topKeywords: await this.getTopKeywords(competitor.domain),
      recentContent: await this.getRecentContent(competitor.domain),
    };

    const analysis = this.analysisRepo.create({
      competitorId: competitor.id,
      type: AnalysisType.OVERVIEW,
      data: overview,
    });

    await this.analysisRepo.save(analysis);

    // Update competitor metrics
    competitor.metrics = overview.metrics;
    competitor.lastAnalyzedAt = new Date();
    await this.competitorRepo.save(competitor);
  }

  private async getDomainMetrics(domain: string): Promise<CompetitorOverview['metrics']> {
    // Would integrate with Ahrefs/Moz/SEMrush
    return {
      estimatedTraffic: 50000,
      domainRating: 45,
      backlinks: 5000,
      referringDomains: 500,
      organicKeywords: 2000,
    };
  }

  private async getTopKeywords(domain: string): Promise<CompetitorOverview['topKeywords']> {
    // Would integrate with Ahrefs/SEMrush
    return [
      { keyword: 'example keyword', position: 3, volume: 1000, url: `https://${domain}/page1` },
    ];
  }

  private async getRecentContent(domain: string): Promise<CompetitorOverview['recentContent']> {
    // Would crawl or use API
    return [];
  }

  private async getOrganicKeywords(domain: string): Promise<any[]> {
    // Would integrate with Ahrefs/SEMrush
    return [];
  }

  private async getBacklinks(domain: string): Promise<any[]> {
    // Would integrate with Ahrefs/Moz
    return [];
  }

  private async getContentData(domain: string): Promise<any> {
    // Would integrate with content explorer
    return {
      total: 100,
      lastMonth: 10,
      lastQuarter: 30,
      categories: [],
      formats: [],
      topContent: [],
    };
  }

  private isStale(date: Date, days: number): boolean {
    const now = new Date();
    const diffDays = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays > days;
  }

  private getEmptyOverview(domain: string): CompetitorOverview {
    return {
      domain,
      metrics: {
        estimatedTraffic: 0,
        domainRating: 0,
        backlinks: 0,
        referringDomains: 0,
        organicKeywords: 0,
      },
      topKeywords: [],
      recentContent: [],
    };
  }

  private assessOpportunity(position: number, difficulty: number): string {
    if (position <= 10 && difficulty < 50) return 'high';
    if (position <= 20 && difficulty < 70) return 'medium';
    return 'low';
  }

  private determineWinner(ourPos: number, theirPos?: number): string {
    if (!theirPos) return 'us';
    if (ourPos < theirPos - 2) return 'us';
    if (theirPos < ourPos - 2) return 'them';
    return 'tie';
  }

  private assessLinkDifficulty(dr: number): string {
    if (dr < 40) return 'easy';
    if (dr < 60) return 'medium';
    return 'hard';
  }

  private generateContentGapRecommendations(gaps: any[], overlaps: any[]): string[] {
    const recommendations: string[] = [];

    const highOpportunityGaps = gaps.filter(g => g.opportunity === 'high');
    if (highOpportunityGaps.length > 0) {
      recommendations.push(
        `${highOpportunityGaps.length} high-opportunity keywords found. Prioritize these for content creation.`
      );
    }

    const losingOverlaps = overlaps.filter(o => o.winner === 'them');
    if (losingOverlaps.length > 5) {
      recommendations.push(
        `You're losing on ${losingOverlaps.length} keywords where you both rank. Review and update this content.`
      );
    }

    const winningOverlaps = overlaps.filter(o => o.winner === 'us');
    if (winningOverlaps.length > 0) {
      recommendations.push(
        `You're winning on ${winningOverlaps.length} keywords. Protect these positions with link building.`
      );
    }

    return recommendations;
  }

  private generateSerpRecommendation(
    ourPosition: number | undefined,
    competitors: any[],
    serpData: any,
  ): string {
    if (!ourPosition) {
      if (competitors.length > 0) {
        return 'Not ranking. Create content targeting this keyword.';
      }
      return 'Neither you nor competitors rank. May not be worth targeting.';
    }

    if (ourPosition <= 3) {
      return 'Strong position. Focus on maintaining and building links.';
    }

    if (ourPosition <= 10) {
      const topCompetitor = competitors[0];
      if (topCompetitor && topCompetitor.position < ourPosition) {
        return `Position ${ourPosition}. ${topCompetitor.domain} outranks at #${topCompetitor.position}. Analyze their content.`;
      }
      return `Position ${ourPosition}. Optimize content for featured snippet opportunity.`;
    }

    return `Position ${ourPosition}. Significant improvement needed. Consider content refresh.`;
  }

  private calculateFrequency(monthlyPosts: number): string {
    if (monthlyPosts >= 20) return 'Daily';
    if (monthlyPosts >= 8) return '2-3 per week';
    if (monthlyPosts >= 4) return 'Weekly';
    if (monthlyPosts >= 2) return 'Bi-weekly';
    return 'Monthly or less';
  }

  private identifyWeaknesses(contentData: any, strategyInsights: any): string[] {
    const weaknesses: string[] = [];

    if (contentData.lastMonth < 4) {
      weaknesses.push('Low publishing frequency');
    }

    if (strategyInsights.avg_word_count < 1000) {
      weaknesses.push('Short-form content may lack depth');
    }

    return weaknesses;
  }

  private identifyOpportunities(contentData: any, strategyInsights: any): string[] {
    const opportunities: string[] = [];

    if (contentData.lastMonth < 8) {
      opportunities.push('Outpublish with higher content velocity');
    }

    opportunities.push('Target keywords they rank position 11-20 for');

    return opportunities;
  }
}
