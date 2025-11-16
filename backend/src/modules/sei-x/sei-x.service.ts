import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { catchError, retry, timeout } from 'rxjs/operators';
import {
  ExtractKeywordsDto,
  HybridAnalysisDto,
  SemanticExtractionResultDto,
  SemanticSimilarityDto,
  BatchSimilarityDto,
  SimilarityResultDto,
} from './dto';

/**
 * Service for interacting with SEI-X Semantic Intelligence Engine
 * Provides semantic keyword extraction, similarity analysis, and content intelligence
 */
@Injectable()
export class SeiXService {
  private readonly logger = new Logger(SeiXService.name);
  private readonly apiUrl: string;
  private readonly timeout: number;
  private readonly maxRetries: number;
  private readonly enabled: boolean;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.apiUrl = this.configService.get<string>('seix.apiUrl');
    this.timeout = this.configService.get<number>('seix.timeout', 30000);
    this.maxRetries = this.configService.get<number>('seix.maxRetries', 3);
    this.enabled = this.configService.get<boolean>('seix.enabled', true);

    this.logger.log(`SEI-X Service initialized: ${this.apiUrl} (enabled: ${this.enabled})`);
  }

  /**
   * Extract semantic keywords from text
   */
  async extractKeywords(dto: ExtractKeywordsDto): Promise<SemanticExtractionResultDto> {
    if (!this.enabled) {
      throw new HttpException('SEI-X service is disabled', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const startTime = Date.now();
    this.logger.debug(`Extracting keywords from text (${dto.text.length} chars)`);

    try {
      const response = await firstValueFrom(
        this.httpService
          .post(`${this.apiUrl}/api/v1/extract`, {
            text: dto.text,
            transformer: dto.transformer,
            language: dto.language || 'en',
            min_confidence: dto.minConfidence || 0.5,
            max_keywords: dto.maxKeywords || 20,
          })
          .pipe(
            timeout(this.timeout),
            retry(this.maxRetries),
            catchError((error) => {
              this.logger.error(`SEI-X API error: ${error.message}`, error.stack);
              throw new HttpException(
                `SEI-X extraction failed: ${error.message}`,
                error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
              );
            }),
          ),
      );

      const processingTime = Date.now() - startTime;
      this.logger.log(`Keyword extraction completed in ${processingTime}ms`);

      return {
        keywords: response.data.keywords || [],
        relationships: response.data.relationships,
        metadata: {
          processingTime,
          transformer: dto.transformer,
          language: dto.language || 'en',
          tokensProcessed: response.data.tokens_processed || 0,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to extract keywords: ${error.message}`);
      throw error;
    }
  }

  /**
   * Perform hybrid multi-domain semantic analysis
   */
  async hybridAnalysis(dto: HybridAnalysisDto): Promise<SemanticExtractionResultDto> {
    if (!this.enabled) {
      throw new HttpException('SEI-X service is disabled', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const startTime = Date.now();
    this.logger.debug(
      `Performing hybrid analysis with transformers: ${dto.transformers.join(', ')}`,
    );

    try {
      const response = await firstValueFrom(
        this.httpService
          .post(`${this.apiUrl}/api/v1/extract/hybrid`, {
            text: dto.text,
            transformers: dto.transformers,
            language: dto.language || 'en',
          })
          .pipe(
            timeout(this.timeout),
            retry(this.maxRetries),
            catchError((error) => {
              this.logger.error(`SEI-X hybrid analysis error: ${error.message}`, error.stack);
              throw new HttpException(
                `Hybrid analysis failed: ${error.message}`,
                error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
              );
            }),
          ),
      );

      const processingTime = Date.now() - startTime;
      this.logger.log(`Hybrid analysis completed in ${processingTime}ms`);

      return {
        keywords: response.data.keywords || [],
        relationships: response.data.relationships,
        metadata: {
          processingTime,
          language: dto.language || 'en',
          tokensProcessed: response.data.tokens_processed || 0,
        },
      };
    } catch (error) {
      this.logger.error(`Hybrid analysis failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Calculate semantic similarity between two texts
   */
  async calculateSimilarity(dto: SemanticSimilarityDto): Promise<SimilarityResultDto> {
    if (!this.enabled) {
      throw new HttpException('SEI-X service is disabled', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const startTime = Date.now();
    this.logger.debug(`Calculating semantic similarity`);

    try {
      const response = await firstValueFrom(
        this.httpService
          .post(`${this.apiUrl}/api/v1/similarity`, {
            text1: dto.text1,
            text2: dto.text2,
            language: dto.language || 'en',
          })
          .pipe(
            timeout(this.timeout),
            retry(this.maxRetries),
            catchError((error) => {
              this.logger.error(`SEI-X similarity error: ${error.message}`, error.stack);
              throw new HttpException(
                `Similarity calculation failed: ${error.message}`,
                error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
              );
            }),
          ),
      );

      const processingTime = Date.now() - startTime;

      return {
        score: response.data.score,
        metadata: {
          processingTime,
          model: response.data.model || 'unknown',
        },
      };
    } catch (error) {
      this.logger.error(`Similarity calculation failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Batch similarity calculation - compare query against multiple candidates
   */
  async batchSimilarity(dto: BatchSimilarityDto): Promise<SimilarityResultDto[]> {
    if (!this.enabled) {
      throw new HttpException('SEI-X service is disabled', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const startTime = Date.now();
    this.logger.debug(`Batch similarity for ${dto.candidates.length} candidates`);

    try {
      const response = await firstValueFrom(
        this.httpService
          .post(`${this.apiUrl}/api/v1/similarity/batch`, {
            query: dto.query,
            candidates: dto.candidates,
            threshold: dto.threshold || 0.0,
            max_results: dto.maxResults,
          })
          .pipe(
            timeout(this.timeout * 2), // Double timeout for batch operations
            retry(this.maxRetries),
            catchError((error) => {
              this.logger.error(`SEI-X batch similarity error: ${error.message}`, error.stack);
              throw new HttpException(
                `Batch similarity failed: ${error.message}`,
                error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
              );
            }),
          ),
      );

      const processingTime = Date.now() - startTime;
      this.logger.log(`Batch similarity completed in ${processingTime}ms`);

      return response.data.results.map((result: any) => ({
        score: result.score,
        text: result.text,
        metadata: {
          processingTime: processingTime / response.data.results.length,
          model: response.data.model || 'unknown',
        },
      }));
    } catch (error) {
      this.logger.error(`Batch similarity failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Health check for SEI-X service
   */
  async healthCheck(): Promise<{ status: string; version?: string; uptime?: number }> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.apiUrl}/health`).pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.warn(`SEI-X health check failed: ${error.message}`);
            throw new HttpException('SEI-X service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
          }),
        ),
      );

      return {
        status: 'healthy',
        version: response.data.version,
        uptime: response.data.uptime,
      };
    } catch (error) {
      return {
        status: 'unhealthy',
      };
    }
  }

  /**
   * Get available transformers from SEI-X
   */
  async getAvailableTransformers(): Promise<string[]> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.apiUrl}/api/v1/transformers`).pipe(
          timeout(5000),
          catchError((error) => {
            this.logger.warn(`Failed to get transformers: ${error.message}`);
            return [];
          }),
        ),
      );

      return response.data.transformers || ['seo', 'marketing', 'technical', 'content'];
    } catch (error) {
      // Return default transformers if API call fails
      return ['seo', 'marketing', 'technical', 'content'];
    }
  }
}
