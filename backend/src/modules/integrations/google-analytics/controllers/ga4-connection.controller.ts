import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { GA4ConnectionService } from '../services/ga4-connection.service';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import {
  CreateGA4ConnectionDto,
  UpdateGA4ConnectionDto,
  SyncPropertiesDto,
} from '../dto/ga4-connection.dto';

/**
 * GA4 Connection Controller
 * Handles GA4 connection management endpoints
 */
@ApiTags('GA4 Connections')
@ApiBearerAuth()
@Controller('integrations/ga4/connections')
export class GA4ConnectionController {
  private readonly logger = new Logger(GA4ConnectionController.name);

  constructor(private readonly ga4ConnectionService: GA4ConnectionService) {}

  /**
   * Get all GA4 connections
   * GET /integrations/ga4/connections
   */
  @Get()
  @ApiOperation({ summary: 'Get all GA4 connections for the current tenant' })
  @ApiResponse({ status: 200, description: 'Returns all GA4 connections' })
  async getConnections(
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId?: string,
  ) {
    this.logger.log(`Getting GA4 connections for tenant: ${tenantId}`);

    const connections = await this.ga4ConnectionService.getConnections(tenantId, userId);

    return {
      success: true,
      data: connections,
      count: connections.length,
    };
  }

  /**
   * Get a specific GA4 connection
   * GET /integrations/ga4/connections/:id
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a specific GA4 connection by ID' })
  @ApiResponse({ status: 200, description: 'Returns the GA4 connection' })
  @ApiResponse({ status: 404, description: 'Connection not found' })
  async getConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting GA4 connection: ${connectionId}`);

    const connection = await this.ga4ConnectionService.getConnection(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: connection,
    };
  }

  /**
   * Create a new GA4 connection
   * POST /integrations/ga4/connections
   */
  @Post()
  @ApiOperation({ summary: 'Create a new GA4 connection' })
  @ApiResponse({ status: 201, description: 'Connection created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  async createConnection(
    @Body() dto: CreateGA4ConnectionDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Creating GA4 connection for property: ${dto.propertyId}`);

    const connection = await this.ga4ConnectionService.createConnection(
      userId,
      tenantId,
      dto,
    );

    return {
      success: true,
      message: 'GA4 connection created successfully',
      data: connection,
    };
  }

  /**
   * Update a GA4 connection
   * PATCH /integrations/ga4/connections/:id
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a GA4 connection' })
  @ApiResponse({ status: 200, description: 'Connection updated successfully' })
  @ApiResponse({ status: 404, description: 'Connection not found' })
  async updateConnection(
    @Param('id') connectionId: string,
    @Body() dto: UpdateGA4ConnectionDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Updating GA4 connection: ${connectionId}`);

    const connection = await this.ga4ConnectionService.updateConnection(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      message: 'Connection updated successfully',
      data: connection,
    };
  }

  /**
   * Delete a GA4 connection
   * DELETE /integrations/ga4/connections/:id
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a GA4 connection' })
  @ApiResponse({ status: 200, description: 'Connection deleted successfully' })
  @ApiResponse({ status: 404, description: 'Connection not found' })
  async deleteConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Deleting GA4 connection: ${connectionId}`);

    await this.ga4ConnectionService.deleteConnection(connectionId, tenantId);

    return {
      success: true,
      message: 'Connection deleted successfully',
    };
  }

  /**
   * Test GA4 connection health
   * POST /integrations/ga4/connections/:id/test
   */
  @Post(':id/test')
  @ApiOperation({ summary: 'Test GA4 connection health' })
  @ApiResponse({ status: 200, description: 'Connection test results' })
  async testConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Testing GA4 connection: ${connectionId}`);

    const result = await this.ga4ConnectionService.testConnection(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      ...result,
    };
  }

  /**
   * Synchronize property details
   * POST /integrations/ga4/connections/:id/sync-properties
   */
  @Post(':id/sync-properties')
  @ApiOperation({ summary: 'Synchronize GA4 property details and metadata' })
  @ApiResponse({ status: 200, description: 'Properties synchronized successfully' })
  async syncProperties(
    @Param('id') connectionId: string,
    @Body() dto: SyncPropertiesDto,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Syncing properties for connection: ${connectionId}`);

    const connection = await this.ga4ConnectionService.syncProperties(
      connectionId,
      tenantId,
      dto,
    );

    return {
      success: true,
      message: 'Properties synchronized successfully',
      data: connection,
    };
  }

  /**
   * Get data streams for a connection
   * GET /integrations/ga4/connections/:id/data-streams
   */
  @Get(':id/data-streams')
  @ApiOperation({ summary: 'Get data streams for a GA4 connection' })
  @ApiResponse({ status: 200, description: 'Returns data streams' })
  async getDataStreams(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting data streams for connection: ${connectionId}`);

    const dataStreams = await this.ga4ConnectionService.getDataStreams(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      data: dataStreams,
      count: dataStreams.length,
    };
  }
}
