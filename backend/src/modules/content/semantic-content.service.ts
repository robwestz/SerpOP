import { Injectable, Logger } from '@nestjs/common';
import { SeiXService } from '../sei-x/sei-x.service';
import { Neo4jService } from '../sei-x/neo4j.service';

/**
 * Semantic Content Service
 * Provides AI-powered semantic content analysis using SEI-X
 */
@Injectable()
export class SemanticContentService {
  private readonly logger = new Logger(SemanticContentService.name);

  constructor(
    private seiXService: SeiXService,
    private neo4jService: Neo4jService,
  ) {}

  /**
   * Perform deep semantic analysis of content
   */
  async analyzeContentSemantics(
    content: string,
    options?: {
      targetKeyword?: string;
      language?: string;
      extractEntities?: boolean;
    },
  ): Promise<{
    keywords: Array<{
      keyword: string;
      confidence: number;
      category?: string;
      relevance?: number;
    }>;
    topics: string[];
    semanticScore: number;
    contentQuality: {
      coherence: number;
      topicCoverage: number;
      semanticDensity: number;
    };
    recommendations: string[];
  }> {
    this.logger.log('Performing semantic content analysis');

    // Extract semantic keywords using hybrid analysis
    const extraction = await this.seiXService.hybridAnalysis({
      text: content,
      transformers: ['seo', 'content', 'marketing'],
      language: options?.language || 'en',
    });

    // Calculate keyword relevance to target keyword if provided
    let keywordsWithRelevance = extraction.keywords;
    if (options?.targetKeyword) {
      keywordsWithRelevance = await this.calculateKeywordRelevance(
        extraction.keywords,
        options.targetKeyword,
      );
    }

    // Extract main topics
    const topics = this.extractTopics(extraction.keywords);

    // Calculate semantic quality scores
    const contentQuality = this.calculateContentQuality(extraction, content);

    // Generate semantic recommendations
    const recommendations = this.generateSemanticRecommendations(
      extraction,
      contentQuality,
      options?.targetKeyword,
    );

    // Calculate overall semantic score
    const semanticScore = this.calculateSemanticScore(contentQuality, keywordsWithRelevance);

    return {
      keywords: keywordsWithRelevance,
      topics,
      semanticScore,
      contentQuality,
      recommendations,
    };
  }

  /**
   * Analyze content gap between your content and target keyword
   */
  async analyzeContentGap(
    yourContent: string,
    targetKeyword: string,
    competitorContent?: string[],
  ): Promise<{
    missingKeywords: string[];
    weakTopics: string[];
    strengthScore: number;
    gapAnalysis: {
      semanticCoverage: number;
      topicDepth: number;
      competitiveScore: number;
    };
    recommendations: string[];
  }> {
    this.logger.log(`Analyzing content gap for keyword: ${targetKeyword}`);

    // Analyze your content
    const yourAnalysis = await this.seiXService.extractKeywords({
      text: yourContent,
      transformer: 'seo',
      maxKeywords: 50,
    });

    // Analyze ideal keyword context
    const targetAnalysis = await this.seiXService.extractKeywords({
      text: `${targetKeyword} guide tutorial tips best practices`,
      transformer: 'seo',
      maxKeywords: 30,
    });

    // Find missing keywords
    const yourKeywords = new Set(yourAnalysis.keywords.map((k) => k.keyword.toLowerCase()));
    const missingKeywords = targetAnalysis.keywords
      .filter((k) => !yourKeywords.has(k.keyword.toLowerCase()))
      .map((k) => k.keyword);

    // Analyze competitor content if provided
    let competitiveScore = 0.5;
    if (competitorContent && competitorContent.length > 0) {
      const competitorAnalyses = await Promise.all(
        competitorContent.map((content) =>
          this.seiXService.extractKeywords({
            text: content,
            transformer: 'seo',
            maxKeywords: 50,
          }),
        ),
      );

      // Calculate how well you cover competitor topics
      const competitorKeywords = new Set(
        competitorAnalyses.flatMap((a) => a.keywords.map((k) => k.keyword.toLowerCase())),
      );
      const coverage = Array.from(yourKeywords).filter((k) => competitorKeywords.has(k)).length;
      competitiveScore = Math.min(1, coverage / Math.max(competitorKeywords.size, 1));
    }

    // Calculate semantic coverage
    const semanticCoverage = 1 - missingKeywords.length / targetAnalysis.keywords.length;

    // Identify weak topics (topics with low confidence)
    const weakTopics = yourAnalysis.keywords
      .filter((k) => k.confidence < 0.6)
      .map((k) => k.keyword)
      .slice(0, 5);

    const recommendations = this.generateGapRecommendations(
      missingKeywords,
      weakTopics,
      competitiveScore,
    );

    return {
      missingKeywords: missingKeywords.slice(0, 10),
      weakTopics,
      strengthScore: (semanticCoverage + competitiveScore) / 2,
      gapAnalysis: {
        semanticCoverage,
        topicDepth: 1 - weakTopics.length / yourAnalysis.keywords.length,
        competitiveScore,
      },
      recommendations,
    };
  }

  /**
   * Compare content similarity between two pieces
   */
  async compareContent(
    content1: string,
    content2: string,
  ): Promise<{
    similarityScore: number;
    sharedKeywords: string[];
    uniqueKeywords1: string[];
    uniqueKeywords2: string[];
    analysis: string;
  }> {
    this.logger.log('Comparing two pieces of content');

    // Calculate overall similarity
    const similarity = await this.seiXService.calculateSimilarity({
      text1: content1,
      text2: content2,
    });

    // Extract keywords from both
    const [keywords1, keywords2] = await Promise.all([
      this.seiXService.extractKeywords({ text: content1, maxKeywords: 30 }),
      this.seiXService.extractKeywords({ text: content2, maxKeywords: 30 }),
    ]);

    const set1 = new Set(keywords1.keywords.map((k) => k.keyword.toLowerCase()));
    const set2 = new Set(keywords2.keywords.map((k) => k.keyword.toLowerCase()));

    const sharedKeywords = Array.from(set1).filter((k) => set2.has(k));
    const uniqueKeywords1 = Array.from(set1).filter((k) => !set2.has(k));
    const uniqueKeywords2 = Array.from(set2).filter((k) => !set1.has(k));

    // Generate analysis
    let analysis = '';
    if (similarity.score > 0.8) {
      analysis = 'Very similar content - high risk of content duplication';
    } else if (similarity.score > 0.6) {
      analysis = 'Moderately similar - consider differentiating more';
    } else if (similarity.score > 0.4) {
      analysis = 'Some overlap - good balance of shared and unique topics';
    } else {
      analysis = 'Distinct content - covers different aspects of the topic';
    }

    return {
      similarityScore: similarity.score,
      sharedKeywords,
      uniqueKeywords1: uniqueKeywords1.slice(0, 10),
      uniqueKeywords2: uniqueKeywords2.slice(0, 10),
      analysis,
    };
  }

  /**
   * Generate content optimization suggestions using AI
   */
  async generateOptimizationSuggestions(
    content: string,
    targetKeyword: string,
  ): Promise<{
    suggestions: Array<{
      type: string;
      priority: 'high' | 'medium' | 'low';
      suggestion: string;
      impact: string;
    }>;
    overallScore: number;
  }> {
    this.logger.log('Generating content optimization suggestions');

    const analysis = await this.analyzeContentSemantics(content, { targetKeyword });

    const suggestions: Array<{
      type: string;
      priority: 'high' | 'medium' | 'low';
      suggestion: string;
      impact: string;
    }> = [];

    // Check semantic density
    if (analysis.contentQuality.semanticDensity < 0.5) {
      suggestions.push({
        type: 'semantic_density',
        priority: 'high',
        suggestion: 'Increase semantic keyword density. Add more related terms and concepts.',
        impact: 'Improves topic authority and semantic relevance',
      });
    }

    // Check topic coverage
    if (analysis.contentQuality.topicCoverage < 0.6) {
      suggestions.push({
        type: 'topic_coverage',
        priority: 'high',
        suggestion: `Expand coverage of key topics: ${analysis.topics.slice(0, 3).join(', ')}`,
        impact: 'Provides more comprehensive content',
      });
    }

    // Check coherence
    if (analysis.contentQuality.coherence < 0.7) {
      suggestions.push({
        type: 'coherence',
        priority: 'medium',
        suggestion: 'Improve content flow and logical connections between sections',
        impact: 'Enhances readability and user engagement',
      });
    }

    // Check keyword relevance
    const relevantKeywords = analysis.keywords.filter((k) => (k.relevance || 0) > 0.7);
    if (relevantKeywords.length < 5) {
      suggestions.push({
        type: 'keyword_relevance',
        priority: 'high',
        suggestion: `Add more keywords related to "${targetKeyword}"`,
        impact: 'Strengthens topical relevance',
      });
    }

    return {
      suggestions,
      overallScore: analysis.semanticScore,
    };
  }

  /**
   * Calculate keyword relevance to target keyword
   */
  private async calculateKeywordRelevance(
    keywords: Array<{ keyword: string; confidence: number; category?: string }>,
    targetKeyword: string,
  ): Promise<
    Array<{
      keyword: string;
      confidence: number;
      category?: string;
      relevance: number;
    }>
  > {
    const keywordsWithRelevance = await Promise.all(
      keywords.map(async (kw) => {
        const similarity = await this.seiXService.calculateSimilarity({
          text1: kw.keyword,
          text2: targetKeyword,
        });

        return {
          ...kw,
          relevance: similarity.score,
        };
      }),
    );

    return keywordsWithRelevance.sort((a, b) => b.relevance - a.relevance);
  }

  /**
   * Extract main topics from keywords
   */
  private extractTopics(
    keywords: Array<{ keyword: string; confidence: number; category?: string }>,
  ): string[] {
    // Group by category and take top categories
    const categoryMap = new Map<string, number>();

    keywords.forEach((kw) => {
      const category = kw.category || 'general';
      categoryMap.set(category, (categoryMap.get(category) || 0) + kw.confidence);
    });

    return Array.from(categoryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category]) => category);
  }

  /**
   * Calculate content quality metrics
   */
  private calculateContentQuality(
    extraction: any,
    content: string,
  ): {
    coherence: number;
    topicCoverage: number;
    semanticDensity: number;
  } {
    const wordCount = content.split(/\s+/).length;
    const keywordCount = extraction.keywords.length;

    // Semantic density: ratio of unique keywords to words
    const semanticDensity = Math.min(1, keywordCount / (wordCount / 100));

    // Topic coverage: diversity of categories
    const uniqueCategories = new Set(extraction.keywords.map((k: any) => k.category)).size;
    const topicCoverage = Math.min(1, uniqueCategories / 5);

    // Coherence: based on relationship strength
    const avgRelationshipWeight =
      extraction.relationships?.reduce((sum: number, r: any) => sum + r.weight, 0) /
        (extraction.relationships?.length || 1) || 0.5;
    const coherence = avgRelationshipWeight;

    return {
      coherence: Math.max(0, Math.min(1, coherence)),
      topicCoverage: Math.max(0, Math.min(1, topicCoverage)),
      semanticDensity: Math.max(0, Math.min(1, semanticDensity)),
    };
  }

  /**
   * Generate semantic recommendations
   */
  private generateSemanticRecommendations(
    extraction: any,
    quality: any,
    targetKeyword?: string,
  ): string[] {
    const recommendations: string[] = [];

    if (quality.semanticDensity < 0.5) {
      recommendations.push('Add more semantically related keywords and phrases');
    }

    if (quality.topicCoverage < 0.6) {
      recommendations.push('Expand topic coverage to include more related concepts');
    }

    if (quality.coherence < 0.7) {
      recommendations.push('Improve logical flow and connections between topics');
    }

    if (targetKeyword) {
      const topKeywords = extraction.keywords.slice(0, 5).map((k: any) => k.keyword);
      if (!topKeywords.some((k: string) => k.toLowerCase().includes(targetKeyword.toLowerCase()))) {
        recommendations.push(`Increase focus on target keyword: "${targetKeyword}"`);
      }
    }

    return recommendations;
  }

  /**
   * Generate content gap recommendations
   */
  private generateGapRecommendations(
    missingKeywords: string[],
    weakTopics: string[],
    competitiveScore: number,
  ): string[] {
    const recommendations: string[] = [];

    if (missingKeywords.length > 5) {
      recommendations.push(
        `Add coverage of missing keywords: ${missingKeywords.slice(0, 5).join(', ')}`,
      );
    }

    if (weakTopics.length > 0) {
      recommendations.push(`Strengthen weak topics: ${weakTopics.slice(0, 3).join(', ')}`);
    }

    if (competitiveScore < 0.5) {
      recommendations.push('Content is weaker than competitors - expand depth and breadth');
    }

    return recommendations;
  }

  /**
   * Calculate overall semantic score
   */
  private calculateSemanticScore(
    quality: any,
    keywords: Array<{ confidence: number; relevance?: number }>,
  ): number {
    const avgConfidence =
      keywords.reduce((sum, k) => sum + k.confidence, 0) / (keywords.length || 1);
    const avgRelevance =
      keywords.reduce((sum, k) => sum + (k.relevance || 0), 0) / (keywords.length || 1);

    return (
      quality.coherence * 0.25 +
      quality.topicCoverage * 0.25 +
      quality.semanticDensity * 0.2 +
      avgConfidence * 0.15 +
      avgRelevance * 0.15
    );
  }
}
