/**
 * @fileoverview SIE-X Client Service
 * 
 * Bridge to the Python SIE-X (Semantic Intelligence Engine).
 * Handles semantic analysis, entity extraction, and content gap detection:
 * - Multi-language embeddings (11 languages)
 * - Entity extraction and linking
 * - Semantic similarity scoring
 * - Content gap analysis
 * - Topic modeling
 */

import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  RequestTimeoutException,
  OnModuleInit,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom, timeout, catchError, throwError, retry, timer } from 'rxjs';
import { AxiosError } from 'axios';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface SieXEntity {
  text: string;
  type: 'PERSON' | 'ORG' | 'LOCATION' | 'PRODUCT' | 'CONCEPT' | 'EVENT';
  confidence: number;
  mentions: number;
  linkedId?: string; // Wikidata/DBpedia ID
}

export interface SieXEmbedding {
  vector: number[];
  dimensions: number;
  model: string;
}

export interface SieXAnalysisRequest {
  content: string;
  language?: string;
  extractEntities?: boolean;
  generateEmbedding?: boolean;
  includeTopics?: boolean;
}

export interface SieXAnalysisResponse {
  language: string;
  entities: SieXEntity[];
  topics: Array<{
    label: string;
    score: number;
    keywords: string[];
  }>;
  embedding?: SieXEmbedding;
  sentiment: {
    score: number;
    label: 'positive' | 'neutral' | 'negative';
  };
  readability: {
    fleschScore: number;
    gradeLevel: number;
  };
  processingTimeMs: number;
}

export interface SieXGapAnalysisRequest {
  targetContent: string;
  targetUrl?: string;
  keyword: string;
  competitorUrls?: string[];
  competitorContents?: string[];
}

export interface SieXGapAnalysisResponse {
  targetEntities: SieXEntity[];
  competitorEntities: SieXEntity[];
  missingEntities: SieXEntity[];
  uniqueToTarget: SieXEntity[];
  coverageScore: number;
  gapScore: number;
  recommendations: Array<{
    entity: string;
    importance: number;
    reason: string;
    suggestedContext: string;
  }>;
}

export interface SieXSimilarityRequest {
  source: string;
  targets: string[];
  method?: 'cosine' | 'euclidean' | 'semantic';
}

export interface SieXSimilarityResponse {
  scores: Array<{
    target: string;
    score: number;
    explanation?: string;
  }>;
  mostSimilar: string;
  averageScore: number;
}

export interface SieXClusterRequest {
  documents: Array<{
    id: string;
    content: string;
  }>;
  numClusters?: number;
  method?: 'kmeans' | 'hierarchical' | 'dbscan';
}

export interface SieXClusterResponse {
  clusters: Array<{
    id: number;
    label: string;
    keywords: string[];
    documentIds: string[];
    centroid?: number[];
  }>;
  optimalClusters: number;
  silhouetteScore: number;
}

export interface SieXHealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  latencyMs: number;
  modelsLoaded: string[];
  version: string;
  neo4jConnected: boolean;
  redisConnected: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class SieXClientService implements OnModuleInit {
  private readonly logger = new Logger(SieXClientService.name);
  private readonly serviceUrl: string;
  private readonly apiKey: string;
  private readonly defaultTimeoutMs: number;
  private readonly embeddingTimeoutMs: number;

  // Circuit breaker
  private consecutiveFailures = 0;
  private circuitOpen = false;
  private circuitOpenUntil: Date | null = null;

  // Embedding cache
  private embeddingCache = new Map<string, SieXEmbedding>();
  private readonly maxCacheSize = 1000;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.serviceUrl = this.configService.get<string>(
      'SIEX_SERVICE_URL',
      'http://sie-x-service:8002'
    );
    this.apiKey = this.configService.get<string>('SIEX_API_KEY', 'dev-key');
    this.defaultTimeoutMs = this.configService.get<number>('SIEX_TIMEOUT_MS', 30000);
    this.embeddingTimeoutMs = this.configService.get<number>('SIEX_EMBEDDING_TIMEOUT_MS', 60000);
  }

  async onModuleInit(): Promise<void> {
    const health = await this.checkHealth();
    if (health.status === 'healthy') {
      this.logger.log(`SIE-X service connected: ${health.version}, models: ${health.modelsLoaded.join(', ')}`);
    } else {
      this.logger.warn(`SIE-X service unhealthy: ${health.status}`);
    }
  }

  /**
   * Health check
   */
  async checkHealth(): Promise<SieXHealthStatus> {
    const start = Date.now();
    try {
      const response = await lastValueFrom(
        this.httpService.get<SieXHealthStatus>(
          `${this.serviceUrl}/health`,
          { timeout: 5000 }
        )
      );
      return {
        ...response.data,
        latencyMs: Date.now() - start,
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        latencyMs: Date.now() - start,
        modelsLoaded: [],
        version: 'unknown',
        neo4jConnected: false,
        redisConnected: false,
      };
    }
  }

  /**
   * Analyze content for entities, topics, sentiment
   */
  async analyzeContent(
    params: SieXAnalysisRequest,
  ): Promise<SieXAnalysisResponse> {
    this.checkCircuitBreaker();
    this.logger.debug(`Analyzing content (${params.content.length} chars)`);

    try {
      const response = await this.makeRequest<SieXAnalysisResponse>(
        'POST',
        '/analyze',
        {
          content: params.content,
          language: params.language || 'auto',
          extract_entities: params.extractEntities !== false,
          generate_embedding: params.generateEmbedding || false,
          include_topics: params.includeTopics !== false,
        },
        this.defaultTimeoutMs,
      );

      this.resetCircuitBreaker();
      
      this.logger.debug(
        `Analysis complete: ${response.entities.length} entities, ` +
        `${response.topics.length} topics, ${response.processingTimeMs}ms`
      );

      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Extract entities from content
   */
  async extractEntities(
    content: string,
    language?: string,
  ): Promise<SieXEntity[]> {
    const analysis = await this.analyzeContent({
      content,
      language,
      extractEntities: true,
      generateEmbedding: false,
      includeTopics: false,
    });
    return analysis.entities;
  }

  /**
   * Generate embedding for content
   */
  async generateEmbedding(
    content: string,
    useCache = true,
  ): Promise<SieXEmbedding> {
    // Check cache
    const cacheKey = this.hashContent(content);
    if (useCache && this.embeddingCache.has(cacheKey)) {
      this.logger.debug('Returning cached embedding');
      return this.embeddingCache.get(cacheKey)!;
    }

    this.checkCircuitBreaker();
    this.logger.debug(`Generating embedding for content (${content.length} chars)`);

    try {
      const response = await this.makeRequest<{ embedding: SieXEmbedding }>(
        'POST',
        '/embed',
        { content },
        this.embeddingTimeoutMs,
      );

      this.resetCircuitBreaker();

      // Cache result
      if (useCache) {
        this.cacheEmbedding(cacheKey, response.embedding);
      }

      return response.embedding;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Content gap analysis
   */
  async analyzeContentGap(
    params: SieXGapAnalysisRequest,
  ): Promise<SieXGapAnalysisResponse> {
    this.checkCircuitBreaker();
    this.logger.debug(`Analyzing content gap for keyword: "${params.keyword}"`);

    try {
      const response = await this.makeRequest<SieXGapAnalysisResponse>(
        'POST',
        '/gap-analysis',
        {
          target_content: params.targetContent,
          target_url: params.targetUrl,
          keyword: params.keyword,
          competitor_urls: params.competitorUrls || [],
          competitor_contents: params.competitorContents || [],
        },
        this.embeddingTimeoutMs, // Gap analysis can take time
      );

      this.resetCircuitBreaker();

      this.logger.log(
        `Gap analysis: ${response.missingEntities.length} missing entities, ` +
        `coverage: ${(response.coverageScore * 100).toFixed(1)}%`
      );

      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Calculate semantic similarity
   */
  async calculateSimilarity(
    params: SieXSimilarityRequest,
  ): Promise<SieXSimilarityResponse> {
    this.checkCircuitBreaker();
    this.logger.debug(`Calculating similarity for ${params.targets.length} targets`);

    try {
      const response = await this.makeRequest<SieXSimilarityResponse>(
        'POST',
        '/similarity',
        {
          source: params.source,
          targets: params.targets,
          method: params.method || 'cosine',
        },
        this.defaultTimeoutMs,
      );

      this.resetCircuitBreaker();
      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Cluster documents
   */
  async clusterDocuments(
    params: SieXClusterRequest,
  ): Promise<SieXClusterResponse> {
    this.checkCircuitBreaker();
    this.logger.debug(`Clustering ${params.documents.length} documents`);

    try {
      const response = await this.makeRequest<SieXClusterResponse>(
        'POST',
        '/cluster',
        {
          documents: params.documents,
          num_clusters: params.numClusters,
          method: params.method || 'kmeans',
        },
        this.embeddingTimeoutMs,
      );

      this.resetCircuitBreaker();

      this.logger.log(
        `Clustering complete: ${response.clusters.length} clusters, ` +
        `silhouette: ${response.silhouetteScore.toFixed(3)}`
      );

      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Find semantically similar content in knowledge graph
   */
  async findSimilarInGraph(
    embedding: number[],
    limit = 10,
    minScore = 0.7,
  ): Promise<Array<{
    id: string;
    url: string;
    title: string;
    score: number;
  }>> {
    this.checkCircuitBreaker();

    try {
      const response = await this.makeRequest(
        'POST',
        '/graph/similar',
        {
          embedding,
          limit,
          min_score: minScore,
        },
        this.defaultTimeoutMs,
      );

      this.resetCircuitBreaker();
      return response.results;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Store content in knowledge graph
   */
  async storeInGraph(
    params: {
      id: string;
      url: string;
      title: string;
      content: string;
      entities: SieXEntity[];
      embedding: number[];
      metadata?: Record<string, any>;
    },
  ): Promise<{ success: boolean; nodeId: string }> {
    this.checkCircuitBreaker();

    try {
      const response = await this.makeRequest(
        'POST',
        '/graph/store',
        params,
        this.defaultTimeoutMs,
      );

      this.resetCircuitBreaker();
      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Batch analyze multiple contents
   */
  async batchAnalyze(
    contents: Array<{ id: string; content: string }>,
  ): Promise<Array<{ id: string; analysis: SieXAnalysisResponse }>> {
    this.checkCircuitBreaker();
    this.logger.debug(`Batch analyzing ${contents.length} contents`);

    try {
      const response = await this.makeRequest<{ results: Array<{ id: string; analysis: SieXAnalysisResponse }> }>(
        'POST',
        '/batch/analyze',
        { contents },
        this.embeddingTimeoutMs * 2, // Allow more time for batch
      );

      this.resetCircuitBreaker();
      return response.results;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async makeRequest<T>(
    method: 'GET' | 'POST',
    endpoint: string,
    data?: any,
    timeoutMs?: number,
  ): Promise<T> {
    const url = `${this.serviceUrl}${endpoint}`;
    const effectiveTimeout = timeoutMs || this.defaultTimeoutMs;

    const config = {
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json',
      },
      timeout: effectiveTimeout,
    };

    const request$ = method === 'POST'
      ? this.httpService.post<T>(url, data, config)
      : this.httpService.get<T>(url, config);

    try {
      const response = await lastValueFrom(
        request$.pipe(
          timeout(effectiveTimeout),
          retry({
            count: 2,
            delay: (error, retryCount) => {
              if (error.response?.status >= 500 || !error.response) {
                this.logger.warn(`Retrying SIE-X request (attempt ${retryCount + 1})`);
                return timer(1000 * retryCount);
              }
              return throwError(() => error);
            },
          }),
          catchError((error: AxiosError) => {
            return throwError(() => this.handleError(error, endpoint));
          }),
        )
      );

      return response.data;
    } catch (error) {
      throw error;
    }
  }

  private handleError(error: AxiosError, endpoint: string): Error {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      this.logger.error(`SIE-X request timeout: ${endpoint}`);
      return new RequestTimeoutException('SIE-X analysis timed out');
    }

    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      this.logger.error(`SIE-X service unreachable: ${error.message}`);
      return new ServiceUnavailableException('SIE-X service is unreachable');
    }

    if (error.response) {
      const status = error.response.status;
      this.logger.error(`SIE-X error ${status}: ${JSON.stringify(error.response.data)}`);
      
      if (status === 429) {
        return new ServiceUnavailableException('SIE-X rate limit exceeded');
      }
      if (status >= 500) {
        return new ServiceUnavailableException('SIE-X internal error');
      }
    }

    return error;
  }

  private checkCircuitBreaker(): void {
    if (!this.circuitOpen) return;

    if (this.circuitOpenUntil && new Date() > this.circuitOpenUntil) {
      this.circuitOpen = false;
      this.consecutiveFailures = 0;
      this.logger.log('SIE-X circuit breaker: Attempting to close');
    } else {
      throw new ServiceUnavailableException('SIE-X service temporarily unavailable');
    }
  }

  private recordFailure(): void {
    this.consecutiveFailures++;
    if (this.consecutiveFailures >= 5) {
      this.circuitOpen = true;
      this.circuitOpenUntil = new Date(Date.now() + 30000);
      this.logger.warn('SIE-X circuit breaker: Opening after 5 failures');
    }
  }

  private resetCircuitBreaker(): void {
    this.consecutiveFailures = 0;
    this.circuitOpen = false;
    this.circuitOpenUntil = null;
  }

  private hashContent(content: string): string {
    let hash = 0;
    for (let i = 0; i < Math.min(content.length, 1000); i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `${hash}-${content.length}`;
  }

  private cacheEmbedding(key: string, embedding: SieXEmbedding): void {
    if (this.embeddingCache.size >= this.maxCacheSize) {
      // Remove oldest entries
      const keysToDelete = Array.from(this.embeddingCache.keys()).slice(0, 100);
      keysToDelete.forEach(k => this.embeddingCache.delete(k));
    }
    this.embeddingCache.set(key, embedding);
  }
}
