import {
  Controller,
  Get,
  Param,
  Query,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { GA4RealtimeService } from '../services/ga4-realtime.service';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';

/**
 * GA4 Realtime Controller
 * Handles real-time analytics endpoints
 */
@ApiTags('GA4 Realtime')
@ApiBearerAuth()
@Controller('integrations/ga4/connections/:connectionId/realtime')
export class GA4RealtimeController {
  private readonly logger = new Logger(GA4RealtimeController.name);

  constructor(private readonly ga4RealtimeService: GA4RealtimeService) {}

  /**
   * Get real-time overview
   * GET /integrations/ga4/connections/:connectionId/realtime
   */
  @Get()
  @ApiOperation({ summary: 'Get current real-time data' })
  @ApiResponse({ status: 200, description: 'Returns real-time overview' })
  async getRealtimeOverview(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting real-time overview for connection: ${connectionId}`);

    const overview = await this.ga4RealtimeService.getRealtimeOverview(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: overview,
    };
  }

  /**
   * Get real-time dashboard (comprehensive)
   * GET /integrations/ga4/connections/:connectionId/realtime/dashboard
   */
  @Get('dashboard')
  @ApiOperation({ summary: 'Get comprehensive real-time dashboard data' })
  @ApiResponse({ status: 200, description: 'Returns complete real-time dashboard' })
  async getRealtimeDashboard(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting real-time dashboard for connection: ${connectionId}`);

    const dashboard = await this.ga4RealtimeService.getRealtimeDashboard(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: dashboard,
    };
  }

  /**
   * Get active users by page
   * GET /integrations/ga4/connections/:connectionId/realtime/pages
   */
  @Get('pages')
  @ApiOperation({ summary: 'Get real-time active users by page' })
  async getActiveUsersByPage(
    @Param('connectionId') connectionId: string,
    @Query('limit') limit?: number,
    @CurrentTenant('id') tenantId?: string,
  ) {
    this.logger.log(`Getting active users by page for connection: ${connectionId}`);

    const pages = await this.ga4RealtimeService.getActiveUsersByPage(
      connectionId,
      tenantId,
      limit ? parseInt(limit.toString()) : 20,
    );

    return {
      success: true,
      data: pages,
    };
  }

  /**
   * Get active users by location
   * GET /integrations/ga4/connections/:connectionId/realtime/locations
   */
  @Get('locations')
  @ApiOperation({ summary: 'Get real-time active users by location' })
  async getActiveUsersByLocation(
    @Param('connectionId') connectionId: string,
    @Query('limit') limit?: number,
    @CurrentTenant('id') tenantId?: string,
  ) {
    this.logger.log(`Getting active users by location for connection: ${connectionId}`);

    const locations = await this.ga4RealtimeService.getActiveUsersByLocation(
      connectionId,
      tenantId,
      limit ? parseInt(limit.toString()) : 50,
    );

    return {
      success: true,
      data: locations,
    };
  }

  /**
   * Get active users by device
   * GET /integrations/ga4/connections/:connectionId/realtime/devices
   */
  @Get('devices')
  @ApiOperation({ summary: 'Get real-time active users by device' })
  async getActiveUsersByDevice(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting active users by device for connection: ${connectionId}`);

    const devices = await this.ga4RealtimeService.getActiveUsersByDevice(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: devices,
    };
  }

  /**
   * Get real-time traffic sources
   * GET /integrations/ga4/connections/:connectionId/realtime/traffic-sources
   */
  @Get('traffic-sources')
  @ApiOperation({ summary: 'Get real-time traffic sources' })
  async getRealtimeTrafficSources(
    @Param('connectionId') connectionId: string,
    @Query('limit') limit?: number,
    @CurrentTenant('id') tenantId?: string,
  ) {
    this.logger.log(`Getting real-time traffic sources for connection: ${connectionId}`);

    const sources = await this.ga4RealtimeService.getRealtimeTrafficSources(
      connectionId,
      tenantId,
      limit ? parseInt(limit.toString()) : 20,
    );

    return {
      success: true,
      data: sources,
    };
  }

  /**
   * Get real-time events
   * GET /integrations/ga4/connections/:connectionId/realtime/events
   */
  @Get('events')
  @ApiOperation({ summary: 'Get real-time events' })
  async getRealtimeEvents(
    @Param('connectionId') connectionId: string,
    @Query('limit') limit?: number,
    @CurrentTenant('id') tenantId?: string,
  ) {
    this.logger.log(`Getting real-time events for connection: ${connectionId}`);

    const events = await this.ga4RealtimeService.getRealtimeEvents(
      connectionId,
      tenantId,
      limit ? parseInt(limit.toString()) : 20,
    );

    return {
      success: true,
      data: events,
    };
  }

  /**
   * Get real-time conversions
   * GET /integrations/ga4/connections/:connectionId/realtime/conversions
   */
  @Get('conversions')
  @ApiOperation({ summary: 'Get real-time conversions' })
  async getRealtimeConversions(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting real-time conversions for connection: ${connectionId}`);

    const conversions = await this.ga4RealtimeService.getRealtimeConversions(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: conversions,
    };
  }
}
