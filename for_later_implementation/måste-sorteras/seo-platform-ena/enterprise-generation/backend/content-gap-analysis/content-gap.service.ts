/**
 * @fileoverview Content Gap Service
 * 
 * THE SEMANTIC GAP ERASER - Core Implementation
 * 
 * Workflow:
 * 1. Fetch target URL content
 * 2. Query SERP for keyword, get top 3 competitors
 * 3. Fetch competitor content
 * 4. SIE-X analyzes all content for entities
 * 5. Find entities present in 2+ competitors but missing from target
 * 6. BACOWR generates "patch" content with missing entities
 * 7. Return patch with integration suggestions
 */

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository } from 'typeorm';
import { Queue } from 'bullmq';
import { ContentGap, GapStatus, GapSeverity } from './entities/content-gap.entity';
import { GapAnalysis, AnalysisType } from './entities/gap-analysis.entity';
import { SieXClientService, SieXEntity } from '../integrations/sie-x/sie-x-client.service';
import { BacowrClientService } from '../integrations/bacowr/bacowr-client.service';
import { SerpClientService } from '../integrations/serp/serp-client.service';
import {
  AnalyzeGapDto,
  GapAnalysisResultDto,
  GeneratePatchDto,
  PatchResultDto,
} from './dto/content-gap.dto';

export interface CompetitorAnalysis {
  url: string;
  title: string;
  entities: SieXEntity[];
  wordCount: number;
}

export interface GapRecommendation {
  entity: string;
  type: string;
  importance: 'critical' | 'high' | 'medium' | 'low';
  presentInCompetitors: number;
  suggestedContext: string;
  reason: string;
}

@Injectable()
export class ContentGapService {
  private readonly logger = new Logger(ContentGapService.name);

  constructor(
    @InjectRepository(ContentGap)
    private readonly gapRepo: Repository<ContentGap>,
    @InjectRepository(GapAnalysis)
    private readonly analysisRepo: Repository<GapAnalysis>,
    @InjectQueue('gap-analysis')
    private readonly gapQueue: Queue,
    private readonly sieX: SieXClientService,
    private readonly bacowr: BacowrClientService,
    private readonly serp: SerpClientService,
  ) {}

  /**
   * Analyze content gaps for a target URL
   */
  async analyzeGaps(
    dto: AnalyzeGapDto,
    tenantId: string,
    userId: string,
  ): Promise<GapAnalysisResultDto> {
    this.logger.log(`Analyzing gaps for ${dto.targetUrl} [keyword: ${dto.keyword}]`);

    // Create analysis record
    const analysis = this.analysisRepo.create({
      tenantId,
      userId,
      targetUrl: dto.targetUrl,
      keyword: dto.keyword,
      type: AnalysisType.FULL,
      status: 'processing',
    });
    await this.analysisRepo.save(analysis);

    try {
      // Step 1: Fetch target content
      const targetContent = await this.fetchContent(dto.targetUrl);
      if (!targetContent) {
        throw new BadRequestException('Could not fetch target URL content');
      }

      // Step 2: Get SERP competitors
      const competitors = dto.competitorUrls?.length
        ? dto.competitorUrls
        : await this.getTopCompetitors(dto.keyword, dto.targetUrl, 3);

      this.logger.debug(`Analyzing against ${competitors.length} competitors`);

      // Step 3: Fetch competitor content
      const competitorContents = await Promise.all(
        competitors.map(async (url) => ({
          url,
          content: await this.fetchContent(url),
        }))
      );

      // Step 4: SIE-X entity extraction for all
      const [targetAnalysis, ...competitorAnalyses] = await Promise.all([
        this.sieX.analyzeContent({ content: targetContent, extractEntities: true }),
        ...competitorContents.map(c =>
          this.sieX.analyzeContent({ content: c.content || '', extractEntities: true })
        ),
      ]);

      // Step 5: Find missing entities
      const gaps = this.identifyGaps(
        targetAnalysis.entities,
        competitorAnalyses.map((a, i) => ({
          url: competitors[i],
          entities: a.entities,
        })),
        dto.minCompetitorPresence || 2,
      );

      // Step 6: Calculate scores
      const coverageScore = this.calculateCoverageScore(
        targetAnalysis.entities,
        competitorAnalyses.flatMap(a => a.entities),
      );

      // Step 7: Generate recommendations
      const recommendations = this.generateRecommendations(gaps);

      // Save gaps
      const savedGaps = await Promise.all(
        gaps.map(gap => this.gapRepo.save(
          this.gapRepo.create({
            analysisId: analysis.id,
            tenantId,
            entityText: gap.entity,
            entityType: gap.type,
            severity: gap.importance as GapSeverity,
            presentInCompetitors: gap.presentInCompetitors,
            suggestedContext: gap.suggestedContext,
            status: GapStatus.IDENTIFIED,
          })
        ))
      );

      // Update analysis
      analysis.status = 'completed';
      analysis.completedAt = new Date();
      analysis.result = {
        targetEntityCount: targetAnalysis.entities.length,
        totalGapsFound: gaps.length,
        coverageScore,
        criticalGaps: gaps.filter(g => g.importance === 'critical').length,
      };
      await this.analysisRepo.save(analysis);

      return {
        analysisId: analysis.id,
        targetUrl: dto.targetUrl,
        keyword: dto.keyword,
        coverageScore,
        targetEntities: targetAnalysis.entities.map(e => ({
          text: e.text,
          type: e.type,
          confidence: e.confidence,
        })),
        competitors: competitorContents.map((c, i) => ({
          url: c.url,
          entityCount: competitorAnalyses[i].entities.length,
        })),
        gaps: gaps.map(g => ({
          entity: g.entity,
          type: g.type,
          importance: g.importance,
          presentIn: g.presentInCompetitors,
          reason: g.reason,
        })),
        recommendations,
        totalGaps: gaps.length,
        criticalGaps: gaps.filter(g => g.importance === 'critical').length,
        estimatedImprovementPotential: Math.min(30, gaps.length * 2),
      };

    } catch (error) {
      analysis.status = 'failed';
      analysis.error = error.message;
      await this.analysisRepo.save(analysis);
      throw error;
    }
  }

  /**
   * Generate content patch to fill gaps
   */
  async generatePatch(
    dto: GeneratePatchDto,
    tenantId: string,
  ): Promise<PatchResultDto> {
    this.logger.log(`Generating patch for ${dto.gapIds.length} gaps`);

    // Get gaps
    const gaps = await this.gapRepo.find({
      where: dto.gapIds.map(id => ({ id, tenantId })),
    });

    if (gaps.length === 0) {
      throw new NotFoundException('No gaps found');
    }

    // Get analysis for context
    const analysis = await this.analysisRepo.findOne({
      where: { id: gaps[0].analysisId },
    });

    // Prepare missing entities
    const missingEntities = gaps.map(g => g.entityText);

    // Generate patch via BACOWR
    const patch = await this.bacowr.patchContent({
      existingContent: dto.existingContent || '',
      missingEntities,
      keyword: analysis?.keyword || dto.keyword || '',
      insertionPoint: dto.insertionPoint || 'auto',
    });

    // Update gap statuses
    await Promise.all(
      gaps.map(gap =>
        this.gapRepo.update(gap.id, {
          status: GapStatus.PATCH_GENERATED,
          patchContent: patch.content,
        })
      )
    );

    return {
      heading: patch.heading,
      content: patch.content,
      integratedEntities: patch.integratedEntities,
      placementSuggestion: patch.placementSuggestion,
      wordCount: patch.content.split(/\s+/).length,
      estimatedReadingTime: Math.ceil(patch.content.split(/\s+/).length / 200),
      gapsAddressed: gaps.map(g => g.entityText),
    };
  }

  /**
   * Queue gap analysis for background processing
   */
  async queueAnalysis(
    dto: AnalyzeGapDto,
    tenantId: string,
    userId: string,
  ): Promise<{ jobId: string; analysisId: string }> {
    const analysis = this.analysisRepo.create({
      tenantId,
      userId,
      targetUrl: dto.targetUrl,
      keyword: dto.keyword,
      type: AnalysisType.FULL,
      status: 'queued',
    });
    await this.analysisRepo.save(analysis);

    const job = await this.gapQueue.add('analyze', {
      analysisId: analysis.id,
      dto,
      tenantId,
      userId,
    });

    return {
      jobId: job.id,
      analysisId: analysis.id,
    };
  }

  /**
   * Get analysis by ID
   */
  async getAnalysis(
    analysisId: string,
    tenantId: string,
  ): Promise<GapAnalysis> {
    const analysis = await this.analysisRepo.findOne({
      where: { id: analysisId, tenantId },
    });

    if (!analysis) {
      throw new NotFoundException(`Analysis ${analysisId} not found`);
    }

    return analysis;
  }

  /**
   * Get gaps for an analysis
   */
  async getGaps(
    analysisId: string,
    tenantId: string,
  ): Promise<ContentGap[]> {
    return this.gapRepo.find({
      where: { analysisId, tenantId },
      order: {
        severity: 'ASC', // Critical first
        presentInCompetitors: 'DESC',
      },
    });
  }

  /**
   * Mark gap as addressed
   */
  async markGapAddressed(
    gapId: string,
    tenantId: string,
  ): Promise<ContentGap> {
    const gap = await this.gapRepo.findOne({
      where: { id: gapId, tenantId },
    });

    if (!gap) {
      throw new NotFoundException(`Gap ${gapId} not found`);
    }

    gap.status = GapStatus.ADDRESSED;
    gap.addressedAt = new Date();
    return this.gapRepo.save(gap);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Fetch content from URL
   */
  private async fetchContent(url: string): Promise<string | null> {
    try {
      // Use crawler service or HTTP fetch
      // For now, return placeholder - actual implementation would use crawler module
      return `Content from ${url}`;
    } catch (error) {
      this.logger.warn(`Failed to fetch ${url}: ${error.message}`);
      return null;
    }
  }

  /**
   * Get top competitors from SERP
   */
  private async getTopCompetitors(
    keyword: string,
    excludeUrl: string,
    count: number,
  ): Promise<string[]> {
    try {
      const serpResults = await this.serp.search(keyword, { limit: count + 3 });
      return serpResults
        .filter(r => !r.url.includes(new URL(excludeUrl).hostname))
        .slice(0, count)
        .map(r => r.url);
    } catch (error) {
      this.logger.warn(`SERP fetch failed: ${error.message}`);
      return [];
    }
  }

  /**
   * Identify gaps between target and competitors
   */
  private identifyGaps(
    targetEntities: SieXEntity[],
    competitorData: Array<{ url: string; entities: SieXEntity[] }>,
    minPresence: number,
  ): GapRecommendation[] {
    const targetEntityTexts = new Set(
      targetEntities.map(e => e.text.toLowerCase())
    );

    // Count entity presence across competitors
    const entityPresence = new Map<string, {
      entity: SieXEntity;
      competitorCount: number;
      avgConfidence: number;
    }>();

    for (const competitor of competitorData) {
      for (const entity of competitor.entities) {
        const key = entity.text.toLowerCase();
        if (!targetEntityTexts.has(key)) {
          const existing = entityPresence.get(key);
          if (existing) {
            existing.competitorCount++;
            existing.avgConfidence = (existing.avgConfidence + entity.confidence) / 2;
          } else {
            entityPresence.set(key, {
              entity,
              competitorCount: 1,
              avgConfidence: entity.confidence,
            });
          }
        }
      }
    }

    // Filter by minimum presence and convert to recommendations
    const gaps: GapRecommendation[] = [];

    for (const [key, data] of entityPresence) {
      if (data.competitorCount >= minPresence) {
        const importance = this.calculateImportance(
          data.competitorCount,
          competitorData.length,
          data.avgConfidence,
        );

        gaps.push({
          entity: data.entity.text,
          type: data.entity.type,
          importance,
          presentInCompetitors: data.competitorCount,
          suggestedContext: this.generateSuggestedContext(data.entity),
          reason: `Present in ${data.competitorCount}/${competitorData.length} competitors`,
        });
      }
    }

    // Sort by importance
    return gaps.sort((a, b) => {
      const order = { critical: 0, high: 1, medium: 2, low: 3 };
      return order[a.importance] - order[b.importance];
    });
  }

  /**
   * Calculate importance level
   */
  private calculateImportance(
    competitorCount: number,
    totalCompetitors: number,
    confidence: number,
  ): 'critical' | 'high' | 'medium' | 'low' {
    const presenceRatio = competitorCount / totalCompetitors;

    if (presenceRatio >= 1 && confidence >= 0.8) return 'critical';
    if (presenceRatio >= 0.66 && confidence >= 0.6) return 'high';
    if (presenceRatio >= 0.5) return 'medium';
    return 'low';
  }

  /**
   * Generate suggested context for entity
   */
  private generateSuggestedContext(entity: SieXEntity): string {
    const templates: Record<string, string> = {
      PERSON: `Consider mentioning ${entity.text} and their contribution to the topic.`,
      ORG: `Include information about ${entity.text} and their role in the industry.`,
      LOCATION: `Reference ${entity.text} to provide geographic context.`,
      PRODUCT: `Discuss ${entity.text} as a relevant example or comparison.`,
      CONCEPT: `Explain the concept of ${entity.text} to improve comprehensiveness.`,
      EVENT: `Mention ${entity.text} to provide timely context.`,
    };

    return templates[entity.type] || `Add content about ${entity.text}.`;
  }

  /**
   * Calculate coverage score
   */
  private calculateCoverageScore(
    targetEntities: SieXEntity[],
    allCompetitorEntities: SieXEntity[],
  ): number {
    if (allCompetitorEntities.length === 0) return 100;

    const targetSet = new Set(targetEntities.map(e => e.text.toLowerCase()));
    const uniqueCompetitorEntities = new Set(
      allCompetitorEntities.map(e => e.text.toLowerCase())
    );

    let covered = 0;
    for (const entity of uniqueCompetitorEntities) {
      if (targetSet.has(entity)) covered++;
    }

    return Math.round((covered / uniqueCompetitorEntities.size) * 100);
  }

  /**
   * Generate actionable recommendations
   */
  private generateRecommendations(gaps: GapRecommendation[]): string[] {
    const recommendations: string[] = [];

    const critical = gaps.filter(g => g.importance === 'critical');
    const high = gaps.filter(g => g.importance === 'high');

    if (critical.length > 0) {
      recommendations.push(
        `🚨 Address ${critical.length} critical gaps immediately: ` +
        critical.slice(0, 3).map(g => g.entity).join(', ')
      );
    }

    if (high.length > 0) {
      recommendations.push(
        `⚠️ Consider adding ${high.length} high-priority entities for competitive parity`
      );
    }

    if (gaps.length > 10) {
      recommendations.push(
        'Content significantly lacks entity coverage compared to competitors. ' +
        'Consider comprehensive rewrite.'
      );
    }

    if (gaps.length === 0) {
      recommendations.push(
        '✅ Content has good entity coverage. Focus on depth and quality improvements.'
      );
    }

    return recommendations;
  }
}
