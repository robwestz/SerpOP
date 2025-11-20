import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ContentOptimizerService } from './content-optimizer.service';
import { SemanticContentService } from './semantic-content.service';
import { AnalyzeContentDto } from './dto/analyze-content.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * Content Controller
 * Handles content optimization and analysis with AI-powered semantic intelligence
 */
@ApiTags('Content')
@Controller('projects/:projectId/content')
@UseGuards(JwtAuthGuard)
export class ContentController {
  constructor(
    private readonly contentOptimizerService: ContentOptimizerService,
    private readonly semanticContentService: SemanticContentService,
  ) {}

  /**
   * Analyze content for a URL
   * POST /projects/:projectId/content/analyze
   */
  @Post('analyze')
  analyze(
    @Param('projectId') projectId: string,
    @Body() analyzeDto: AnalyzeContentDto,
  ) {
    return this.contentOptimizerService.analyze(analyzeDto, projectId);
  }

  /**
   * Get all content scores
   * GET /projects/:projectId/content
   */
  @Get()
  findAll(@Param('projectId') projectId: string) {
    return this.contentOptimizerService.findAll(projectId);
  }

  /**
   * Get content statistics
   * GET /projects/:projectId/content/statistics
   */
  @Get('statistics')
  getStatistics(@Param('projectId') projectId: string) {
    return this.contentOptimizerService.getStatistics(projectId);
  }

  // ========================================
  // SEMANTIC CONTENT ANALYSIS (SEI-X)
  // ========================================

  /**
   * Perform deep semantic analysis of content
   * POST /projects/:projectId/content/semantic/analyze
   */
  @Post('semantic/analyze')
  @ApiOperation({
    summary: 'AI-powered semantic content analysis',
    description: 'Analyzes content using SEI-X for semantic quality, topic coverage, and optimization opportunities',
  })
  @ApiResponse({ status: 200, description: 'Semantic analysis completed' })
  analyzeSemantics(
    @Param('projectId') projectId: string,
    @Body() body: {
      content: string;
      targetKeyword?: string;
      language?: string;
      extractEntities?: boolean;
    },
  ) {
    return this.semanticContentService.analyzeContentSemantics(body.content, {
      targetKeyword: body.targetKeyword,
      language: body.language,
      extractEntities: body.extractEntities,
    });
  }

  /**
   * Analyze content gap
   * POST /projects/:projectId/content/semantic/gap-analysis
   */
  @Post('semantic/gap-analysis')
  @ApiOperation({
    summary: 'Content gap analysis',
    description: 'Identifies missing keywords and topics compared to target keyword and competitors',
  })
  @ApiResponse({ status: 200, description: 'Gap analysis completed' })
  analyzeContentGap(
    @Param('projectId') projectId: string,
    @Body() body: {
      yourContent: string;
      targetKeyword: string;
      competitorContent?: string[];
    },
  ) {
    return this.semanticContentService.analyzeContentGap(
      body.yourContent,
      body.targetKeyword,
      body.competitorContent,
    );
  }

  /**
   * Compare two pieces of content
   * POST /projects/:projectId/content/semantic/compare
   */
  @Post('semantic/compare')
  @ApiOperation({
    summary: 'Compare content similarity',
    description: 'Compares two pieces of content for semantic similarity and unique keywords',
  })
  @ApiResponse({ status: 200, description: 'Comparison completed' })
  compareContent(
    @Param('projectId') projectId: string,
    @Body() body: {
      content1: string;
      content2: string;
    },
  ) {
    return this.semanticContentService.compareContent(body.content1, body.content2);
  }

  /**
   * Generate content optimization suggestions
   * POST /projects/:projectId/content/semantic/optimize
   */
  @Post('semantic/optimize')
  @ApiOperation({
    summary: 'Generate optimization suggestions',
    description: 'AI-powered content optimization recommendations based on semantic analysis',
  })
  @ApiResponse({ status: 200, description: 'Optimization suggestions generated' })
  generateOptimizations(
    @Param('projectId') projectId: string,
    @Body() body: {
      content: string;
      targetKeyword: string;
    },
  ) {
    return this.semanticContentService.generateOptimizationSuggestions(
      body.content,
      body.targetKeyword,
    );
  }
}
