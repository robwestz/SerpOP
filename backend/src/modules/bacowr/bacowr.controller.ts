import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { BacoService } from './bacowr.service';
import { GenerateContentDto } from './dto/generate-content.dto';
import { CreatePublisherProfileDto } from './dto/create-publisher-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * BACOWR Controller
 * AI-Powered Content Generation - Our KILLER USP!
 *
 * This controller provides endpoints for:
 * - AI-powered content generation
 * - Publisher profiling
 * - Generation status tracking
 * - Health monitoring
 */
@ApiTags('bacowr')
@Controller('projects/:projectId/bacowr')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BacoController {
  constructor(private readonly bacoService: BacoService) {}

  /**
   * Generate AI-powered backlink content
   *
   * This is the feature that sets us apart from ALL competitors!
   * Uses Claude API + Next-A1 Framework to create SERP-optimized content.
   */
  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate AI-powered backlink content',
    description:
      'Uses Claude API with proprietary Next-A1 Framework to create SERP-optimized content that publishers want',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Content generation started successfully',
    schema: {
      example: {
        job_id: 'gen_1234567890',
        status: 'processing',
        metadata: {
          started_at: '2024-01-15T10:30:00Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input parameters',
  })
  @ApiResponse({
    status: 503,
    description: 'BACOWR service unavailable',
  })
  async generateContent(
    @Param('projectId') projectId: string,
    @Body() dto: GenerateContentDto,
  ) {
    return this.bacoService.generateContent(dto);
  }

  /**
   * Get generation status
   * Poll this endpoint to check if generation is complete
   */
  @Get('status/:jobId')
  @ApiOperation({
    summary: 'Get content generation status',
    description: 'Check the status of a content generation job',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    type: 'string',
  })
  @ApiParam({
    name: 'jobId',
    description: 'Job ID from generation request',
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Job status retrieved',
    schema: {
      example: {
        job_id: 'gen_1234567890',
        status: 'completed',
        content: '# Generated Content...',
        quality_score: 0.87,
        serp_alignment_score: 0.82,
        recommendations: [
          'Great work! Content is well-optimized',
        ],
        generated_at: '2024-01-15T10:30:15Z',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Job not found',
  })
  async getStatus(
    @Param('projectId') projectId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.bacoService.getGenerationStatus(jobId);
  }

  /**
   * Create publisher profile
   * Analyzes a publisher's content to match your content to their style
   */
  @Post('publishers/profile')
  @ApiOperation({
    summary: 'Create publisher profile',
    description:
      'Analyze a publisher to understand their content style, tone, and editorial guidelines',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    type: 'string',
  })
  @ApiResponse({
    status: 201,
    description: 'Publisher profile created',
    schema: {
      example: {
        profile_id: 'pub_1234567890',
        domain: 'example.com',
        writing_style: 'Professional and informative',
        average_word_count: 1200,
        tone: 'professional',
        quality_score: 0.87,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid domain',
  })
  async createPublisherProfile(
    @Param('projectId') projectId: string,
    @Body() dto: CreatePublisherProfileDto,
  ) {
    return this.bacoService.createPublisherProfile(dto);
  }

  /**
   * Get publisher profile
   */
  @Get('publishers/:profileId')
  @ApiOperation({
    summary: 'Get publisher profile',
    description: 'Retrieve a previously created publisher profile',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    type: 'string',
  })
  @ApiParam({
    name: 'profileId',
    description: 'Publisher profile ID',
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Publisher profile retrieved',
  })
  @ApiResponse({
    status: 404,
    description: 'Publisher profile not found',
  })
  async getPublisherProfile(
    @Param('projectId') projectId: string,
    @Param('profileId') profileId: string,
  ) {
    return this.bacoService.getPublisherProfile(profileId);
  }

  /**
   * Health check
   * Verify BACOWR service is operational
   */
  @Get('health')
  @ApiOperation({
    summary: 'Check BACOWR service health',
    description: 'Verify the BACOWR microservice is running and accessible',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
    schema: {
      example: {
        status: 'healthy',
        bacowr: {
          status: 'healthy',
          service: 'bacowr',
          version: '2.0.0',
          claude_api: 'configured',
        },
      },
    },
  })
  async healthCheck(@Param('projectId') projectId: string) {
    return this.bacoService.healthCheck();
  }
}
