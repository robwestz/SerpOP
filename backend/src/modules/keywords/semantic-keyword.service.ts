import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Keyword } from './entities/keyword.entity';
import { Project } from '../../database/entities/project.entity';
import { SeiXService } from '../sei-x/sei-x.service';
import { Neo4jService } from '../sei-x/neo4j.service';

/**
 * Semantic Keyword Service
 * Provides AI-powered semantic keyword analysis using SEI-X
 */
@Injectable()
export class SemanticKeywordService {
  private readonly logger = new Logger(SemanticKeywordService.name);

  constructor(
    @InjectRepository(Keyword)
    private keywordRepository: Repository<Keyword>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
    private seiXService: SeiXService,
    private neo4jService: Neo4jService,
  ) {}

  /**
   * Validate project access for tenant
   */
  private async validateProjectAccess(projectId: string, tenantId: string): Promise<Project> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId }
    });
    if (!project) {
      throw new NotFoundException('Project not found or access denied');
    }
    return project;
  }

  /**
   * Analyze content and extract semantic keywords with AI
   */
  async analyzeContent(
    projectId: string,
    tenantId: string,
    content: string,
    options?: {
      transformer?: string;
      language?: string;
      minConfidence?: number;
      maxKeywords?: number;
    },
  ): Promise<{
    keywords: Array<{
      keyword: string;
      confidence: number;
      category?: string;
      searchIntent?: string;
    }>;
    relationships: Array<{
      source: string;
      target: string;
      type: string;
      weight: number;
    }>;
    metadata: any;
  }> {
    await this.validateProjectAccess(projectId, tenantId);

    this.logger.log(`Analyzing content for semantic keywords (project: ${projectId})`);

    // Extract semantic keywords using SEI-X
    const extraction = await this.seiXService.extractKeywords({
      text: content,
      transformer: options?.transformer || 'seo',
      language: options?.language || 'en',
      minConfidence: options?.minConfidence || 0.5,
      maxKeywords: options?.maxKeywords || 50,
    });

    // Store keywords and relationships in Neo4j
    for (const kw of extraction.keywords) {
      await this.neo4jService.storeKeywordWithRelationships(
        projectId,
        kw.keyword,
        {
          confidence: kw.confidence,
          category: kw.category,
          language: options?.language || 'en',
        },
        extraction.relationships
          ?.filter((rel) => rel.source === kw.keyword || rel.target === kw.keyword)
          .map((rel) => ({
            keyword: rel.source === kw.keyword ? rel.target : rel.source,
            type: rel.type,
            weight: rel.weight,
          })),
      );
    }

    return {
      keywords: extraction.keywords.map((kw) => ({
        keyword: kw.keyword,
        confidence: kw.confidence,
        category: kw.category,
        searchIntent: this.inferSearchIntent(kw.keyword, kw.category),
      })),
      relationships: extraction.relationships || [],
      metadata: extraction.metadata,
    };
  }

  /**
   * Get semantic keyword clusters using graph analysis
   */
  async getSemanticClusters(
    projectId: string,
    tenantId: string,
    minWeight: number = 0.5,
  ): Promise<
    Array<{
      cluster: string[];
      centrality: number;
      topKeyword: string;
    }>
  > {
    await this.validateProjectAccess(projectId, tenantId);

    this.logger.log(`Getting semantic clusters for project: ${projectId}`);

    const clusters = await this.neo4jService.getKeywordClusters(projectId, minWeight);

    return clusters.map((cluster) => ({
      ...cluster,
      topKeyword: cluster.cluster[0] || '',
    }));
  }

  /**
   * Find semantically similar keywords
   */
  async findSimilarKeywords(
    keyword: string,
    projectId: string,
    tenantId: string,
    limit: number = 10,
  ): Promise<
    Array<{
      keyword: string;
      similarity: number;
      category?: string;
    }>
  > {
    await this.validateProjectAccess(projectId, tenantId);

    this.logger.log(`Finding similar keywords for: ${keyword}`);

    // First check Neo4j graph relationships
    const graphSimilar = await this.neo4jService.findSimilarKeywords(keyword, limit);

    if (graphSimilar.length > 0) {
      return graphSimilar;
    }

    // Get existing keywords and use SEI-X similarity
    const existingKeywords = await this.keywordRepository.find({
      where: { projectId },
      select: ['keyword'],
      take: 100,
    });

    if (existingKeywords.length > 0) {
      const candidates = existingKeywords.map((k) => k.keyword);

      const similarities = await this.seiXService.batchSimilarity({
        query: keyword,
        candidates,
        threshold: 0.5,
        maxResults: limit,
      });

      return similarities.map((sim) => ({
        keyword: sim.text || '',
        similarity: sim.score,
      }));
    }

    return [];
  }

  /**
   * Get keyword relationship graph for visualization
   */
  async getKeywordGraph(
    projectId: string,
    tenantId: string,
    maxNodes: number = 50,
  ): Promise<{
    nodes: Array<{
      id: string;
      label: string;
      confidence: number;
      category?: string;
      size?: number;
    }>;
    edges: Array<{
      source: string;
      target: string;
      weight: number;
      type: string;
    }>;
  }> {
    await this.validateProjectAccess(projectId, tenantId);

    this.logger.log(`Getting keyword graph for project: ${projectId}`);

    const graph = await this.neo4jService.getKeywordGraph(projectId, maxNodes);

    // Enhance nodes with size based on confidence
    return {
      nodes: graph.nodes.map((node) => ({
        ...node,
        size: Math.max(10, node.confidence * 50), // Size between 10 and 50
      })),
      edges: graph.edges,
    };
  }

  /**
   * Calculate semantic similarity between two keywords
   */
  async calculateKeywordSimilarity(keyword1: string, keyword2: string): Promise<number> {
    const result = await this.seiXService.calculateSimilarity({
      text1: keyword1,
      text2: keyword2,
    });

    return result.score;
  }

  /**
   * Group keywords by semantic similarity
   */
  async groupKeywordsBySemantic(
    projectId: string,
    tenantId: string,
    threshold: number = 0.7,
  ): Promise<
    Array<{
      group: string;
      keywords: string[];
      avgConfidence: number;
    }>
  > {
    await this.validateProjectAccess(projectId, tenantId);

    this.logger.log(`Grouping keywords by semantic similarity (threshold: ${threshold})`);

    const keywords = await this.keywordRepository.find({
      where: { projectId },
      select: ['keyword', 'id'],
      take: 200,
    });

    if (keywords.length === 0) {
      return [];
    }

    const groups: Map<
      string,
      { keywords: string[]; totalConfidence: number; count: number }
    > = new Map();

    // Simple clustering: compare each keyword with all others
    for (let i = 0; i < keywords.length; i++) {
      const kw1 = keywords[i].keyword;
      let assignedToGroup = false;

      // Check if keyword belongs to existing group
      for (const [groupKey, groupData] of groups.entries()) {
        const similarity = await this.calculateKeywordSimilarity(kw1, groupKey);

        if (similarity >= threshold) {
          groupData.keywords.push(kw1);
          groupData.count++;
          assignedToGroup = true;
          break;
        }
      }

      // Create new group if not assigned
      if (!assignedToGroup) {
        groups.set(kw1, {
          keywords: [kw1],
          totalConfidence: 1.0,
          count: 1,
        });
      }
    }

    // Convert to array and calculate averages
    return Array.from(groups.entries()).map(([group, data]) => ({
      group,
      keywords: data.keywords,
      avgConfidence: data.totalConfidence / data.count,
    }));
  }

  /**
   * Infer search intent from keyword and category
   */
  private inferSearchIntent(keyword: string, category?: string): string {
    const lowerKeyword = keyword.toLowerCase();

    // Transactional intent
    if (
      lowerKeyword.includes('buy') ||
      lowerKeyword.includes('price') ||
      lowerKeyword.includes('purchase') ||
      lowerKeyword.includes('order') ||
      lowerKeyword.includes('shop')
    ) {
      return 'transactional';
    }

    // Commercial investigation
    if (
      lowerKeyword.includes('best') ||
      lowerKeyword.includes('top') ||
      lowerKeyword.includes('review') ||
      lowerKeyword.includes('compare') ||
      lowerKeyword.includes('vs')
    ) {
      return 'commercial';
    }

    // Navigational intent
    if (
      lowerKeyword.includes('login') ||
      lowerKeyword.includes('website') ||
      lowerKeyword.includes('official')
    ) {
      return 'navigational';
    }

    // Informational by default
    return 'informational';
  }

  /**
   * Sync existing keywords to Neo4j graph database
   */
  async syncKeywordsToGraph(projectId: string, tenantId: string): Promise<{ synced: number }> {
    await this.validateProjectAccess(projectId, tenantId);

    this.logger.log(`Syncing keywords to Neo4j graph for project: ${projectId}`);

    const keywords = await this.keywordRepository.find({
      where: { projectId },
      take: 1000,
    });

    let synced = 0;
    for (const keyword of keywords) {
      await this.neo4jService.storeKeywordWithRelationships(
        projectId,
        keyword.keyword,
        {
          confidence: keyword.difficulty ? 1 - keyword.difficulty / 100 : 0.5,
          category: keyword.intent || 'general',
          language: 'en',
        },
      );
      synced++;
    }

    this.logger.log(`Synced ${synced} keywords to Neo4j`);
    return { synced };
  }
}
