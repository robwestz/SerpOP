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
   * Generate phrase match keyword variations
   * Examples: "best [keyword]", "[keyword] near me", "cheap [keyword]"
   */
  async generatePhraseMatchKeywords(
    keyword: string,
    includeModifiers: boolean = true,
  ): Promise<string[]> {
    this.logger.debug(`Generating phrase match keywords for: ${keyword}`);

    const phraseMatchVariations: string[] = [];

    // Prefix modifiers
    const prefixes = [
      'best',
      'top',
      'cheap',
      'affordable',
      'free',
      'professional',
      'quality',
      'premium',
      'online',
      'local',
    ];

    // Suffix modifiers
    const suffixes = [
      'near me',
      'online',
      'services',
      'tool',
      'tools',
      'software',
      'guide',
      'tips',
      'tutorial',
      '2024',
    ];

    // Intent-specific variations
    const intentPrefixes = {
      informational: ['what is', 'how to', 'why', 'when'],
      commercial: ['best', 'top', 'review', 'compare'],
      transactional: ['buy', 'cheap', 'discount', 'deal'],
    };

    if (includeModifiers) {
      // Add prefix variations
      for (const prefix of prefixes) {
        phraseMatchVariations.push(`${prefix} ${keyword}`);
      }

      // Add suffix variations
      for (const suffix of suffixes) {
        phraseMatchVariations.push(`${keyword} ${suffix}`);
      }

      // Add combined variations (selective)
      const selectedPrefixes = ['best', 'cheap', 'free'];
      const selectedSuffixes = ['online', 'near me', '2024'];

      for (const prefix of selectedPrefixes) {
        for (const suffix of selectedSuffixes) {
          phraseMatchVariations.push(`${prefix} ${keyword} ${suffix}`);
        }
      }
    }

    // Always include exact match
    phraseMatchVariations.unshift(keyword);

    return [...new Set(phraseMatchVariations)]; // Remove duplicates
  }

  /**
   * Generate question-based keyword variations
   * Examples: "how to [keyword]", "what is [keyword]", "why [keyword]"
   */
  async generateQuestionKeywords(keyword: string): Promise<string[]> {
    this.logger.debug(`Generating question keywords for: ${keyword}`);

    const questionVariations: string[] = [];

    // Question starters
    const questionPrefixes = {
      how: ['how to', 'how do I', 'how can I', 'how does'],
      what: ['what is', 'what are', 'what does'],
      why: ['why is', 'why are', 'why does', 'why do'],
      when: ['when to', 'when is', 'when should'],
      where: ['where to', 'where can I', 'where is'],
      which: ['which', 'which is the best'],
      who: ['who is', 'who are'],
    };

    // Generate "how to" variations (most common)
    questionVariations.push(`how to ${keyword}`);
    questionVariations.push(`how to use ${keyword}`);
    questionVariations.push(`how to get ${keyword}`);
    questionVariations.push(`how does ${keyword} work`);

    // Generate "what is" variations
    questionVariations.push(`what is ${keyword}`);
    questionVariations.push(`what are ${keyword}`);
    questionVariations.push(`what does ${keyword} mean`);

    // Generate "why" variations
    questionVariations.push(`why ${keyword}`);
    questionVariations.push(`why is ${keyword} important`);

    // Generate "when" variations
    questionVariations.push(`when to use ${keyword}`);
    questionVariations.push(`when is ${keyword}`);

    // Generate "where" variations
    questionVariations.push(`where to ${keyword}`);
    questionVariations.push(`where can I find ${keyword}`);

    // Generate "which" variations
    questionVariations.push(`which ${keyword} is best`);

    // Add specific patterns based on keyword type
    const isNoun = !keyword.startsWith('how') && !keyword.startsWith('what');

    if (isNoun) {
      // For nouns (e.g., "SEO tools")
      questionVariations.push(`can I ${keyword}`);
      questionVariations.push(`should I ${keyword}`);
      questionVariations.push(`do I need ${keyword}`);
    }

    return [...new Set(questionVariations)]; // Remove duplicates
  }

  /**
   * Generate broad match keywords using SEI-X semantic analysis
   * Includes synonyms, related terms, and semantic variations
   */
  async generateBroadMatchKeywords(
    keyword: string,
    projectId?: string,
    limit: number = 20,
  ): Promise<
    Array<{
      keyword: string;
      similarity: number;
      type: 'synonym' | 'related' | 'semantic';
    }>
  > {
    this.logger.debug(`Generating broad match keywords for: ${keyword}`);

    const broadMatchResults: Array<{
      keyword: string;
      similarity: number;
      type: 'synonym' | 'related' | 'semantic';
    }> = [];

    // 1. Get manually curated synonyms (common SEO terms)
    const synonyms = this.getSynonyms(keyword);
    for (const synonym of synonyms) {
      broadMatchResults.push({
        keyword: synonym,
        similarity: 1.0,
        type: 'synonym',
      });
    }

    // 2. Find semantically similar keywords using SEI-X
    const similarKeywords = await this.findSimilarKeywords(keyword, projectId, limit);

    for (const similar of similarKeywords) {
      if (similar.similarity >= 0.7) {
        broadMatchResults.push({
          keyword: similar.keyword,
          similarity: similar.similarity,
          type: similar.similarity >= 0.9 ? 'synonym' : 'related',
        });
      } else if (similar.similarity >= 0.5) {
        broadMatchResults.push({
          keyword: similar.keyword,
          similarity: similar.similarity,
          type: 'semantic',
        });
      }
    }

    // 3. Generate word variations (plural, singular, etc.)
    const wordVariations = this.getWordVariations(keyword);
    for (const variation of wordVariations) {
      broadMatchResults.push({
        keyword: variation,
        similarity: 0.95,
        type: 'synonym',
      });
    }

    // Remove duplicates and sort by similarity
    const uniqueResults = Array.from(
      new Map(broadMatchResults.map((item) => [item.keyword.toLowerCase(), item])).values(),
    ).sort((a, b) => b.similarity - a.similarity);

    return uniqueResults.slice(0, limit);
  }

  /**
   * Get manually curated synonyms for common SEO terms
   */
  private getSynonyms(keyword: string): string[] {
    const lowerKeyword = keyword.toLowerCase();

    const synonymMap: { [key: string]: string[] } = {
      seo: ['search engine optimization', 'organic search', 'search optimization'],
      'search engine optimization': ['seo', 'organic search'],
      backlink: ['inbound link', 'incoming link', 'link building'],
      'link building': ['backlink', 'inbound link'],
      'keyword research': ['keyword analysis', 'keyword planning', 'keyword discovery'],
      'rank tracking': ['position tracking', 'serp tracking', 'ranking monitoring'],
      'content marketing': ['content strategy', 'content creation'],
      'on-page seo': ['on-page optimization', 'on-site seo'],
      'off-page seo': ['off-page optimization', 'off-site seo'],
      'technical seo': ['technical optimization', 'site architecture'],
    };

    // Check if keyword matches any synonym map
    // Check if keyword matches any synonym map
    const sortedKeys = Object.keys(synonymMap).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      if (lowerKeyword.includes(key)) {
        return synonymMap[key];
      }
    }

    return [];
  }

  /**
   * Generate word variations (plural, singular, etc.)
   */
  private getWordVariations(keyword: string): string[] {
    const variations: string[] = [];

    // Simple pluralization/singularization rules
    if (keyword.endsWith('s') && keyword.length > 3) {
      // Plural -> Singular
      variations.push(keyword.slice(0, -1));
    } else {
      // Singular -> Plural
      if (keyword.endsWith('y')) {
        variations.push(keyword.slice(0, -1) + 'ies');
      } else if (keyword.endsWith('s') || keyword.endsWith('x') || keyword.endsWith('ch')) {
        variations.push(keyword + 'es');
      } else {
        variations.push(keyword + 's');
      }
    }

    // Add hyphenation variants
    if (keyword.includes(' ')) {
      variations.push(keyword.replace(/\s+/g, '-'));
    } else if (keyword.includes('-')) {
      variations.push(keyword.replace(/-/g, ' '));
    }

    return variations;
  }

  /**
   * Generate all keyword variations (phrase match + questions + broad match)
   * This is the main method that combines all variation types
   */
  async generateAllKeywordVariations(
    keyword: string,
    projectId?: string,
    options?: {
      includePhraseMatch?: boolean;
      includeQuestions?: boolean;
      includeBroadMatch?: boolean;
      maxResults?: number;
    },
  ): Promise<{
    phraseMatch: string[];
    questions: string[];
    broadMatch: Array<{ keyword: string; similarity: number; type: string }>;
    total: number;
  }> {
    this.logger.log(`Generating all keyword variations for: ${keyword}`);

    const defaults = {
      includePhraseMatch: true,
      includeQuestions: true,
      includeBroadMatch: true,
      maxResults: 50,
    };

    const opts = { ...defaults, ...options };

    const result = {
      phraseMatch: [] as string[],
      questions: [] as string[],
      broadMatch: [] as Array<{ keyword: string; similarity: number; type: string }>,
      total: 0,
    };

    // Generate phrase match variations
    if (opts.includePhraseMatch) {
      result.phraseMatch = await this.generatePhraseMatchKeywords(keyword);
      result.total += result.phraseMatch.length;
    }

    // Generate question variations
    if (opts.includeQuestions) {
      result.questions = await this.generateQuestionKeywords(keyword);
      result.total += result.questions.length;
    }

    // Generate broad match variations
    if (opts.includeBroadMatch) {
      result.broadMatch = await this.generateBroadMatchKeywords(
        keyword,
        projectId,
        opts.maxResults,
      );
      result.total += result.broadMatch.length;
    }

    this.logger.log(`Generated ${result.total} keyword variations`);

    return result;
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
