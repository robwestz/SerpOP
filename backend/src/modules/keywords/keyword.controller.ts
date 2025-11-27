import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { KeywordService } from './keyword.service';
import { SemanticKeywordService } from './semantic-keyword.service';
import { CreateKeywordDto } from './dto/create-keyword.dto';
import { UpdateKeywordDto } from './dto/update-keyword.dto';
import { KeywordQueryDto } from './dto/keyword-query.dto';
import { KeywordResearchDto } from './dto/keyword-research.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

/**
 * Keyword Controller
 * Handles keyword research, tracking, and management with AI-powered semantic analysis
 */
@ApiTags('Keywords')
@Controller('projects/:projectId/keywords')
@UseGuards(JwtAuthGuard)
export class KeywordController {
  constructor(
    private readonly keywordService: KeywordService,
    private readonly semanticKeywordService: SemanticKeywordService,
  ) {}

  /**
   * Create a new keyword for tracking
   * POST /projects/:projectId/keywords
   */
  @Post()
  create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() createKeywordDto: CreateKeywordDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.create(createKeywordDto, projectId, tenantId);
  }

  /**
   * Get all keywords for a project
   * GET /projects/:projectId/keywords
   */
  @Get()
  findAll(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: KeywordQueryDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.findAll(projectId, query, tenantId);
  }

  /**
   * Get keyword statistics
   * GET /projects/:projectId/keywords/statistics
   */
  @Get('statistics')
  getStatistics(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.getStatistics(projectId, tenantId);
  }

  /**
   * Research keywords (get suggestions)
   * POST /projects/:projectId/keywords/research
   */
  @Post('research')
  research(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() researchDto: KeywordResearchDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.researchKeywords(
      researchDto.seedKeyword,
      projectId,
      tenantId,
      researchDto.limit,
    );
  }

  /**
   * Bulk import keywords
   * POST /projects/:projectId/keywords/bulk-import
   */
  @Post('bulk-import')
  bulkImport(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() keywords: CreateKeywordDto[],
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.bulkImport(keywords, projectId, tenantId);
  }

  /**
   * Get a specific keyword
   * GET /projects/:projectId/keywords/:id
   */
  @Get(':id')
  findOne(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.findOne(id, projectId, tenantId);
  }

  /**
   * Update a keyword
   * PATCH /projects/:projectId/keywords/:id
   */
  @Patch(':id')
  update(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateKeywordDto: UpdateKeywordDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.update(id, updateKeywordDto, projectId, tenantId);
  }

  /**
   * Delete a keyword
   * DELETE /projects/:projectId/keywords/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.remove(id, projectId, tenantId);
  }

  /**
   * Update keyword position
   * PATCH /projects/:projectId/keywords/:id/position
   */
  @Patch(':id/position')
  updatePosition(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('position') position: number,
    @CurrentTenant() tenantId: string,
  ) {
    return this.keywordService.updatePosition(id, position, projectId, tenantId);
  }

  // ========================================
  // SEMANTIC ANALYSIS ENDPOINTS (SEI-X)
  // ========================================

  /**
   * Analyze content and extract semantic keywords using AI
   * POST /projects/:projectId/keywords/semantic/analyze
   */
  @Post('semantic/analyze')
  @ApiOperation({
    summary: 'AI-powered semantic keyword extraction from content',
    description: 'Analyzes content using SEI-X to extract semantically relevant keywords with confidence scores',
  })
  @ApiResponse({ status: 200, description: 'Keywords extracted successfully' })
  analyzeContent(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: {
      content: string;
      transformer?: string;
      language?: string;
      minConfidence?: number;
      maxKeywords?: number;
    },
    @CurrentTenant() tenantId: string,
  ) {
    return this.semanticKeywordService.analyzeContent(projectId, tenantId, body.content, {
      transformer: body.transformer,
      language: body.language,
      minConfidence: body.minConfidence,
      maxKeywords: body.maxKeywords,
    });
  }

  /**
   * Get semantic keyword clusters using graph analysis
   * GET /projects/:projectId/keywords/semantic/clusters
   */
  @Get('semantic/clusters')
  @ApiOperation({
    summary: 'Get semantic keyword clusters',
    description: 'Returns keyword groups based on semantic relationships using Neo4j graph analysis',
  })
  @ApiResponse({ status: 200, description: 'Clusters retrieved successfully' })
  getSemanticClusters(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('minWeight') minWeight?: number,
    @CurrentTenant() tenantId: string,
  ) {
    return this.semanticKeywordService.getSemanticClusters(
      projectId,
      tenantId,
      minWeight ? parseFloat(minWeight.toString()) : 0.5,
    );
  }

  /**
   * Find semantically similar keywords
   * GET /projects/:projectId/keywords/semantic/similar/:keyword
   */
  @Get('semantic/similar/:keyword')
  @ApiOperation({
    summary: 'Find semantically similar keywords',
    description: 'Uses AI to find keywords with similar semantic meaning',
  })
  @ApiResponse({ status: 200, description: 'Similar keywords found' })
  findSimilarKeywords(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('keyword') keyword: string,
    @Query('limit') limit?: number,
    @CurrentTenant() tenantId: string,
  ) {
    return this.semanticKeywordService.findSimilarKeywords(
      keyword,
      projectId,
      tenantId,
      limit ? parseInt(limit.toString()) : 10,
    );
  }

  /**
   * Get keyword relationship graph for visualization
   * GET /projects/:projectId/keywords/semantic/graph
   */
  @Get('semantic/graph')
  @ApiOperation({
    summary: 'Get keyword relationship graph',
    description: 'Returns graph data (nodes and edges) for visualizing semantic keyword relationships',
  })
  @ApiResponse({
    status: 200,
    description: 'Graph data retrieved',
    schema: {
      type: 'object',
      properties: {
        nodes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              confidence: { type: 'number' },
              category: { type: 'string' },
              size: { type: 'number' },
            },
          },
        },
        edges: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              source: { type: 'string' },
              target: { type: 'string' },
              weight: { type: 'number' },
              type: { type: 'string' },
            },
          },
        },
      },
    },
  })
  getKeywordGraph(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('maxNodes') maxNodes?: number,
    @CurrentTenant() tenantId: string,
  ) {
    return this.semanticKeywordService.getKeywordGraph(
      projectId,
      tenantId,
      maxNodes ? parseInt(maxNodes.toString()) : 50,
    );
  }

  /**
   * Group keywords by semantic similarity
   * GET /projects/:projectId/keywords/semantic/groups
   */
  @Get('semantic/groups')
  @ApiOperation({
    summary: 'Group keywords by semantic similarity',
    description: 'Automatically groups keywords into semantic clusters',
  })
  @ApiResponse({ status: 200, description: 'Keyword groups created' })
  groupKeywordsBySemantic(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('threshold') threshold?: number,
    @CurrentTenant() tenantId: string,
  ) {
    return this.semanticKeywordService.groupKeywordsBySemantic(
      projectId,
      tenantId,
      threshold ? parseFloat(threshold.toString()) : 0.7,
    );
  }

  /**
   * Sync existing keywords to Neo4j graph
   * POST /projects/:projectId/keywords/semantic/sync
   */
  @Post('semantic/sync')
  @ApiOperation({
    summary: 'Sync keywords to Neo4j graph database',
    description: 'Synchronizes existing keywords to the graph database for semantic analysis',
  })
  @ApiResponse({ status: 200, description: 'Keywords synced successfully' })
  syncKeywordsToGraph(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.semanticKeywordService.syncKeywordsToGraph(projectId, tenantId);
  }
}
