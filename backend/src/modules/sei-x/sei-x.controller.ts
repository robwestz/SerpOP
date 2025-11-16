import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SeiXService } from './sei-x.service';
import {
  ExtractKeywordsDto,
  HybridAnalysisDto,
  SemanticExtractionResultDto,
  SemanticSimilarityDto,
  BatchSimilarityDto,
  SimilarityResultDto,
} from './dto';

/**
 * Controller for SEI-X Semantic Intelligence Engine endpoints
 * Provides semantic analysis, keyword extraction, and similarity calculations
 */
@ApiTags('SEI-X Semantic Intelligence')
@Controller('api/v1/sei-x')
@ApiBearerAuth()
export class SeiXController {
  private readonly logger = new Logger(SeiXController.name);

  constructor(private readonly seiXService: SeiXService) {}

  /**
   * Extract semantic keywords from text content
   */
  @Post('extract')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Extract semantic keywords from text',
    description:
      'Uses AI-powered semantic analysis to extract meaningful keywords and entities from text content with confidence scores',
  })
  @ApiResponse({
    status: 200,
    description: 'Keywords successfully extracted',
    type: SemanticExtractionResultDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 503, description: 'SEI-X service unavailable' })
  async extractKeywords(@Body() dto: ExtractKeywordsDto): Promise<SemanticExtractionResultDto> {
    this.logger.log(`Extracting keywords for text (${dto.text.length} chars)`);
    return this.seiXService.extractKeywords(dto);
  }

  /**
   * Perform hybrid multi-domain semantic analysis
   */
  @Post('analyze/hybrid')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Multi-domain hybrid semantic analysis',
    description:
      'Analyzes content using multiple domain-specific transformers simultaneously (e.g., SEO, marketing, technical)',
  })
  @ApiResponse({
    status: 200,
    description: 'Hybrid analysis completed',
    type: SemanticExtractionResultDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid transformer configuration' })
  async hybridAnalysis(@Body() dto: HybridAnalysisDto): Promise<SemanticExtractionResultDto> {
    this.logger.log(`Hybrid analysis with transformers: ${dto.transformers.join(', ')}`);
    return this.seiXService.hybridAnalysis(dto);
  }

  /**
   * Calculate semantic similarity between two texts
   */
  @Post('similarity')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate semantic similarity',
    description:
      'Computes semantic similarity score (0-1) between two text strings using transformer embeddings',
  })
  @ApiResponse({
    status: 200,
    description: 'Similarity score calculated',
    type: SimilarityResultDto,
  })
  async calculateSimilarity(@Body() dto: SemanticSimilarityDto): Promise<SimilarityResultDto> {
    this.logger.log('Calculating semantic similarity between two texts');
    return this.seiXService.calculateSimilarity(dto);
  }

  /**
   * Batch similarity calculation
   */
  @Post('similarity/batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Batch semantic similarity calculation',
    description:
      'Compare a query text against multiple candidate texts and return similarity scores',
  })
  @ApiResponse({
    status: 200,
    description: 'Batch similarity scores calculated',
    type: [SimilarityResultDto],
  })
  async batchSimilarity(@Body() dto: BatchSimilarityDto): Promise<SimilarityResultDto[]> {
    this.logger.log(`Batch similarity for ${dto.candidates.length} candidates`);
    return this.seiXService.batchSimilarity(dto);
  }

  /**
   * Get available transformers
   */
  @Get('transformers')
  @ApiOperation({
    summary: 'List available transformers',
    description: 'Returns list of available domain-specific transformers (e.g., seo, marketing)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of available transformers',
    schema: {
      type: 'object',
      properties: {
        transformers: {
          type: 'array',
          items: { type: 'string' },
          example: ['seo', 'marketing', 'technical', 'content'],
        },
      },
    },
  })
  async getTransformers(): Promise<{ transformers: string[] }> {
    const transformers = await this.seiXService.getAvailableTransformers();
    return { transformers };
  }

  /**
   * SEI-X health check
   */
  @Get('health')
  @ApiOperation({
    summary: 'SEI-X service health check',
    description: 'Check if SEI-X semantic intelligence engine is operational',
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'healthy' },
        version: { type: 'string', example: '3.0.0' },
        uptime: { type: 'number', example: 86400 },
      },
    },
  })
  async healthCheck() {
    return this.seiXService.healthCheck();
  }
}
