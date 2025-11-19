import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { GA4AnalyticsService } from '../services/ga4-analytics.service';
import { GA4EcommerceService } from '../services/ga4-ecommerce.service';
import { GA4FunnelService } from '../services/ga4-funnel.service';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import {
  RunReportDto,
  GetMetricsDto,
  GetTrafficSourcesDto,
  GetTopPagesDto,
  GetDemographicsDto,
  GetUserJourneysDto,
  GetPathAnalysisDto,
  GetSankeyDataDto,
  GetDropoffAnalysisDto,
  GetEventsDto,
  MarkAsConversionDto,
  TrackEventDto,
  CohortAnalysisDto,
} from '../dto/ga4-analytics.dto';
import {
  GetEcommerceMetricsDto,
  GetTopProductsDto,
  GetTransactionsDto,
  GetProductPerformanceDto,
  GetShoppingBehaviorDto,
} from '../dto/ga4-ecommerce.dto';
import {
  CreateFunnelDto,
  UpdateFunnelDto,
  GetFunnelDataDto,
  CompareFunnelDto,
} from '../dto/ga4-funnel.dto';

/**
 * GA4 Analytics Controller
 * Handles all analytics and reporting endpoints
 */
@ApiTags('GA4 Analytics')
@ApiBearerAuth()
@Controller('integrations/ga4/connections/:connectionId')
export class GA4AnalyticsController {
  private readonly logger = new Logger(GA4AnalyticsController.name);

  constructor(
    private readonly ga4AnalyticsService: GA4AnalyticsService,
    private readonly ga4EcommerceService: GA4EcommerceService,
    private readonly ga4FunnelService: GA4FunnelService,
  ) {}

  // ============================================================================
  // Core Analytics
  // ============================================================================

  /**
   * Run a custom GA4 report
   * POST /integrations/ga4/connections/:connectionId/report
   */
  @Post('report')
  @ApiOperation({ summary: 'Run a custom GA4 report' })
  async runReport(
    @Param('connectionId') connectionId: string,
    @Body() dto: RunReportDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Running report for connection: ${connectionId}`);

    const report = await this.ga4AnalyticsService.runReport(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: report,
    };
  }

  /**
   * Get aggregated metrics
   * POST /integrations/ga4/connections/:connectionId/metrics
   */
  @Post('metrics')
  @ApiOperation({ summary: 'Get aggregated metrics' })
  async getMetrics(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetMetricsDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting metrics for connection: ${connectionId}`);

    const metrics = await this.ga4AnalyticsService.getMetrics(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      ...metrics,
    };
  }

  /**
   * Get traffic sources
   * POST /integrations/ga4/connections/:connectionId/traffic-sources
   */
  @Post('traffic-sources')
  @ApiOperation({ summary: 'Get traffic sources breakdown' })
  async getTrafficSources(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetTrafficSourcesDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting traffic sources for connection: ${connectionId}`);

    const sources = await this.ga4AnalyticsService.getTrafficSources(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: sources,
      count: sources.length,
    };
  }

  /**
   * Get channel grouping
   * POST /integrations/ga4/connections/:connectionId/channel-grouping
   */
  @Post('channel-grouping')
  @ApiOperation({ summary: 'Get channel grouping data' })
  async getChannelGrouping(
    @Param('connectionId') connectionId: string,
    @Body() dto: { dateRange: any },
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting channel grouping for connection: ${connectionId}`);

    const channels = await this.ga4AnalyticsService.getChannelGrouping(
      connectionId,
      tenantId,
      dto.dateRange,
    );

    return {
      success: true,
      data: channels,
    };
  }

  /**
   * Get top pages
   * POST /integrations/ga4/connections/:connectionId/top-pages
   */
  @Post('top-pages')
  @ApiOperation({ summary: 'Get top pages by traffic' })
  async getTopPages(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetTopPagesDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting top pages for connection: ${connectionId}`);

    const pages = await this.ga4AnalyticsService.getTopPages(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: pages,
      count: pages.length,
    };
  }

  /**
   * Get demographics
   * POST /integrations/ga4/connections/:connectionId/demographics
   */
  @Post('demographics')
  @ApiOperation({ summary: 'Get user demographics' })
  async getDemographics(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetDemographicsDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting demographics for connection: ${connectionId}`);

    const demographics = await this.ga4AnalyticsService.getDemographics(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: demographics,
    };
  }

  // ============================================================================
  // User Journeys & Path Analysis
  // ============================================================================

  /**
   * Get user journeys
   * POST /integrations/ga4/connections/:connectionId/journeys
   */
  @Post('journeys')
  @ApiOperation({ summary: 'Get user journeys' })
  async getUserJourneys(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetUserJourneysDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting user journeys for connection: ${connectionId}`);

    const journeys = await this.ga4AnalyticsService.getUserJourneys(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: journeys,
    };
  }

  /**
   * Get path analysis
   * POST /integrations/ga4/connections/:connectionId/path-analysis
   */
  @Post('path-analysis')
  @ApiOperation({ summary: 'Get path analysis data' })
  async getPathAnalysis(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetPathAnalysisDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting path analysis for connection: ${connectionId}`);

    const analysis = await this.ga4AnalyticsService.getPathAnalysis(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: analysis,
    };
  }

  /**
   * Get Sankey diagram data
   * POST /integrations/ga4/connections/:connectionId/sankey-data
   */
  @Post('sankey-data')
  @ApiOperation({ summary: 'Get Sankey diagram data for user flow' })
  async getSankeyData(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetSankeyDataDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting Sankey data for connection: ${connectionId}`);

    const sankeyData = await this.ga4AnalyticsService.getSankeyData(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: sankeyData,
    };
  }

  /**
   * Get dropoff analysis
   * POST /integrations/ga4/connections/:connectionId/dropoff-analysis
   */
  @Post('dropoff-analysis')
  @ApiOperation({ summary: 'Get drop-off analysis for a page' })
  async getDropoffAnalysis(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetDropoffAnalysisDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting dropoff analysis for connection: ${connectionId}`);

    const analysis = await this.ga4AnalyticsService.getDropoffAnalysis(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: analysis,
    };
  }

  // ============================================================================
  // Events & Conversions
  // ============================================================================

  /**
   * Get events
   * POST /integrations/ga4/connections/:connectionId/events
   */
  @Post('events')
  @ApiOperation({ summary: 'Get events data' })
  async getEvents(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetEventsDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting events for connection: ${connectionId}`);

    const events = await this.ga4AnalyticsService.getEvents(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: events,
    };
  }

  /**
   * Get conversion events
   * GET /integrations/ga4/connections/:connectionId/conversion-events
   */
  @Get('conversion-events')
  @ApiOperation({ summary: 'Get conversion events' })
  async getConversionEvents(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting conversion events for connection: ${connectionId}`);

    const events = await this.ga4AnalyticsService.getConversionEvents(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: events,
    };
  }

  // ============================================================================
  // E-commerce
  // ============================================================================

  /**
   * Get e-commerce metrics
   * POST /integrations/ga4/connections/:connectionId/ecommerce/metrics
   */
  @Post('ecommerce/metrics')
  @ApiOperation({ summary: 'Get e-commerce metrics' })
  async getEcommerceMetrics(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetEcommerceMetricsDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting e-commerce metrics for connection: ${connectionId}`);

    const metrics = await this.ga4EcommerceService.getEcommerceMetrics(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: metrics,
    };
  }

  /**
   * Get top products
   * POST /integrations/ga4/connections/:connectionId/ecommerce/products
   */
  @Post('ecommerce/products')
  @ApiOperation({ summary: 'Get top products' })
  async getTopProducts(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetTopProductsDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting top products for connection: ${connectionId}`);

    const products = await this.ga4EcommerceService.getTopProducts(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: products,
    };
  }

  /**
   * Get transactions
   * POST /integrations/ga4/connections/:connectionId/ecommerce/transactions
   */
  @Post('ecommerce/transactions')
  @ApiOperation({ summary: 'Get recent transactions' })
  async getTransactions(
    @Param('connectionId') connectionId: string,
    @Body() dto: GetTransactionsDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting transactions for connection: ${connectionId}`);

    const transactions = await this.ga4EcommerceService.getTransactions(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: transactions,
    };
  }

  // ============================================================================
  // Funnels
  // ============================================================================

  /**
   * Get all funnels
   * GET /integrations/ga4/connections/:connectionId/funnels
   */
  @Get('funnels')
  @ApiOperation({ summary: 'Get all funnels for a connection' })
  async getFunnels(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting funnels for connection: ${connectionId}`);

    const funnels = await this.ga4FunnelService.getFunnels(connectionId, tenantId);

    return {
      success: true,
      data: funnels,
    };
  }

  /**
   * Get a specific funnel
   * GET /integrations/ga4/connections/:connectionId/funnels/:funnelId
   */
  @Get('funnels/:funnelId')
  @ApiOperation({ summary: 'Get a specific funnel' })
  async getFunnel(
    @Param('connectionId') connectionId: string,
    @Param('funnelId') funnelId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting funnel: ${funnelId}`);

    const funnel = await this.ga4FunnelService.getFunnel(
      funnelId,
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: funnel,
    };
  }

  /**
   * Create a funnel
   * POST /integrations/ga4/connections/:connectionId/funnels
   */
  @Post('funnels')
  @ApiOperation({ summary: 'Create a new funnel' })
  async createFunnel(
    @Param('connectionId') connectionId: string,
    @Body() dto: CreateFunnelDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Creating funnel for connection: ${connectionId}`);

    const funnel = await this.ga4FunnelService.createFunnel(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      message: 'Funnel created successfully',
      data: funnel,
    };
  }

  /**
   * Update a funnel
   * PATCH /integrations/ga4/connections/:connectionId/funnels/:funnelId
   */
  @Post('funnels/:funnelId')
  @ApiOperation({ summary: 'Update a funnel' })
  async updateFunnel(
    @Param('connectionId') connectionId: string,
    @Param('funnelId') funnelId: string,
    @Body() dto: UpdateFunnelDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Updating funnel: ${funnelId}`);

    const funnel = await this.ga4FunnelService.updateFunnel(
      funnelId,
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      message: 'Funnel updated successfully',
      data: funnel,
    };
  }

  /**
   * Get funnel data/analysis
   * POST /integrations/ga4/connections/:connectionId/funnels/:funnelId/data
   */
  @Post('funnels/:funnelId/data')
  @ApiOperation({ summary: 'Get funnel analysis data' })
  async getFunnelData(
    @Param('connectionId') connectionId: string,
    @Param('funnelId') funnelId: string,
    @Body() dto: GetFunnelDataDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting funnel data for funnel: ${funnelId}`);

    const data = await this.ga4FunnelService.getFunnelData(
      funnelId,
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data,
    };
  }

  /**
   * Compare funnel performance
   * POST /integrations/ga4/connections/:connectionId/funnels/:funnelId/compare
   */
  @Post('funnels/:funnelId/compare')
  @ApiOperation({ summary: 'Compare funnel performance' })
  async compareFunnel(
    @Param('connectionId') connectionId: string,
    @Param('funnelId') funnelId: string,
    @Body() dto: CompareFunnelDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Comparing funnel: ${funnelId}`);

    const comparison = await this.ga4FunnelService.compareFunnel(
      funnelId,
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      data: comparison,
    };
  }
}
