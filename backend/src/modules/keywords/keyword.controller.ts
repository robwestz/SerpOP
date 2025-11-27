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
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../database/entities/user-tenant.entity';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

/**
 * Keyword Controller
 * Handles keyword research, tracking, and management with AI-powered semantic analysis
 */
@ApiTags('Keywords')
@Controller('projects/:projectId/keywords')
@UseGuards(JwtAuthGuard, RolesGuard)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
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
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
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

  // ========================================
  // KEYWORD VARIATIONS & GENERATION
  // ========================================

  /**
   * Generate all keyword variations (phrase match, questions, broad match)
   * POST /projects/:projectId/keywords/variations/all
   */
  @Post('variations/all')
  @ApiOperation({
    summary: 'Generate all keyword variations',
    description: 'Generates phrase match, question-based, and broad match keyword variations',
  })
  @ApiResponse({
    status: 200,
    description: 'Keyword variations generated',
    schema: {
      type: 'object',
      properties: {
        phraseMatch: { type: 'array', items: { type: 'string' } },
        questions: { type: 'array', items: { type: 'string' } },
        broadMatch: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              keyword: { type: 'string' },
              similarity: { type: 'number' },
              type: { type: 'string', enum: ['synonym', 'related', 'semantic'] },
            },
          },
        },
        total: { type: 'number' },
      },
    },
  })
  generateAllVariations(
    @Param('projectId') projectId: string,
    @Body()
    body: {
      keyword: string;
      includePhraseMatch?: boolean;
      includeQuestions?: boolean;
      includeBroadMatch?: boolean;
      maxResults?: number;
    },
  ) {
    return this.semanticKeywordService.generateAllKeywordVariations(
      body.keyword,
      projectId,
      {
        includePhraseMatch: body.includePhraseMatch,
        includeQuestions: body.includeQuestions,
        includeBroadMatch: body.includeBroadMatch,
        maxResults: body.maxResults,
      },
    );
  }

  /**
   * Generate phrase match keyword variations
   * POST /projects/:projectId/keywords/variations/phrase-match
   */
  @Post('variations/phrase-match')
  @ApiOperation({
    summary: 'Generate phrase match keywords',
    description: 'Generates keyword variations with modifiers (best [keyword], [keyword] near me, etc.)',
  })
  @ApiResponse({
    status: 200,
    description: 'Phrase match keywords generated',
    schema: {
      type: 'array',
      items: { type: 'string' },
    },
  })
  generatePhraseMatch(
    @Body() body: { keyword: string; includeModifiers?: boolean },
  ) {
    return this.semanticKeywordService.generatePhraseMatchKeywords(
      body.keyword,
      body.includeModifiers,
    );
  }

  /**
   * Generate question-based keyword variations
   * POST /projects/:projectId/keywords/variations/questions
   */
  @Post('variations/questions')
  @ApiOperation({
    summary: 'Generate question keywords',
    description: 'Generates question-based keyword variations (how to, what is, why, etc.)',
  })
  @ApiResponse({
    status: 200,
    description: 'Question keywords generated',
    schema: {
      type: 'array',
      items: { type: 'string' },
    },
  })
  generateQuestions(@Body() body: { keyword: string }) {
    return this.semanticKeywordService.generateQuestionKeywords(body.keyword);
  }

  /**
   * Generate broad match keyword variations
   * POST /projects/:projectId/keywords/variations/broad-match
   */
  @Post('variations/broad-match')
  @ApiOperation({
    summary: 'Generate broad match keywords',
    description: 'Generates synonyms, related terms, and semantically similar keywords',
  })
  @ApiResponse({
    status: 200,
    description: 'Broad match keywords generated',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          keyword: { type: 'string' },
          similarity: { type: 'number' },
          type: { type: 'string', enum: ['synonym', 'related', 'semantic'] },
        },
      },
    },
  })
  generateBroadMatch(
    @Param('projectId') projectId: string,
    @Body() body: { keyword: string; limit?: number },
  ) {
    return this.semanticKeywordService.generateBroadMatchKeywords(
      body.keyword,
      projectId,
      body.limit,
    );
  }
}
