/**
 * @fileoverview Keyword Intelligence Service
 * 
 * Advanced keyword analysis and clustering:
 * - Semantic clustering using embeddings
 * - Topic modeling
 * - Intent classification
 * - SERP feature analysis
 * - Keyword difficulty prediction
 * - Content gap identification
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import {
  KeywordCluster,
  KeywordItem,
  ClusterStatus,
} from './entities/keyword-cluster.entity';
import { SieXClientService } from '../integrations/sie-x/sie-x-client.service';
import { SerpClientService } from '../integrations/serp/serp-client.service';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface ClusteringConfig {
  method: 'kmeans' | 'hierarchical' | 'dbscan';
  numClusters?: number;
  minClusterSize?: number;
  similarityThreshold?: number;
  includeIntentAnalysis?: boolean;
  includeSerpAnalysis?: boolean;
}

export interface KeywordAnalysis {
  keyword: string;
  intent: SearchIntent;
  intentConfidence: number;
  difficulty: number;
  volume?: number;
  cpc?: number;
  serpFeatures: string[];
  topicCategories: string[];
  relatedKeywords: string[];
  questions: string[];
}

export interface ClusterSummary {
  id: string;
  name: string;
  primaryKeyword: string;
  keywordCount: number;
  avgVolume: number;
  avgDifficulty: number;
  dominantIntent: SearchIntent;
  topKeywords: string[];
  suggestedContent: ContentSuggestion[];
}

export interface ContentSuggestion {
  type: 'pillar' | 'cluster' | 'supporting';
  title: string;
  targetKeyword: string;
  supportingKeywords: string[];
  estimatedTraffic: number;
  priority: number;
}

export type SearchIntent = 
  | 'informational'
  | 'navigational'
  | 'transactional'
  | 'commercial'
  | 'local';

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class KeywordIntelligenceService {
  private readonly logger = new Logger(KeywordIntelligenceService.name);

  constructor(
    @InjectRepository(KeywordCluster)
    private readonly clusterRepo: Repository<KeywordCluster>,
    @InjectRepository(KeywordItem)
    private readonly keywordRepo: Repository<KeywordItem>,
    private readonly sieX: SieXClientService,
    private readonly serp: SerpClientService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Cluster keywords using semantic similarity
   */
  async clusterKeywords(
    tenantId: string,
    projectId: string,
    keywords: string[],
    config: ClusteringConfig = {},
  ): Promise<KeywordCluster[]> {
    this.logger.log(`Clustering ${keywords.length} keywords for project ${projectId}`);

    const {
      method = 'kmeans',
      numClusters,
      minClusterSize = 3,
      similarityThreshold = 0.7,
      includeIntentAnalysis = true,
      includeSerpAnalysis = false,
    } = config;

    // 1. Get embeddings from SIE-X
    const embeddings = await this.getKeywordEmbeddings(keywords);

    // 2. Perform clustering
    const clusterAssignments = await this.performClustering(
      embeddings,
      method,
      numClusters || Math.ceil(keywords.length / 10),
    );

    // 3. Group keywords by cluster
    const clusterGroups = this.groupByCluster(keywords, clusterAssignments);

    // 4. Create cluster entities
    const clusters: KeywordCluster[] = [];

    for (const [clusterId, clusterKeywords] of Object.entries(clusterGroups)) {
      if (clusterKeywords.length < minClusterSize) continue;

      // Analyze keywords in cluster
      const analyses = includeIntentAnalysis
        ? await this.analyzeKeywords(clusterKeywords, includeSerpAnalysis)
        : [];

      // Determine cluster properties
      const primaryKeyword = this.findPrimaryKeyword(clusterKeywords, analyses);
      const clusterName = this.generateClusterName(clusterKeywords, analyses);
      const dominantIntent = this.findDominantIntent(analyses);

      // Create cluster
      const cluster = this.clusterRepo.create({
        tenantId,
        projectId,
        name: clusterName,
        primaryKeyword,
        dominantIntent,
        status: ClusterStatus.ACTIVE,
        metrics: {
          keywordCount: clusterKeywords.length,
          avgVolume: this.calculateAvgVolume(analyses),
          avgDifficulty: this.calculateAvgDifficulty(analyses),
          totalVolume: this.calculateTotalVolume(analyses),
        },
      });

      await this.clusterRepo.save(cluster);

      // Create keyword items
      for (let i = 0; i < clusterKeywords.length; i++) {
        const kw = clusterKeywords[i];
        const analysis = analyses.find(a => a.keyword === kw);

        const item = this.keywordRepo.create({
          clusterId: cluster.id,
          keyword: kw,
          intent: analysis?.intent || 'informational',
          intentConfidence: analysis?.intentConfidence || 0.5,
          difficulty: analysis?.difficulty || 50,
          volume: analysis?.volume,
          cpc: analysis?.cpc,
          serpFeatures: analysis?.serpFeatures || [],
          isPrimary: kw === primaryKeyword,
        });

        await this.keywordRepo.save(item);
      }

      cluster.keywords = await this.keywordRepo.find({ where: { clusterId: cluster.id } });
      clusters.push(cluster);
    }

    this.logger.log(`Created ${clusters.length} clusters from ${keywords.length} keywords`);

    return clusters;
  }

  /**
   * Analyze a single keyword
   */
  async analyzeKeyword(keyword: string): Promise<KeywordAnalysis> {
    // Get intent classification
    const intentResult = await this.classifyIntent(keyword);

    // Get SERP features
    const serpData = await this.serp.getFullSerpData(keyword, { limit: 10 });

    // Get related keywords and questions
    const semantic = await this.sieX.analyzeContent({
      content: keyword,
      extractEntities: false,
      includeTopics: true,
    });

    return {
      keyword,
      intent: intentResult.intent,
      intentConfidence: intentResult.confidence,
      difficulty: this.estimateDifficulty(serpData),
      volume: serpData.searchVolume,
      cpc: serpData.cpc,
      serpFeatures: this.extractSerpFeatures(serpData),
      topicCategories: semantic.topics || [],
      relatedKeywords: serpData.relatedSearches || [],
      questions: serpData.peopleAlsoAsk || [],
    };
  }

  /**
   * Generate content suggestions based on clusters
   */
  async generateContentSuggestions(
    clusterId: string,
  ): Promise<ContentSuggestion[]> {
    const cluster = await this.clusterRepo.findOne({
      where: { id: clusterId },
      relations: ['keywords'],
    });

    if (!cluster) {
      throw new Error(`Cluster ${clusterId} not found`);
    }

    const suggestions: ContentSuggestion[] = [];

    // Sort keywords by volume
    const sortedKeywords = [...cluster.keywords].sort(
      (a, b) => (b.volume || 0) - (a.volume || 0)
    );

    // Pillar content suggestion
    const pillarKeyword = sortedKeywords[0];
    suggestions.push({
      type: 'pillar',
      title: this.generateContentTitle(pillarKeyword.keyword, 'pillar'),
      targetKeyword: pillarKeyword.keyword,
      supportingKeywords: sortedKeywords.slice(1, 6).map(k => k.keyword),
      estimatedTraffic: this.estimateTraffic(pillarKeyword),
      priority: 1,
    });

    // Cluster content suggestions (group by intent)
    const intentGroups = this.groupKeywordsByIntent(sortedKeywords);

    for (const [intent, keywords] of Object.entries(intentGroups)) {
      if (keywords.length < 2) continue;

      const mainKeyword = keywords[0];
      suggestions.push({
        type: 'cluster',
        title: this.generateContentTitle(mainKeyword.keyword, 'cluster', intent as SearchIntent),
        targetKeyword: mainKeyword.keyword,
        supportingKeywords: keywords.slice(1, 4).map(k => k.keyword),
        estimatedTraffic: keywords.reduce((sum, k) => sum + this.estimateTraffic(k), 0),
        priority: 2,
      });
    }

    // Supporting content for remaining keywords
    const usedKeywords = new Set(suggestions.flatMap(s => [s.targetKeyword, ...s.supportingKeywords]));
    const remainingKeywords = sortedKeywords.filter(k => !usedKeywords.has(k.keyword));

    for (const kw of remainingKeywords.slice(0, 5)) {
      suggestions.push({
        type: 'supporting',
        title: this.generateContentTitle(kw.keyword, 'supporting'),
        targetKeyword: kw.keyword,
        supportingKeywords: [],
        estimatedTraffic: this.estimateTraffic(kw),
        priority: 3,
      });
    }

    return suggestions;
  }

  /**
   * Find keyword gaps compared to competitors
   */
  async findKeywordGaps(
    tenantId: string,
    projectId: string,
    ourKeywords: string[],
    competitorKeywords: string[][],
  ): Promise<{
    gaps: string[];
    overlaps: string[];
    unique: string[];
  }> {
    const ourSet = new Set(ourKeywords.map(k => k.toLowerCase()));
    const competitorSet = new Set(
      competitorKeywords.flat().map(k => k.toLowerCase())
    );

    // Gap: competitor has, we don't
    const gaps = [...competitorSet].filter(k => !ourSet.has(k));

    // Overlap: both have
    const overlaps = [...ourSet].filter(k => competitorSet.has(k));

    // Unique: we have, competitor doesn't
    const unique = [...ourSet].filter(k => !competitorSet.has(k));

    return { gaps, overlaps, unique };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async getKeywordEmbeddings(keywords: string[]): Promise<number[][]> {
    const embeddings: number[][] = [];

    // Batch process for efficiency
    const batchSize = 50;
    for (let i = 0; i < keywords.length; i += batchSize) {
      const batch = keywords.slice(i, i + batchSize);
      
      const batchEmbeddings = await Promise.all(
        batch.map(kw => this.sieX.getEmbedding(kw))
      );
      
      embeddings.push(...batchEmbeddings);
    }

    return embeddings;
  }

  private async performClustering(
    embeddings: number[][],
    method: string,
    numClusters: number,
  ): Promise<number[]> {
    // Use SIE-X clustering service
    const result = await this.sieX.clusterDocuments({
      documents: embeddings.map((e, i) => ({ id: String(i), embedding: e })),
      numClusters,
      method: method as any,
    });

    return result.assignments;
  }

  private groupByCluster(
    keywords: string[],
    assignments: number[],
  ): Record<number, string[]> {
    const groups: Record<number, string[]> = {};

    for (let i = 0; i < keywords.length; i++) {
      const cluster = assignments[i];
      if (!groups[cluster]) groups[cluster] = [];
      groups[cluster].push(keywords[i]);
    }

    return groups;
  }

  private async analyzeKeywords(
    keywords: string[],
    includeSerpAnalysis: boolean,
  ): Promise<KeywordAnalysis[]> {
    const analyses: KeywordAnalysis[] = [];

    for (const kw of keywords) {
      try {
        const analysis = await this.analyzeKeyword(kw);
        analyses.push(analysis);
      } catch (error) {
        this.logger.warn(`Could not analyze keyword "${kw}": ${error.message}`);
        analyses.push({
          keyword: kw,
          intent: 'informational',
          intentConfidence: 0.5,
          difficulty: 50,
          serpFeatures: [],
          topicCategories: [],
          relatedKeywords: [],
          questions: [],
        });
      }
    }

    return analyses;
  }

  private async classifyIntent(keyword: string): Promise<{ intent: SearchIntent; confidence: number }> {
    const lower = keyword.toLowerCase();

    // Rule-based classification
    const patterns: Record<SearchIntent, RegExp[]> = {
      transactional: [
        /\b(buy|purchase|order|price|cost|cheap|deal|discount|shop|store)\b/,
        /\b(for sale|coupon|promo|free shipping)\b/,
      ],
      commercial: [
        /\b(best|top|review|vs|versus|compare|comparison|alternative)\b/,
        /\b(recommended|rating|benchmark)\b/,
      ],
      navigational: [
        /\b(login|sign in|website|official|homepage|download)\b/,
        /\.(com|org|net|io)\b/,
      ],
      local: [
        /\b(near me|nearby|in \w+|local|\d{5})\b/,
        /\b(directions|hours|address|location)\b/,
      ],
      informational: [
        /\b(how|what|why|when|where|who|which|guide|tutorial|learn|tips)\b/,
        /\b(definition|meaning|example|explain)\b/,
      ],
    };

    for (const [intent, regexes] of Object.entries(patterns)) {
      for (const regex of regexes) {
        if (regex.test(lower)) {
          return { intent: intent as SearchIntent, confidence: 0.85 };
        }
      }
    }

    return { intent: 'informational', confidence: 0.6 };
  }

  private findPrimaryKeyword(keywords: string[], analyses: KeywordAnalysis[]): string {
    // Primary = highest volume or shortest if no volume data
    if (analyses.length > 0) {
      const withVolume = analyses.filter(a => a.volume && a.volume > 0);
      if (withVolume.length > 0) {
        return withVolume.sort((a, b) => (b.volume || 0) - (a.volume || 0))[0].keyword;
      }
    }

    // Fallback: shortest keyword (often most general)
    return keywords.sort((a, b) => a.length - b.length)[0];
  }

  private generateClusterName(keywords: string[], analyses: KeywordAnalysis[]): string {
    // Find common words
    const wordCounts: Record<string, number> = {};
    
    for (const kw of keywords) {
      const words = kw.toLowerCase().split(/\s+/);
      for (const word of words) {
        if (word.length > 3) {
          wordCounts[word] = (wordCounts[word] || 0) + 1;
        }
      }
    }

    // Get most common meaningful words
    const sorted = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word]) => word);

    if (sorted.length > 0) {
      return sorted.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }

    return 'Keyword Cluster';
  }

  private findDominantIntent(analyses: KeywordAnalysis[]): SearchIntent {
    const intentCounts: Record<SearchIntent, number> = {
      informational: 0,
      navigational: 0,
      transactional: 0,
      commercial: 0,
      local: 0,
    };

    for (const a of analyses) {
      intentCounts[a.intent]++;
    }

    return Object.entries(intentCounts)
      .sort((a, b) => b[1] - a[1])[0][0] as SearchIntent;
  }

  private calculateAvgVolume(analyses: KeywordAnalysis[]): number {
    const withVolume = analyses.filter(a => a.volume && a.volume > 0);
    if (withVolume.length === 0) return 0;
    return Math.round(
      withVolume.reduce((sum, a) => sum + (a.volume || 0), 0) / withVolume.length
    );
  }

  private calculateTotalVolume(analyses: KeywordAnalysis[]): number {
    return analyses.reduce((sum, a) => sum + (a.volume || 0), 0);
  }

  private calculateAvgDifficulty(analyses: KeywordAnalysis[]): number {
    if (analyses.length === 0) return 50;
    return Math.round(
      analyses.reduce((sum, a) => sum + a.difficulty, 0) / analyses.length
    );
  }

  private estimateDifficulty(serpData: any): number {
    // Estimate based on SERP competition
    let difficulty = 30; // Base

    if (serpData.results) {
      // Check for big brands
      const bigBrands = ['wikipedia', 'amazon', 'google', 'youtube', 'facebook'];
      const brandCount = serpData.results.filter((r: any) =>
        bigBrands.some(b => r.url?.toLowerCase().includes(b))
      ).length;
      difficulty += brandCount * 10;

      // Check for high DA sites
      const highDaCount = serpData.results.filter((r: any) => (r.da || 0) > 70).length;
      difficulty += highDaCount * 5;
    }

    return Math.min(difficulty, 100);
  }

  private extractSerpFeatures(serpData: any): string[] {
    const features: string[] = [];

    if (serpData.featuredSnippet) features.push('featured_snippet');
    if (serpData.peopleAlsoAsk?.length) features.push('people_also_ask');
    if (serpData.localPack) features.push('local_pack');
    if (serpData.knowledgePanel) features.push('knowledge_panel');
    if (serpData.images?.length) features.push('images');
    if (serpData.videos?.length) features.push('videos');
    if (serpData.shopping?.length) features.push('shopping');
    if (serpData.news?.length) features.push('news');

    return features;
  }

  private groupKeywordsByIntent(keywords: KeywordItem[]): Record<string, KeywordItem[]> {
    const groups: Record<string, KeywordItem[]> = {};

    for (const kw of keywords) {
      const intent = kw.intent || 'informational';
      if (!groups[intent]) groups[intent] = [];
      groups[intent].push(kw);
    }

    return groups;
  }

  private generateContentTitle(
    keyword: string,
    type: 'pillar' | 'cluster' | 'supporting',
    intent?: SearchIntent,
  ): string {
    const templates: Record<string, string[]> = {
      pillar: [
        `The Complete Guide to ${keyword}`,
        `${keyword}: Everything You Need to Know`,
        `Ultimate ${keyword} Guide for 2024`,
      ],
      cluster: {
        informational: [
          `How to ${keyword}: A Step-by-Step Guide`,
          `What is ${keyword}? Complete Explanation`,
        ],
        commercial: [
          `Best ${keyword}: Top Picks Reviewed`,
          `${keyword} Comparison: Which is Right for You?`,
        ],
        transactional: [
          `Where to Buy ${keyword}: Best Deals`,
          `${keyword} Pricing Guide`,
        ],
      }[intent || 'informational'] || [`Complete Guide to ${keyword}`],
      supporting: [
        `${keyword} Tips and Best Practices`,
        `Understanding ${keyword}`,
      ],
    };

    const options = templates[type] || templates.supporting;
    return options[Math.floor(Math.random() * options.length)];
  }

  private estimateTraffic(keyword: KeywordItem): number {
    const volume = keyword.volume || 100;
    const position = 5; // Assume position 5
    const ctr = [0.30, 0.15, 0.10, 0.07, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01][position - 1] || 0.01;
    return Math.round(volume * ctr);
  }
}
