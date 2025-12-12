/**
 * @fileoverview Content Analysis Service
 * 
 * Orchestrates content quality analysis combining multiple metrics:
 * - Readability (Flesch-Kincaid, Gunning Fog, SMOG)
 * - SEO optimization (keyword density, meta tags, headings)
 * - Semantic coherence (topic consistency, entity coverage)
 * - Technical SEO (word count, internal/external links)
 */

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository } from 'typeorm';
import { Queue } from 'bullmq';
import { ContentAnalysis, AnalysisStatus } from './entities/content-analysis.entity';
import { ContentScore } from './entities/content-score.entity';
import { ContentQualityService } from './services/content-quality.service';
import { ReadabilityService } from './services/readability.service';
import { KeywordDensityService } from './services/keyword-density.service';
import { SemanticAnalysisService } from './services/semantic-analysis.service';
import { 
  AnalyzeContentDto, 
  AnalyzeUrlDto, 
  ContentAnalysisResultDto,
  ContentScoreBreakdownDto 
} from './dto/content-analysis.dto';

export interface AnalysisOptions {
  includeReadability?: boolean;
  includeKeywordAnalysis?: boolean;
  includeSemanticAnalysis?: boolean;
  includeTechnicalSeo?: boolean;
  targetKeywords?: string[];
  competitorUrls?: string[];
}

@Injectable()
export class ContentAnalysisService {
  private readonly logger = new Logger(ContentAnalysisService.name);

  constructor(
    @InjectRepository(ContentAnalysis)
    private readonly analysisRepo: Repository<ContentAnalysis>,
    @InjectRepository(ContentScore)
    private readonly scoreRepo: Repository<ContentScore>,
    @InjectQueue('content-analysis')
    private readonly analysisQueue: Queue,
    private readonly qualityService: ContentQualityService,
    private readonly readabilityService: ReadabilityService,
    private readonly keywordService: KeywordDensityService,
    private readonly semanticService: SemanticAnalysisService,
  ) {}

  /**
   * Analyze content from raw text
   */
  async analyzeContent(
    dto: AnalyzeContentDto,
    tenantId: string,
    userId: string,
  ): Promise<ContentAnalysisResultDto> {
    this.logger.log(`Analyzing content for tenant ${tenantId}`);

    // Create analysis record
    const analysis = this.analysisRepo.create({
      tenantId,
      userId,
      sourceType: 'TEXT',
      sourceContent: dto.content,
      targetKeywords: dto.targetKeywords || [],
      status: AnalysisStatus.PROCESSING,
    });
    await this.analysisRepo.save(analysis);

    try {
      // Run all analysis in parallel
      const [readability, keywords, semantic, technical] = await Promise.all([
        this.readabilityService.analyze(dto.content),
        this.keywordService.analyze(dto.content, dto.targetKeywords || []),
        this.semanticService.analyze(dto.content),
        this.qualityService.analyzeTechnical(dto.content),
      ]);

      // Calculate composite scores
      const scores = this.calculateCompositeScores({
        readability,
        keywords,
        semantic,
        technical,
      });

      // Save scores
      const scoreEntity = this.scoreRepo.create({
        analysisId: analysis.id,
        overallScore: scores.overall,
        readabilityScore: scores.readability,
        seoScore: scores.seo,
        semanticScore: scores.semantic,
        technicalScore: scores.technical,
        breakdown: scores.breakdown,
      });
      await this.scoreRepo.save(scoreEntity);

      // Update analysis status
      analysis.status = AnalysisStatus.COMPLETED;
      analysis.completedAt = new Date();
      await this.analysisRepo.save(analysis);

      return {
        id: analysis.id,
        status: analysis.status,
        scores: {
          overall: scores.overall,
          readability: scores.readability,
          seo: scores.seo,
          semantic: scores.semantic,
          technical: scores.technical,
        },
        breakdown: scores.breakdown,
        recommendations: this.generateRecommendations(scores),
        metadata: {
          wordCount: technical.wordCount,
          sentenceCount: technical.sentenceCount,
          paragraphCount: technical.paragraphCount,
          readingTime: Math.ceil(technical.wordCount / 200),
        },
      };
    } catch (error) {
      analysis.status = AnalysisStatus.FAILED;
      analysis.error = error.message;
      await this.analysisRepo.save(analysis);
      throw error;
    }
  }

  /**
   * Analyze content from URL
   */
  async analyzeUrl(
    dto: AnalyzeUrlDto,
    tenantId: string,
    userId: string,
  ): Promise<{ jobId: string; analysisId: string }> {
    this.logger.log(`Queueing URL analysis for ${dto.url}`);

    // Create analysis record
    const analysis = this.analysisRepo.create({
      tenantId,
      userId,
      sourceType: 'URL',
      sourceUrl: dto.url,
      targetKeywords: dto.targetKeywords || [],
      status: AnalysisStatus.QUEUED,
    });
    await this.analysisRepo.save(analysis);

    // Queue the job
    const job = await this.analysisQueue.add('analyze-url', {
      analysisId: analysis.id,
      url: dto.url,
      options: dto.options || {},
    }, {
      priority: dto.priority === 'high' ? 1 : 5,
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
  ): Promise<ContentAnalysis> {
    const analysis = await this.analysisRepo.findOne({
      where: { id: analysisId, tenantId },
      relations: ['scores'],
    });

    if (!analysis) {
      throw new NotFoundException(`Analysis ${analysisId} not found`);
    }

    return analysis;
  }

  /**
   * Get analysis history for a project
   */
  async getAnalysisHistory(
    tenantId: string,
    options: {
      projectId?: string;
      limit?: number;
      offset?: number;
      status?: AnalysisStatus;
    },
  ): Promise<{ items: ContentAnalysis[]; total: number }> {
    const qb = this.analysisRepo
      .createQueryBuilder('analysis')
      .where('analysis.tenantId = :tenantId', { tenantId })
      .leftJoinAndSelect('analysis.scores', 'scores')
      .orderBy('analysis.createdAt', 'DESC');

    if (options.projectId) {
      qb.andWhere('analysis.projectId = :projectId', { projectId: options.projectId });
    }

    if (options.status) {
      qb.andWhere('analysis.status = :status', { status: options.status });
    }

    const [items, total] = await qb
      .skip(options.offset || 0)
      .take(options.limit || 20)
      .getManyAndCount();

    return { items, total };
  }

  /**
   * Compare content against competitors
   */
  async compareWithCompetitors(
    analysisId: string,
    competitorUrls: string[],
    tenantId: string,
  ): Promise<{
    comparison: Array<{
      url: string;
      scores: ContentScoreBreakdownDto;
      gaps: string[];
    }>;
    recommendations: string[];
  }> {
    const analysis = await this.getAnalysis(analysisId, tenantId);
    
    // Queue competitor analysis
    const competitorJobs = competitorUrls.map(url =>
      this.analysisQueue.add('analyze-competitor', {
        parentAnalysisId: analysisId,
        url,
        tenantId,
      })
    );

    // Return job IDs for tracking
    const jobs = await Promise.all(competitorJobs);
    
    return {
      comparison: [], // Will be populated when jobs complete
      recommendations: [
        'Competitor analysis queued. Results will be available shortly.',
      ],
    };
  }

  /**
   * Calculate composite scores from individual analyses
   */
  private calculateCompositeScores(results: {
    readability: any;
    keywords: any;
    semantic: any;
    technical: any;
  }): {
    overall: number;
    readability: number;
    seo: number;
    semantic: number;
    technical: number;
    breakdown: ContentScoreBreakdownDto;
  } {
    // Weights for different factors
    const weights = {
      readability: 0.2,
      seo: 0.35,
      semantic: 0.25,
      technical: 0.2,
    };

    const readabilityScore = this.normalizeScore(results.readability.score);
    const seoScore = this.normalizeScore(results.keywords.score);
    const semanticScore = this.normalizeScore(results.semantic.score);
    const technicalScore = this.normalizeScore(results.technical.score);

    const overall = Math.round(
      readabilityScore * weights.readability +
      seoScore * weights.seo +
      semanticScore * weights.semantic +
      technicalScore * weights.technical
    );

    return {
      overall,
      readability: readabilityScore,
      seo: seoScore,
      semantic: semanticScore,
      technical: technicalScore,
      breakdown: {
        readability: {
          fleschKincaid: results.readability.fleschKincaid,
          gunningFog: results.readability.gunningFog,
          smog: results.readability.smog,
          averageSentenceLength: results.readability.avgSentenceLength,
        },
        seo: {
          keywordDensity: results.keywords.density,
          keywordInTitle: results.keywords.inTitle,
          keywordInFirstParagraph: results.keywords.inFirstParagraph,
          keywordInHeadings: results.keywords.inHeadings,
          internalLinks: results.technical.internalLinks,
          externalLinks: results.technical.externalLinks,
        },
        semantic: {
          topicCoherence: results.semantic.topicCoherence,
          entityCoverage: results.semantic.entityCoverage,
          sentimentScore: results.semantic.sentiment,
        },
        technical: {
          wordCount: results.technical.wordCount,
          paragraphCount: results.technical.paragraphCount,
          headingStructure: results.technical.headingStructure,
          imageAltTags: results.technical.imageAltTags,
        },
      },
    };
  }

  /**
   * Normalize score to 0-100 range
   */
  private normalizeScore(score: number): number {
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Generate actionable recommendations based on scores
   */
  private generateRecommendations(scores: {
    overall: number;
    readability: number;
    seo: number;
    semantic: number;
    technical: number;
    breakdown: ContentScoreBreakdownDto;
  }): string[] {
    const recommendations: string[] = [];

    // Readability recommendations
    if (scores.readability < 60) {
      recommendations.push(
        'Improve readability by using shorter sentences and simpler words.',
        `Current Flesch-Kincaid grade: ${scores.breakdown.readability.fleschKincaid}. Target: 8-10.`
      );
    }

    // SEO recommendations
    if (scores.seo < 70) {
      if (!scores.breakdown.seo.keywordInTitle) {
        recommendations.push('Include your primary keyword in the title.');
      }
      if (!scores.breakdown.seo.keywordInFirstParagraph) {
        recommendations.push('Add your primary keyword to the first paragraph.');
      }
      if (scores.breakdown.seo.keywordDensity < 0.5) {
        recommendations.push('Increase keyword density slightly (target: 1-2%).');
      } else if (scores.breakdown.seo.keywordDensity > 3) {
        recommendations.push('Reduce keyword density to avoid over-optimization.');
      }
    }

    // Semantic recommendations
    if (scores.semantic < 65) {
      recommendations.push(
        'Improve topic coherence by staying focused on your main subject.',
        'Add more relevant entities and concepts related to your topic.'
      );
    }

    // Technical recommendations
    if (scores.technical < 70) {
      if (scores.breakdown.technical.wordCount < 800) {
        recommendations.push('Consider expanding content to at least 1,000 words for better ranking.');
      }
      if (scores.breakdown.technical.headingStructure.h2Count < 2) {
        recommendations.push('Add more H2 subheadings to improve content structure.');
      }
    }

    // Link recommendations
    if (scores.breakdown.seo.internalLinks < 2) {
      recommendations.push('Add internal links to related content on your site.');
    }
    if (scores.breakdown.seo.externalLinks < 1) {
      recommendations.push('Consider adding authoritative external references.');
    }

    return recommendations;
  }
}
