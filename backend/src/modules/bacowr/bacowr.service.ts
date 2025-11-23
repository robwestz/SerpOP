import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { GenerateContentDto } from './dto/generate-content.dto';
import { CreatePublisherProfileDto } from './dto/create-publisher-profile.dto';

/**
 * BACOWR Service
 * Handles communication with BACOWR microservice
 *
 * This service provides our KILLER FEATURE: AI-powered content generation
 */
@Injectable()
export class BacoService {
  private readonly logger = new Logger(BacoService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Generate AI-powered backlink content
   * This is our KILLER FEATURE!
   *
   * @param dto Content generation parameters
   * @returns Job information with status
   */
  async generateContent(dto: GenerateContentDto) {
    this.logger.log(
      `Generating content for keyword: ${dto.targetKeyword}`,
    );

    try {
      const response = await firstValueFrom(
        this.httpService.post('/generate', {
          target_url: dto.targetUrl,
          target_keyword: dto.targetKeyword,
          publisher_profile_id: dto.publisherProfileId,
          content_type: dto.contentType || 'article',
          word_count: dto.wordCount || 800,
          tone: dto.tone || 'professional',
          include_examples: dto.includeExamples ?? true,
          serp_optimization: dto.serpOptimization ?? true,
        }),
      );

      this.logger.log(
        `Content generation started. Job ID: ${response.data.job_id}`,
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to generate content: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new HttpException(
          error.response.data?.detail || 'Content generation failed',
          error.response.status || HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      throw new HttpException(
        'Content generation service unavailable',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  /**
   * Get generation job status
   *
   * @param jobId Job ID from generation request
   * @returns Job status and content (if completed)
   */
  async getGenerationStatus(jobId: string) {
    this.logger.log(`Checking status for job: ${jobId}`);

    try {
      const response = await firstValueFrom(
        this.httpService.get(`/status/${jobId}`),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get job status: ${error.message}`,
        error.stack,
      );

      if (error.response?.status === 404) {
        throw new HttpException(
          'Job not found',
          HttpStatus.NOT_FOUND,
        );
      }

      throw new HttpException(
        'Failed to retrieve job status',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Create publisher profile
   * Analyzes a domain to understand their content style
   *
   * @param dto Publisher profiling parameters
   * @returns Publisher profile data
   */
  async createPublisherProfile(dto: CreatePublisherProfileDto) {
    this.logger.log(`Creating publisher profile for: ${dto.domain}`);

    try {
      const response = await firstValueFrom(
        this.httpService.post('/publishers/profile', {
          domain: dto.domain,
          analyze_content: dto.analyzeContent ?? true,
          analyze_backlinks: dto.analyzeBacklinks ?? true,
          depth: dto.depth || 5,
        }),
      );

      this.logger.log(
        `Publisher profile created. ID: ${response.data.profile_id}`,
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to create publisher profile: ${error.message}`,
        error.stack,
      );

      throw new HttpException(
        'Publisher profile creation failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get publisher profile by ID
   *
   * @param profileId Publisher profile ID
   * @returns Publisher profile data
   */
  async getPublisherProfile(profileId: string) {
    this.logger.log(`Fetching publisher profile: ${profileId}`);

    try {
      const response = await firstValueFrom(
        this.httpService.get(`/publishers/${profileId}`),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get publisher profile: ${error.message}`,
        error.stack,
      );

      if (error.response?.status === 404) {
        throw new HttpException(
          'Publisher profile not found',
          HttpStatus.NOT_FOUND,
        );
      }

      throw new HttpException(
        'Failed to retrieve publisher profile',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Health check for BACOWR service
   *
   * @returns Health status
   */
  async healthCheck() {
    try {
      const response = await firstValueFrom(
        this.httpService.get('/health'),
      );

      return {
        status: 'healthy',
        bacowr: response.data,
      };
    } catch (error) {
      this.logger.warn(`BACOWR health check failed: ${error.message}`);

      return {
        status: 'unhealthy',
        error: error.message,
      };
    }
  }
}
