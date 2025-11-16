import { Resolver, Query, Mutation, Args, ID, Int, Context, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../guards/gql-auth.guard';
import {
  KeywordType,
  KeywordClusterType,
  KeywordMetricsType,
  KeywordSuggestionType,
} from '../schemas/keyword.schema';
import { KeywordService } from '../../keywords/keyword.service';
import { KeywordClusteringService } from '../../keyword-clustering/keyword-clustering.service';
import { SearchIntentClassifierService } from '../../search-intent/search-intent-classifier.service';
import { ApiIntegrationsService } from '../../api-integrations/api-integrations.service';

/**
 * Keyword Resolver
 * GraphQL resolver for keyword operations
 */
@Resolver(() => KeywordType)
@UseGuards(GqlAuthGuard)
export class KeywordResolver {
  constructor(
    private keywordService: KeywordService,
    private clusteringService: KeywordClusteringService,
    private intentClassifier: SearchIntentClassifierService,
    private apiIntegrations: ApiIntegrationsService,
  ) {}

  /**
   * Get keywords for project
   */
  @Query(() => [KeywordType], { name: 'keywords' })
  async getKeywords(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
    @Args('offset', { type: () => Int, nullable: true }) offset?: number,
  ): Promise<KeywordType[]> {
    try {
      const result = await this.keywordService.findAll(projectId, {
        limit: limit || 50,
        offset: offset || 0,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      });
      return result.data.map(k => this.mapKeywordToType(k));
    } catch (error) {
      throw new Error(`Failed to fetch keywords: ${error.message}`);
    }
  }

  /**
   * Get single keyword
   */
  @Query(() => KeywordType, { name: 'keyword', nullable: true })
  async getKeyword(
    @Args('id', { type: () => ID }) id: string,
    @Args('projectId', { type: () => ID }) projectId: string,
  ): Promise<KeywordType | null> {
    try {
      const keyword = await this.keywordService.findOne(id, projectId);
      return this.mapKeywordToType(keyword);
    } catch (error) {
      if (error.message.includes('not found')) {
        return null;
      }
      throw new Error(`Failed to fetch keyword: ${error.message}`);
    }
  }

  /**
   * Get keyword clusters
   */
  @Query(() => [KeywordClusterType], { name: 'keywordClusters' })
  async getKeywordClusters(
    @Args('projectId', { type: () => ID }) projectId: string,
  ): Promise<KeywordClusterType[]> {
    try {
      // Get all keywords for the project
      const result = await this.keywordService.findAll(projectId, {
        limit: 1000,
        offset: 0,
        sortBy: 'searchVolume',
        sortOrder: 'DESC',
      });

      // Extract keywords array
      const keywords = result.data.map(k => k.keyword);

      // Cluster keywords using the clustering service
      const clusters = await this.clusteringService.clusterKeywords({
        projectId,
        keywords,
        method: 'semantic',
      });

      // Map to GraphQL type
      return clusters.map(cluster => ({
        id: cluster.id || `cluster-${cluster.name}`,
        name: cluster.name,
        keywords: cluster.keywords.map(kw => {
          const keywordData = result.data.find(k => k.keyword === kw);
          return keywordData ? this.mapKeywordToType(keywordData) : null;
        }).filter(k => k !== null),
        keywordCount: cluster.keywords.length,
        averageDifficulty: cluster.averageDifficulty || 0,
        totalSearchVolume: cluster.totalSearchVolume || 0,
        coherenceScore: cluster.coherenceScore || 0,
      }));
    } catch (error) {
      throw new Error(`Failed to fetch keyword clusters: ${error.message}`);
    }
  }

  /**
   * Get keyword metrics
   */
  @Query(() => KeywordMetricsType, { name: 'keywordMetrics' })
  async getKeywordMetrics(
    @Args('projectId', { type: () => ID }) projectId: string,
  ): Promise<KeywordMetricsType> {
    try {
      const stats = await this.keywordService.getStatistics(projectId);

      return {
        totalKeywords: stats.total,
        totalSearchVolume: stats.totalVolume,
        averageDifficulty: stats.avgDifficulty,
        rankingKeywords: stats.ranking,
        top10Keywords: stats.topTen,
        top3Keywords: stats.topTen, // Use topTen as approximation since top3 not in stats
      };
    } catch (error) {
      throw new Error(`Failed to fetch keyword metrics: ${error.message}`);
    }
  }

  /**
   * Get keyword suggestions
   */
  @Query(() => [KeywordSuggestionType], { name: 'keywordSuggestions' })
  async getKeywordSuggestions(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('seedKeyword', { type: () => String }) seedKeyword: string,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 50 })
    limit: number,
  ): Promise<KeywordSuggestionType[]> {
    try {
      // Get suggestions from keyword service
      const suggestions = await this.keywordService.researchKeywords(
        seedKeyword,
        projectId,
        limit,
      );

      // Transform to GraphQL type
      return suggestions.map(suggestion => ({
        keyword: suggestion.keyword,
        searchVolume: suggestion.searchVolume || 0,
        difficulty: suggestion.difficulty || 0,
        opportunityScore: suggestion.opportunityScore || 0,
        cpc: suggestion.cpc || null,
        intent: suggestion.intent || null,
      }));
    } catch (error) {
      throw new Error(`Failed to fetch keyword suggestions: ${error.message}`);
    }
  }

  /**
   * Cluster keywords mutation
   */
  @Mutation(() => [KeywordClusterType], { name: 'clusterKeywords' })
  async clusterKeywords(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('keywords', { type: () => [String] }) keywords: string[],
    @Args('method', { type: () => String, nullable: true }) method?: string,
  ): Promise<KeywordClusterType[]> {
    try {
      const clusters = await this.clusteringService.clusterKeywords({
        projectId,
        keywords,
        method: method as any,
      });

      // Get keyword data for mapping
      const keywordData = await this.keywordService.findAll(projectId, {
        limit: 1000,
        offset: 0,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      });

      // Transform to GraphQL type
      return clusters.map(cluster => ({
        id: cluster.id || `cluster-${cluster.name}`,
        name: cluster.name,
        keywords: cluster.keywords.map(kw => {
          const keyword = keywordData.data.find(k => k.keyword === kw);
          return keyword ? this.mapKeywordToType(keyword) : null;
        }).filter(k => k !== null),
        keywordCount: cluster.keywords.length,
        averageDifficulty: cluster.averageDifficulty || 0,
        totalSearchVolume: cluster.totalSearchVolume || 0,
        coherenceScore: cluster.coherenceScore || 0,
      }));
    } catch (error) {
      throw new Error(`Failed to cluster keywords: ${error.message}`);
    }
  }

  /**
   * Classify keyword intent mutation
   */
  @Mutation(() => KeywordType, { name: 'classifyKeywordIntent' })
  async classifyKeywordIntent(
    @Args('projectId', { type: () => ID }) projectId: string,
    @Args('keyword', { type: () => String }) keyword: string,
    @Args('searchVolume', { type: () => Int, nullable: true }) searchVolume?: number,
  ): Promise<KeywordType> {
    try {
      const classification = await this.intentClassifier.classifyIntent(
        projectId,
        keyword,
        { searchVolume },
      );

      // Return the classification result as KeywordType
      return {
        id: classification.id,
        keyword: classification.keyword,
        searchVolume: searchVolume || 0,
        difficulty: 0,
        cpc: null,
        intent: classification.intent,
        currentRank: null,
        rankChange: null,
        relatedKeywords: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      throw new Error(`Failed to classify keyword intent: ${error.message}`);
    }
  }

  /**
   * Field resolver for related keywords
   */
  @ResolveField('relatedKeywords', () => [String])
  async getRelatedKeywords(@Parent() keyword: KeywordType): Promise<string[]> {
    return keyword.relatedKeywords || [];
  }

  /**
   * Helper method to map Keyword entity to KeywordType
   */
  private mapKeywordToType(keyword: any): KeywordType {
    return {
      id: keyword.id,
      keyword: keyword.keyword,
      searchVolume: keyword.searchVolume || 0,
      difficulty: keyword.difficulty || 0,
      cpc: keyword.cpc || null,
      intent: keyword.intent || null,
      currentRank: keyword.currentPosition || null,
      rankChange: keyword.positionChange || null,
      relatedKeywords: keyword.relatedKeywords || [],
      createdAt: keyword.createdAt,
      updatedAt: keyword.updatedAt,
    };
  }
}
