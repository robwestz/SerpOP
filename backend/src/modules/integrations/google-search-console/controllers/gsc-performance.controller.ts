import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GSCPerformanceService } from '../services/gsc-performance.service';
import { GSCIndexService } from '../services/gsc-index.service';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import {
  GSCPerformanceRequestDto,
  GSCPerformanceComparisonDto,
  GSCIndexStatusRequestDto,
  GSCRequestIndexingDto,
  GSCInspectUrlDto,
  GSCSitemapDto,
  GSCTestRobotsTxtDto,
} from '../dto/gsc-query.dto';

/**
 * GSC Performance Controller
 * Endpoints for performance data, index status, and sitemaps
 */
@ApiTags('GSC Performance')
@ApiBearerAuth()
@Controller('integrations/gsc/connections/:connectionId')
export class GSCPerformanceController {
  private readonly logger = new Logger(GSCPerformanceController.name);

  constructor(
    private readonly performanceService: GSCPerformanceService,
    private readonly indexService: GSCIndexService,
  ) {}

  /**
   * Get performance metrics
   * POST /integrations/gsc/connections/:connectionId/performance
   */
  @Post('performance')
  @ApiOperation({ summary: 'Get performance metrics' })
  @ApiResponse({ status: 200, description: 'Performance metrics' })
  async getPerformanceMetrics(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCPerformanceRequestDto,
  ) {
    this.logger.log(`Getting performance metrics for connection: ${connectionId}`);
    return this.performanceService.getPerformanceMetrics(
      connectionId,
      tenantId,
      userId,
      dto,
    );
  }

  /**
   * Get raw performance data
   * POST /integrations/gsc/connections/:connectionId/performance/raw
   */
  @Post('performance/raw')
  @ApiOperation({ summary: 'Get raw performance data' })
  @ApiResponse({ status: 200, description: 'Raw performance data' })
  async getRawPerformanceData(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCPerformanceRequestDto,
  ) {
    this.logger.log(`Getting raw performance data for connection: ${connectionId}`);
    return this.performanceService.getRawPerformanceData(
      connectionId,
      tenantId,
      userId,
      dto,
    );
  }

  /**
   * Get performance comparison
   * POST /integrations/gsc/connections/:connectionId/performance/comparison
   */
  @Post('performance/comparison')
  @ApiOperation({ summary: 'Compare performance between two periods' })
  @ApiResponse({ status: 200, description: 'Performance comparison' })
  async getPerformanceComparison(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCPerformanceComparisonDto,
  ) {
    this.logger.log(`Comparing performance for connection: ${connectionId}`);
    return this.performanceService.getPerformanceComparison(
      connectionId,
      tenantId,
      userId,
      dto,
    );
  }

  /**
   * Get top queries
   * GET /integrations/gsc/connections/:connectionId/queries/top
   */
  @Get('queries/top')
  @ApiOperation({ summary: 'Get top performing queries' })
  @ApiResponse({ status: 200, description: 'Top queries' })
  async getTopQueries(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('limit') limit?: number,
  ) {
    this.logger.log(`Getting top queries for connection: ${connectionId}`);
    return this.performanceService.getTopQueries(
      connectionId,
      tenantId,
      { start: startDate, end: endDate },
      limit ? parseInt(limit.toString()) : 100,
    );
  }

  /**
   * Get top pages
   * GET /integrations/gsc/connections/:connectionId/pages/top
   */
  @Get('pages/top')
  @ApiOperation({ summary: 'Get top performing pages' })
  @ApiResponse({ status: 200, description: 'Top pages' })
  async getTopPages(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('limit') limit?: number,
  ) {
    this.logger.log(`Getting top pages for connection: ${connectionId}`);
    return this.performanceService.getTopPages(
      connectionId,
      tenantId,
      { start: startDate, end: endDate },
      limit ? parseInt(limit.toString()) : 100,
    );
  }

  /**
   * Get performance anomalies
   * GET /integrations/gsc/connections/:connectionId/anomalies
   */
  @Get('anomalies')
  @ApiOperation({ summary: 'Detect performance anomalies' })
  @ApiResponse({ status: 200, description: 'Performance anomalies' })
  async getAnomalies(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @Query('lookbackDays') lookbackDays?: number,
  ) {
    this.logger.log(`Detecting anomalies for connection: ${connectionId}`);
    return this.performanceService.detectAnomalies(
      connectionId,
      tenantId,
      lookbackDays ? parseInt(lookbackDays.toString()) : 30,
    );
  }

  // ========================================================================
  // Index & Coverage Endpoints
  // ========================================================================

  /**
   * Get index status
   * GET /integrations/gsc/connections/:connectionId/index-status
   */
  @Get('index-status')
  @ApiOperation({ summary: 'Get index status' })
  @ApiResponse({ status: 200, description: 'Index status' })
  async getIndexStatus(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    this.logger.log(`Getting index status for connection: ${connectionId}`);
    return this.indexService.getIndexStatus(connectionId, tenantId, userId);
  }

  /**
   * Request indexing for URLs
   * POST /integrations/gsc/connections/:connectionId/request-indexing
   */
  @Post('request-indexing')
  @ApiOperation({ summary: 'Request indexing for URLs' })
  @ApiResponse({ status: 200, description: 'Indexing request result' })
  async requestIndexing(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCRequestIndexingDto,
  ) {
    this.logger.log(
      `Requesting indexing for ${dto.urls.length} URLs on connection: ${connectionId}`,
    );
    return this.indexService.requestIndexing(
      connectionId,
      tenantId,
      userId,
      dto.urls,
    );
  }

  /**
   * Inspect URL
   * POST /integrations/gsc/connections/:connectionId/inspect-url
   */
  @Post('inspect-url')
  @ApiOperation({ summary: 'Inspect a specific URL' })
  @ApiResponse({ status: 200, description: 'URL inspection result' })
  async inspectUrl(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCInspectUrlDto,
  ) {
    this.logger.log(`Inspecting URL: ${dto.url}`);
    return this.indexService.inspectUrl(connectionId, tenantId, userId, dto.url);
  }

  // ========================================================================
  // Sitemap Endpoints
  // ========================================================================

  /**
   * Get sitemaps
   * GET /integrations/gsc/connections/:connectionId/sitemaps
   */
  @Get('sitemaps')
  @ApiOperation({ summary: 'Get all sitemaps' })
  @ApiResponse({ status: 200, description: 'List of sitemaps' })
  async getSitemaps(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    this.logger.log(`Getting sitemaps for connection: ${connectionId}`);
    return this.indexService.getSitemaps(connectionId, tenantId, userId);
  }

  /**
   * Submit sitemap
   * POST /integrations/gsc/connections/:connectionId/sitemaps
   */
  @Post('sitemaps')
  @ApiOperation({ summary: 'Submit a new sitemap' })
  @ApiResponse({ status: 200, description: 'Sitemap submitted' })
  async submitSitemap(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCSitemapDto,
  ) {
    this.logger.log(`Submitting sitemap: ${dto.sitemapUrl}`);
    return this.indexService.submitSitemap(
      connectionId,
      tenantId,
      userId,
      dto.sitemapUrl,
    );
  }

  /**
   * Delete sitemap
   * POST /integrations/gsc/connections/:connectionId/sitemaps/delete
   */
  @Post('sitemaps/delete')
  @ApiOperation({ summary: 'Delete a sitemap' })
  @ApiResponse({ status: 200, description: 'Sitemap deleted' })
  async deleteSitemap(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCSitemapDto,
  ) {
    this.logger.log(`Deleting sitemap: ${dto.sitemapUrl}`);
    return this.indexService.deleteSitemap(
      connectionId,
      tenantId,
      userId,
      dto.sitemapUrl,
    );
  }

  /**
   * Get robots.txt
   * GET /integrations/gsc/connections/:connectionId/robots-txt
   */
  @Get('robots-txt')
  @ApiOperation({ summary: 'Get robots.txt content' })
  @ApiResponse({ status: 200, description: 'Robots.txt content' })
  async getRobotsTxt(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    this.logger.log(`Getting robots.txt for connection: ${connectionId}`);
    return this.indexService.getRobotsTxt(connectionId, tenantId, userId);
  }

  /**
   * Test robots.txt
   * POST /integrations/gsc/connections/:connectionId/test-robots-txt
   */
  @Post('test-robots-txt')
  @ApiOperation({ summary: 'Test robots.txt for URLs' })
  @ApiResponse({ status: 200, description: 'Robots.txt test result' })
  async testRobotsTxt(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: GSCTestRobotsTxtDto,
  ) {
    this.logger.log(`Testing robots.txt for ${dto.urls.length} URLs`);
    return this.indexService.testRobotsTxt(
      connectionId,
      tenantId,
      userId,
      dto.urls,
      dto.userAgent || 'Googlebot',
    );
  }
}
