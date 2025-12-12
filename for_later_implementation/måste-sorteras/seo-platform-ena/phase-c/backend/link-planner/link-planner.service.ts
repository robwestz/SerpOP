/**
 * @fileoverview Link Planner Service
 * 
 * THE STRATEGIC BRAIN FOR BACKLINK CAMPAIGNS
 * 
 * Analyzes link opportunities and creates strategic plans:
 * - Publisher discovery and scoring
 * - Link gap analysis vs competitors
 * - Opportunity prioritization
 * - Campaign timeline generation
 * - ROI prediction
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  LinkPlan,
  LinkOpportunity,
  OpportunityStatus,
  LinkType,
  PublisherTier,
} from './entities/link-plan.entity';
import { BacowrClientService } from '../integrations/bacowr/bacowr-client.service';
import { SieXClientService } from '../integrations/sie-x/sie-x-client.service';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface CreatePlanInput {
  projectId: string;
  targetUrl: string;
  targetKeywords: string[];
  competitorUrls?: string[];
  monthlyBudget?: number;
  targetLinksPerMonth?: number;
  preferredLinkTypes?: LinkType[];
  excludeDomains?: string[];
}

export interface OpportunityScore {
  overall: number;
  relevance: number;
  authority: number;
  difficulty: number;
  value: number;
  factors: Record<string, number>;
}

export interface PlanRecommendation {
  type: 'opportunity' | 'strategy' | 'warning';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action?: string;
  relatedOpportunityId?: string;
}

export interface CampaignTimeline {
  month: number;
  targetLinks: number;
  estimatedCost: number;
  focusAreas: string[];
  milestones: string[];
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class LinkPlannerService {
  private readonly logger = new Logger(LinkPlannerService.name);

  constructor(
    @InjectRepository(LinkPlan)
    private readonly planRepo: Repository<LinkPlan>,
    @InjectRepository(LinkOpportunity)
    private readonly opportunityRepo: Repository<LinkOpportunity>,
    private readonly bacowr: BacowrClientService,
    private readonly sieX: SieXClientService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Create a new link building plan
   */
  async createPlan(
    tenantId: string,
    userId: string,
    input: CreatePlanInput,
  ): Promise<LinkPlan> {
    this.logger.log(`Creating link plan for ${input.targetUrl}`);

    // Create plan record
    const plan = this.planRepo.create({
      tenantId,
      projectId: input.projectId,
      createdBy: userId,
      targetUrl: input.targetUrl,
      targetKeywords: input.targetKeywords,
      competitorUrls: input.competitorUrls || [],
      config: {
        monthlyBudget: input.monthlyBudget,
        targetLinksPerMonth: input.targetLinksPerMonth || 10,
        preferredLinkTypes: input.preferredLinkTypes || [
          LinkType.GUEST_POST,
          LinkType.RESOURCE_PAGE,
          LinkType.EDITORIAL,
        ],
        excludeDomains: input.excludeDomains || [],
      },
      status: 'analyzing',
    });

    await this.planRepo.save(plan);

    // Trigger async analysis
    this.eventEmitter.emit('link-plan.created', { planId: plan.id, tenantId });

    return plan;
  }

  /**
   * Analyze and populate plan with opportunities
   */
  async analyzePlan(planId: string): Promise<LinkPlan> {
    const plan = await this.planRepo.findOne({
      where: { id: planId },
      relations: ['opportunities'],
    });

    if (!plan) {
      throw new Error(`Plan ${planId} not found`);
    }

    this.logger.log(`Analyzing link plan ${planId}`);

    try {
      // 1. Analyze competitor backlinks
      const competitorLinks = await this.analyzeCompetitorBacklinks(plan);

      // 2. Find link gap opportunities
      const gapOpportunities = await this.findLinkGaps(plan, competitorLinks);

      // 3. Discover new opportunities
      const newOpportunities = await this.discoverOpportunities(plan);

      // 4. Score and prioritize all opportunities
      const allOpportunities = [...gapOpportunities, ...newOpportunities];
      const scoredOpportunities = await this.scoreOpportunities(plan, allOpportunities);

      // 5. Save opportunities
      for (const opp of scoredOpportunities) {
        opp.planId = plan.id;
        await this.opportunityRepo.save(opp);
      }

      // 6. Generate recommendations
      plan.recommendations = this.generateRecommendations(plan, scoredOpportunities);

      // 7. Generate timeline
      plan.timeline = this.generateTimeline(plan, scoredOpportunities);

      // 8. Calculate metrics
      plan.metrics = this.calculatePlanMetrics(scoredOpportunities);

      plan.status = 'ready';
      plan.analyzedAt = new Date();
      await this.planRepo.save(plan);

      this.logger.log(`Plan ${planId} analysis complete: ${scoredOpportunities.length} opportunities`);

      return plan;

    } catch (error) {
      plan.status = 'error';
      plan.error = error.message;
      await this.planRepo.save(plan);
      throw error;
    }
  }

  /**
   * Get plan with opportunities
   */
  async getPlan(planId: string, tenantId: string): Promise<LinkPlan> {
    return this.planRepo.findOne({
      where: { id: planId, tenantId },
      relations: ['opportunities'],
    });
  }

  /**
   * Get opportunities with filters
   */
  async getOpportunities(
    planId: string,
    filters?: {
      status?: OpportunityStatus;
      minScore?: number;
      linkType?: LinkType;
      tier?: PublisherTier;
    },
  ): Promise<LinkOpportunity[]> {
    const query = this.opportunityRepo
      .createQueryBuilder('opp')
      .where('opp.planId = :planId', { planId });

    if (filters?.status) {
      query.andWhere('opp.status = :status', { status: filters.status });
    }

    if (filters?.minScore) {
      query.andWhere('opp.score >= :minScore', { minScore: filters.minScore });
    }

    if (filters?.linkType) {
      query.andWhere('opp.linkType = :linkType', { linkType: filters.linkType });
    }

    if (filters?.tier) {
      query.andWhere('opp.publisherTier = :tier', { tier: filters.tier });
    }

    return query
      .orderBy('opp.score', 'DESC')
      .getMany();
  }

  /**
   * Update opportunity status
   */
  async updateOpportunityStatus(
    opportunityId: string,
    status: OpportunityStatus,
    notes?: string,
  ): Promise<LinkOpportunity> {
    const opportunity = await this.opportunityRepo.findOne({
      where: { id: opportunityId },
    });

    if (!opportunity) {
      throw new Error(`Opportunity ${opportunityId} not found`);
    }

    opportunity.status = status;
    if (notes) {
      opportunity.notes = notes;
    }

    if (status === OpportunityStatus.ACQUIRED) {
      opportunity.acquiredAt = new Date();
    }

    return this.opportunityRepo.save(opportunity);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ANALYSIS METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async analyzeCompetitorBacklinks(plan: LinkPlan): Promise<Map<string, any[]>> {
    const competitorLinks = new Map<string, any[]>();

    for (const competitorUrl of plan.competitorUrls) {
      try {
        // This would integrate with Ahrefs/Moz API
        // For now, simulate with placeholder
        const links = await this.fetchBacklinks(competitorUrl);
        competitorLinks.set(competitorUrl, links);
      } catch (error) {
        this.logger.warn(`Could not fetch backlinks for ${competitorUrl}: ${error.message}`);
      }
    }

    return competitorLinks;
  }

  private async fetchBacklinks(url: string): Promise<any[]> {
    // Placeholder - would integrate with Ahrefs/Moz
    // Return simulated data for now
    return [
      { domain: 'example-blog.com', dr: 45, traffic: 5000, anchor: 'related topic' },
      { domain: 'news-site.com', dr: 62, traffic: 50000, anchor: 'brand mention' },
    ];
  }

  private async findLinkGaps(
    plan: LinkPlan,
    competitorLinks: Map<string, any[]>,
  ): Promise<Partial<LinkOpportunity>[]> {
    const opportunities: Partial<LinkOpportunity>[] = [];
    const seenDomains = new Set<string>();

    // Collect all competitor link sources
    for (const [competitor, links] of competitorLinks) {
      for (const link of links) {
        if (seenDomains.has(link.domain)) continue;
        seenDomains.add(link.domain);

        // Check if this is a gap (competitor has, we don't)
        const isGap = true; // Would check against our existing backlinks

        if (isGap && !plan.config.excludeDomains?.includes(link.domain)) {
          opportunities.push({
            publisherDomain: link.domain,
            publisherName: link.domain,
            linkType: this.inferLinkType(link),
            publisherTier: this.calculateTier(link.dr),
            estimatedDR: link.dr,
            estimatedTraffic: link.traffic,
            isCompetitorLink: true,
            competitorsWith: [competitor],
            relevanceScore: 0.7, // Would calculate properly
            difficultyScore: this.estimateDifficulty(link.dr),
            status: OpportunityStatus.DISCOVERED,
          });
        }
      }
    }

    return opportunities;
  }

  private async discoverOpportunities(
    plan: LinkPlan,
  ): Promise<Partial<LinkOpportunity>[]> {
    const opportunities: Partial<LinkOpportunity>[] = [];

    // Use SIE-X to find semantically related publishers
    for (const keyword of plan.targetKeywords.slice(0, 3)) {
      try {
        const relatedPublishers = await this.findRelatedPublishers(keyword);
        
        for (const publisher of relatedPublishers) {
          if (!plan.config.excludeDomains?.includes(publisher.domain)) {
            opportunities.push({
              publisherDomain: publisher.domain,
              publisherName: publisher.name,
              linkType: publisher.suggestedLinkType,
              publisherTier: this.calculateTier(publisher.estimatedDR),
              estimatedDR: publisher.estimatedDR,
              estimatedTraffic: publisher.estimatedTraffic,
              isCompetitorLink: false,
              relevanceScore: publisher.relevance,
              difficultyScore: this.estimateDifficulty(publisher.estimatedDR),
              topicMatch: keyword,
              status: OpportunityStatus.DISCOVERED,
            });
          }
        }
      } catch (error) {
        this.logger.warn(`Could not discover opportunities for ${keyword}: ${error.message}`);
      }
    }

    return opportunities;
  }

  private async findRelatedPublishers(keyword: string): Promise<any[]> {
    // Would use SIE-X semantic search + web research
    // Placeholder for now
    return [
      {
        domain: `${keyword.replace(/\s+/g, '-')}-blog.com`,
        name: `${keyword} Expert Blog`,
        suggestedLinkType: LinkType.GUEST_POST,
        estimatedDR: 35,
        estimatedTraffic: 10000,
        relevance: 0.85,
      },
    ];
  }

  private async scoreOpportunities(
    plan: LinkPlan,
    opportunities: Partial<LinkOpportunity>[],
  ): Promise<LinkOpportunity[]> {
    const scored: LinkOpportunity[] = [];

    for (const opp of opportunities) {
      const score = this.calculateOpportunityScore(opp, plan);
      
      const opportunity = this.opportunityRepo.create({
        ...opp,
        score: score.overall,
        scoreBreakdown: score,
        estimatedValue: this.estimateLinkValue(opp, score),
        estimatedCost: this.estimateCost(opp),
      });

      scored.push(opportunity);
    }

    // Sort by score
    return scored.sort((a, b) => b.score - a.score);
  }

  private calculateOpportunityScore(
    opp: Partial<LinkOpportunity>,
    plan: LinkPlan,
  ): OpportunityScore {
    const factors: Record<string, number> = {};

    // Relevance (0-100)
    factors.topicRelevance = (opp.relevanceScore || 0.5) * 100;
    factors.keywordMatch = opp.topicMatch ? 80 : 50;

    // Authority (0-100)
    factors.domainRating = Math.min((opp.estimatedDR || 0) * 1.5, 100);
    factors.traffic = Math.min(Math.log10((opp.estimatedTraffic || 100) + 1) * 20, 100);

    // Strategic value (0-100)
    factors.competitorGap = opp.isCompetitorLink ? 90 : 60;
    factors.linkTypePreference = plan.config.preferredLinkTypes?.includes(opp.linkType)
      ? 100
      : 70;

    // Feasibility (0-100, inverse of difficulty)
    factors.feasibility = 100 - (opp.difficultyScore || 50);

    // Calculate weighted scores
    const relevance = (factors.topicRelevance * 0.6 + factors.keywordMatch * 0.4);
    const authority = (factors.domainRating * 0.7 + factors.traffic * 0.3);
    const value = (factors.competitorGap * 0.5 + factors.linkTypePreference * 0.5);
    const difficulty = opp.difficultyScore || 50;

    // Overall score (weighted average)
    const overall = (
      relevance * 0.30 +
      authority * 0.25 +
      value * 0.25 +
      factors.feasibility * 0.20
    );

    return {
      overall: Math.round(overall),
      relevance: Math.round(relevance),
      authority: Math.round(authority),
      difficulty: Math.round(difficulty),
      value: Math.round(value),
      factors,
    };
  }

  private estimateLinkValue(opp: Partial<LinkOpportunity>, score: OpportunityScore): number {
    // Estimate monthly value in USD based on DR and traffic
    const drValue = (opp.estimatedDR || 0) * 5;
    const trafficValue = Math.log10((opp.estimatedTraffic || 100) + 1) * 50;
    const qualityMultiplier = score.overall / 100;

    return Math.round((drValue + trafficValue) * qualityMultiplier);
  }

  private estimateCost(opp: Partial<LinkOpportunity>): number {
    // Estimate acquisition cost based on link type and tier
    const baseCosts: Record<LinkType, number> = {
      [LinkType.GUEST_POST]: 150,
      [LinkType.RESOURCE_PAGE]: 50,
      [LinkType.EDITORIAL]: 300,
      [LinkType.NICHE_EDIT]: 100,
      [LinkType.BROKEN_LINK]: 75,
      [LinkType.SKYSCRAPER]: 200,
      [LinkType.HARO]: 0,
      [LinkType.DIGITAL_PR]: 500,
    };

    const tierMultipliers: Record<PublisherTier, number> = {
      [PublisherTier.TIER_1]: 3.0,
      [PublisherTier.TIER_2]: 1.5,
      [PublisherTier.TIER_3]: 1.0,
      [PublisherTier.TIER_4]: 0.5,
    };

    const baseCost = baseCosts[opp.linkType] || 100;
    const multiplier = tierMultipliers[opp.publisherTier] || 1;

    return Math.round(baseCost * multiplier);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // HELPER METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private inferLinkType(link: any): LinkType {
    // Infer link type from anchor text and context
    const anchor = (link.anchor || '').toLowerCase();
    
    if (anchor.includes('guest') || anchor.includes('contributor')) {
      return LinkType.GUEST_POST;
    }
    if (anchor.includes('resource') || anchor.includes('tools')) {
      return LinkType.RESOURCE_PAGE;
    }
    
    return LinkType.EDITORIAL;
  }

  private calculateTier(dr: number): PublisherTier {
    if (dr >= 70) return PublisherTier.TIER_1;
    if (dr >= 50) return PublisherTier.TIER_2;
    if (dr >= 30) return PublisherTier.TIER_3;
    return PublisherTier.TIER_4;
  }

  private estimateDifficulty(dr: number): number {
    // Higher DR = harder to get link
    return Math.min(dr * 1.2, 100);
  }

  private generateRecommendations(
    plan: LinkPlan,
    opportunities: LinkOpportunity[],
  ): PlanRecommendation[] {
    const recommendations: PlanRecommendation[] = [];

    // Top opportunities
    const topOpps = opportunities.slice(0, 3);
    for (const opp of topOpps) {
      recommendations.push({
        type: 'opportunity',
        priority: 'high',
        title: `High-value opportunity: ${opp.publisherDomain}`,
        description: `Score: ${opp.score}, Estimated value: $${opp.estimatedValue}/mo`,
        action: `Reach out for ${opp.linkType.toLowerCase()} opportunity`,
        relatedOpportunityId: opp.id,
      });
    }

    // Strategy recommendations
    const competitorGaps = opportunities.filter(o => o.isCompetitorLink);
    if (competitorGaps.length > 5) {
      recommendations.push({
        type: 'strategy',
        priority: 'high',
        title: 'Significant competitor link gap identified',
        description: `${competitorGaps.length} domains link to competitors but not you`,
        action: 'Prioritize competitor gap opportunities for quick wins',
      });
    }

    // Warnings
    const highDifficultyCount = opportunities.filter(o => o.difficultyScore > 70).length;
    if (highDifficultyCount > opportunities.length * 0.5) {
      recommendations.push({
        type: 'warning',
        priority: 'medium',
        title: 'Many high-difficulty opportunities',
        description: 'Consider targeting more achievable links first',
        action: 'Filter for opportunities with difficulty < 60',
      });
    }

    return recommendations;
  }

  private generateTimeline(
    plan: LinkPlan,
    opportunities: LinkOpportunity[],
  ): CampaignTimeline[] {
    const timeline: CampaignTimeline[] = [];
    const monthlyTarget = plan.config.targetLinksPerMonth || 10;
    const monthlyBudget = plan.config.monthlyBudget || 1000;

    // Sort by score and feasibility
    const sortedOpps = [...opportunities].sort((a, b) => {
      const aFeasibility = 100 - a.difficultyScore;
      const bFeasibility = 100 - b.difficultyScore;
      return (b.score + bFeasibility) - (a.score + aFeasibility);
    });

    let oppIndex = 0;
    for (let month = 1; month <= 6; month++) {
      const monthOpps = sortedOpps.slice(oppIndex, oppIndex + monthlyTarget);
      oppIndex += monthlyTarget;

      const estimatedCost = monthOpps.reduce((sum, o) => sum + (o.estimatedCost || 0), 0);
      const focusAreas = [...new Set(monthOpps.map(o => o.linkType))].slice(0, 3);

      const milestones: string[] = [];
      if (month === 1) milestones.push('Initial outreach campaign launch');
      if (month === 3) milestones.push('Review and optimize strategy');
      if (month === 6) milestones.push('Full campaign review and planning');

      timeline.push({
        month,
        targetLinks: monthOpps.length,
        estimatedCost: Math.min(estimatedCost, monthlyBudget),
        focusAreas,
        milestones,
      });
    }

    return timeline;
  }

  private calculatePlanMetrics(opportunities: LinkOpportunity[]): Record<string, any> {
    const total = opportunities.length;
    
    return {
      totalOpportunities: total,
      averageScore: Math.round(
        opportunities.reduce((sum, o) => sum + o.score, 0) / total
      ),
      totalEstimatedValue: opportunities.reduce((sum, o) => sum + (o.estimatedValue || 0), 0),
      totalEstimatedCost: opportunities.reduce((sum, o) => sum + (o.estimatedCost || 0), 0),
      byTier: {
        tier1: opportunities.filter(o => o.publisherTier === PublisherTier.TIER_1).length,
        tier2: opportunities.filter(o => o.publisherTier === PublisherTier.TIER_2).length,
        tier3: opportunities.filter(o => o.publisherTier === PublisherTier.TIER_3).length,
        tier4: opportunities.filter(o => o.publisherTier === PublisherTier.TIER_4).length,
      },
      byType: Object.values(LinkType).reduce((acc, type) => {
        acc[type] = opportunities.filter(o => o.linkType === type).length;
        return acc;
      }, {} as Record<string, number>),
      competitorGapCount: opportunities.filter(o => o.isCompetitorLink).length,
    };
  }
}
