import {
  Resolver,
  Query,
  Mutation,
  Args,
  ID,
  Int,
  ResolveField,
  Parent,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../guards/gql-auth.guard';
import {
  ContentAnalysisType,
  ContentGapType,
  ContentStrategyType,
} from '../schemas/content.schema';
import { ContentQualityService } from '../../content-analysis/content-quality.service';
import { ContentGapAnalyzerService } from '../../content-gap-analysis/content-gap-analyzer.service';

/**
 * Content Resolver
 * GraphQL resolver for content analysis operations
 */
@Resolver(() => ContentAnalysisType)
@UseGuards(GqlAuthGuard)
export class ContentResolver {
  constructor(
    private contentQualityService: ContentQualityService,
    private gapAnalyzer: ContentGapAnalyzerService,
  ) {}

  /**
   * Analyze content quality
   */
  @Mutation(() => ContentAnalysisType, { name: 'analyzeContent' })
  async analyzeContent(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('url', { type: () => String }) url: string,
    @Args('content', { type: () => String }) content: string,
    @Args('targetKeyword', { type: () => String, nullable: true })
    targetKeyword?: string,
  ): Promise<ContentAnalysisType> {
    try {
      const analysis = await this.contentQualityService.analyzeContent({
        content,
        url,
        targetKeyword,
      });

      return {
        id: `analysis-${Date.now()}`,
        url,
        overallScore: analysis.score.overall,
        readabilityScore: analysis.score.readability,
        seoScore: analysis.score.seoOptimization,
        structureScore: analysis.score.structure,
        uniquenessScore: analysis.score.uniqueness,
        semanticRelevanceScore: analysis.score.semanticRelevance,
        readabilityMetrics: {
          fleschReadingEase: analysis.readability.fleschReadingEase,
          fleschKincaidGrade: analysis.readability.fleschKincaidGrade,
          smogIndex: analysis.readability.smogIndex,
          colemanLiauIndex: analysis.readability.colemanLiauIndex,
          automatedReadabilityIndex: analysis.readability.automatedReadabilityIndex,
          gunningFogIndex: analysis.readability.gunningFog,
          readingLevel: analysis.readability.readabilityLevel,
        },
        recommendations: analysis.recommendations,
        createdAt: new Date(),
      };
    } catch (error) {
      throw new Error(`Failed to analyze content: ${error.message}`);
    }
  }

  /**
   * Get content gaps
   */
  @Query(() => [ContentGapType], { name: 'contentGaps' })
  async getContentGaps(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('minOpportunityScore', { type: () => Int, nullable: true })
    minOpportunityScore?: number,
  ): Promise<ContentGapType[]> {
    try {
      const gaps = await this.gapAnalyzer.getGaps(projectId, {
        minOpportunityScore,
      });

      return gaps.map(gap => this.mapContentGapToType(gap));
    } catch (error) {
      throw new Error(`Failed to fetch content gaps: ${error.message}`);
    }
  }

  /**
   * Analyze content gaps mutation
   */
  @Mutation(() => [ContentGapType], { name: 'analyzeContentGaps' })
  async analyzeContentGaps(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('competitorDomains', { type: () => [String] })
    competitorDomains: string[],
    @Args('targetKeywords', { type: () => [String], nullable: true })
    targetKeywords?: string[],
  ): Promise<ContentGapType[]> {
    try {
      const result = await this.gapAnalyzer.analyzeGaps({
        projectId,
        competitorDomains,
        targetKeywords,
      });

      return result.gaps.map(gap => this.mapContentGapToType(gap));
    } catch (error) {
      throw new Error(`Failed to analyze content gaps: ${error.message}`);
    }
  }

  /**
   * Generate content strategy
   */
  @Query(() => [ContentStrategyType], { name: 'contentStrategy' })
  async getContentStrategy(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('competitorDomains', { type: () => [String] })
    competitorDomains: string[],
  ): Promise<ContentStrategyType[]> {
    try {
      const strategies = await this.gapAnalyzer.generateContentStrategy(
        projectId,
        competitorDomains,
      );

      return strategies.map(strategy => ({
        strategy: strategy.strategy,
        rationale: strategy.rationale,
        priority: strategy.priority,
        estimatedImpact: {
          traffic: strategy.estimatedImpact.traffic,
          rankings: strategy.estimatedImpact.rankings,
          conversions: strategy.estimatedImpact.conversions,
        },
        actionItems: strategy.actionItems.map(item => ({
          task: item.task,
          effort: item.effort,
          timeline: item.timeline,
        })),
        contentTypes: strategy.contentTypes,
        targetKeywords: strategy.targetKeywords,
      }));
    } catch (error) {
      throw new Error(`Failed to generate content strategy: ${error.message}`);
    }
  }

  /**
   * Mark gap as addressed
   */
  @Mutation(() => ContentGapType, { name: 'markGapAddressed' })
  async markGapAddressed(
    @Args('gapId', { type: () => ID }) gapId: string,
    @Args('contentId', { type: () => ID, nullable: true }) contentId?: string,
  ): Promise<ContentGapType> {
    try {
      const gap = await this.gapAnalyzer.markGapAddressed(gapId, contentId);
      return this.mapContentGapToType(gap);
    } catch (error) {
      throw new Error(`Failed to mark gap as addressed: ${error.message}`);
    }
  }

  /**
   * Helper method to map ContentGap entity to ContentGapType
   */
  private mapContentGapToType(gap: any): ContentGapType {
    return {
      id: gap.id,
      topic: gap.topic,
      gapType: gap.gapType,
      priority: gap.priority,
      missingKeywords: gap.missingKeywords || [],
      estimatedSearchVolume: gap.estimatedSearchVolume || 0,
      opportunityScore: gap.opportunityScore || 0,
      recommendedWordCount: gap.recommendedWordCount || null,
      competitorUrls: (gap.competitorUrls || []).map((url: any) => ({
        url: url.url || url,
        domain: url.domain || '',
        wordCount: url.wordCount || 0,
        rank: url.rank || 0,
      })),
      description: gap.description || '',
      addressed: gap.addressed || false,
    };
  }
}
