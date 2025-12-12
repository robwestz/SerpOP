/**
 * @fileoverview BACOWR Client Service
 * 
 * Bridge to the Python BACOWR service (APEX engine).
 * Handles AI content generation requests with:
 * - Configurable timeouts for LLM operations
 * - Retry logic with exponential backoff
 * - Health checking and circuit breaking
 * - Request/response validation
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
import { AxiosError, AxiosResponse } from 'axios';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface BacowrGenerationRequest {
  topic: string;
  targetUrl?: string;
  keyword?: string;
  tone?: 'Professional' | 'Casual' | 'Technical' | 'Friendly';
  wordCount?: number;
  requiredEntities?: string[];
  publisherProfile?: {
    name: string;
    category: string;
    typicalLength: number;
    headingStyle: string;
  };
  feedback?: {
    critiques: Array<{ dimension: string; issue: string }>;
  };
}

export interface BacowrArticleSection {
  heading: string;
  body: string;
  entitiesMentioned: string[];
}

export interface BacowrArticleResponse {
  title: string;
  metaDescription: string;
  slug: string;
  sections: BacowrArticleSection[];
  totalWordCount: number;
  intentAlignmentScore: number;
  qualityScore: number;
  generationTimeMs: number;
}

export interface BacowrRewriteRequest {
  content: string;
  instructions: string;
  preserveLength?: boolean;
  preserveTone?: boolean;
}

export interface BacowrPatchRequest {
  existingContent: string;
  missingEntities: string[];
  keyword: string;
  insertionPoint?: 'before_conclusion' | 'after_intro' | 'auto';
}

export interface BacowrPatchResponse {
  heading: string;
  content: string;
  integratedEntities: string[];
  placementSuggestion: string;
}

export interface BacowrHealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  latencyMs: number;
  modelLoaded: boolean;
  version: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class BacowrClientService implements OnModuleInit {
  private readonly logger = new Logger(BacowrClientService.name);
  private readonly serviceUrl: string;
  private readonly apiKey: string;
  private readonly defaultTimeoutMs: number;
  private readonly generationTimeoutMs: number;

  // Circuit breaker state
  private consecutiveFailures = 0;
  private circuitOpen = false;
  private circuitOpenUntil: Date | null = null;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.serviceUrl = this.configService.get<string>(
      'BACOWR_SERVICE_URL',
      'http://bacowr-service:8001'
    );
    this.apiKey = this.configService.get<string>('BACOWR_API_KEY', 'dev-key');
    this.defaultTimeoutMs = this.configService.get<number>('BACOWR_TIMEOUT_MS', 30000);
    // Content generation can take 2-3 minutes for long articles
    this.generationTimeoutMs = this.configService.get<number>(
      'BACOWR_GENERATION_TIMEOUT_MS',
      180000
    );
  }

  async onModuleInit(): Promise<void> {
    // Check health on startup
    const health = await this.checkHealth();
    if (health.status === 'healthy') {
      this.logger.log(`BACOWR service connected: ${health.version}`);
    } else {
      this.logger.warn(`BACOWR service unhealthy: ${health.status}`);
    }
  }

  /**
   * Health check
   */
  async checkHealth(): Promise<BacowrHealthStatus> {
    const start = Date.now();
    try {
      const response = await lastValueFrom(
        this.httpService.get<BacowrHealthStatus>(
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
        modelLoaded: false,
        version: 'unknown',
      };
    }
  }

  /**
   * Generate content using APEX engine
   */
  async generateContent(
    params: BacowrGenerationRequest,
  ): Promise<BacowrArticleResponse> {
    this.checkCircuitBreaker();
    this.logger.debug(`Generating content for topic: "${params.topic}"`);

    // Map to APEX context format
    const apexPayload = {
      task: params.topic,
      context: {
        keyword: params.keyword || params.topic,
        tone: params.tone || 'Professional',
        target_length: params.wordCount || 1200,
        required_entities: params.requiredEntities || [],
        target_url: params.targetUrl,
        publisher_profile: params.publisherProfile,
        critiques: params.feedback?.critiques || [],
      },
    };

    try {
      const response = await this.makeRequest<BacowrArticleResponse>(
        'POST',
        '/generate',
        apexPayload,
        this.generationTimeoutMs,
      );

      this.resetCircuitBreaker();
      
      this.logger.log(
        `Generated article "${response.title}" (${response.totalWordCount} words, ` +
        `score: ${response.qualityScore}, time: ${response.generationTimeMs}ms)`
      );

      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Rewrite existing content
   */
  async rewriteContent(
    params: BacowrRewriteRequest,
  ): Promise<BacowrArticleResponse> {
    this.checkCircuitBreaker();
    this.logger.debug('Rewriting content');

    try {
      const response = await this.makeRequest<BacowrArticleResponse>(
        'POST',
        '/rewrite',
        params,
        this.generationTimeoutMs,
      );

      this.resetCircuitBreaker();
      return response;

    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Generate content patch for missing entities
   */
  async patchContent(
    params: BacowrPatchRequest,
  ): Promise<BacowrPatchResponse> {
    this.checkCircuitBreaker();
    this.logger.debug(`Patching content with ${params.missingEntities.length} entities`);

    try {
      const response = await this.makeRequest<BacowrPatchResponse>(
        'POST',
        '/patch',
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
   * Analyze publisher profile
   */
  async analyzePublisher(
    publisherUrl: string,
  ): Promise<{
    name: string;
    category: string;
    tone: string;
    typicalLength: number;
    headingStyle: string;
    sampleTitles: string[];
  }> {
    this.checkCircuitBreaker();
    this.logger.debug(`Analyzing publisher: ${publisherUrl}`);

    try {
      const response = await this.makeRequest(
        'POST',
        '/analyze-publisher',
        { url: publisherUrl },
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
   * Preflight check for content requirements
   */
  async preflightCheck(
    params: {
      targetUrl: string;
      publisherDomain: string;
      keyword?: string;
    },
  ): Promise<{
    marriageScore: number;
    suggestedBridgeType: string;
    recommendedWordCount: number;
    recommendedLsiTerms: string[];
    recommendedStructure: string[];
    warnings: string[];
  }> {
    this.checkCircuitBreaker();
    this.logger.debug(`Preflight check for ${params.targetUrl} → ${params.publisherDomain}`);

    try {
      const response = await this.makeRequest(
        'POST',
        '/preflight',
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

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Make HTTP request with error handling and retries
   */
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
              // Only retry on 5xx errors or network errors
              if (error.response?.status >= 500 || !error.response) {
                this.logger.warn(`Retrying request (attempt ${retryCount + 1}): ${error.message}`);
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

  /**
   * Handle HTTP errors
   */
  private handleError(error: AxiosError, endpoint: string): Error {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      this.logger.error(`BACOWR request timeout: ${endpoint}`);
      return new RequestTimeoutException(
        'BACOWR generation timed out (LLM took too long)'
      );
    }

    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      this.logger.error(`BACOWR service unreachable: ${error.message}`);
      return new ServiceUnavailableException(
        'BACOWR service is unreachable. Check Docker container.'
      );
    }

    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      this.logger.error(`BACOWR error ${status}: ${JSON.stringify(data)}`);
      
      if (status === 429) {
        return new ServiceUnavailableException('BACOWR rate limit exceeded');
      }
      if (status >= 500) {
        return new ServiceUnavailableException('BACOWR internal error');
      }
    }

    return error;
  }

  /**
   * Circuit breaker: Check if we should allow request
   */
  private checkCircuitBreaker(): void {
    if (!this.circuitOpen) return;

    if (this.circuitOpenUntil && new Date() > this.circuitOpenUntil) {
      // Try to close circuit
      this.circuitOpen = false;
      this.consecutiveFailures = 0;
      this.logger.log('Circuit breaker: Attempting to close circuit');
    } else {
      throw new ServiceUnavailableException(
        'BACOWR service temporarily unavailable (circuit open)'
      );
    }
  }

  /**
   * Record failure for circuit breaker
   */
  private recordFailure(): void {
    this.consecutiveFailures++;
    
    if (this.consecutiveFailures >= 5) {
      this.circuitOpen = true;
      this.circuitOpenUntil = new Date(Date.now() + 30000); // 30 seconds
      this.logger.warn('Circuit breaker: Opening circuit after 5 consecutive failures');
    }
  }

  /**
   * Reset circuit breaker on success
   */
  private resetCircuitBreaker(): void {
    this.consecutiveFailures = 0;
    this.circuitOpen = false;
    this.circuitOpenUntil = null;
  }
}
