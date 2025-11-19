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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { GSCConnectionService } from '../services/gsc-connection.service';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import {
  CreateGSCConnectionDto,
  UpdateGSCConnectionDto,
  TriggerSyncDto,
  GSCConnectionResponseDto,
  TestConnectionResponseDto,
} from '../dto/gsc-connection.dto';
import { GSCSyncJobResponseDto } from '../dto/gsc-sync-job.dto';

/**
 * GSC Connection Controller
 * Endpoints for managing GSC connections
 */
@ApiTags('GSC Connections')
@ApiBearerAuth()
@Controller('integrations/gsc/connections')
export class GSCConnectionController {
  private readonly logger = new Logger(GSCConnectionController.name);

  constructor(private readonly connectionService: GSCConnectionService) {}

  /**
   * Get all GSC connections
   * GET /integrations/gsc/connections
   */
  @Get()
  @ApiOperation({ summary: 'Get all GSC connections' })
  @ApiResponse({
    status: 200,
    description: 'List of GSC connections',
    type: [GSCConnectionResponseDto],
  })
  async getConnections(
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('includeInactive') includeInactive?: boolean,
  ): Promise<GSCConnectionResponseDto[]> {
    this.logger.log(`Getting GSC connections for tenant: ${tenantId}`);
    return this.connectionService.getConnections(
      tenantId,
      userId,
      includeInactive === true,
    );
  }

  /**
   * Get a specific GSC connection
   * GET /integrations/gsc/connections/:id
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a specific GSC connection' })
  @ApiResponse({
    status: 200,
    description: 'GSC connection details',
    type: GSCConnectionResponseDto,
  })
  async getConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ): Promise<GSCConnectionResponseDto> {
    this.logger.log(`Getting GSC connection: ${connectionId}`);
    return this.connectionService.getConnection(connectionId, tenantId);
  }

  /**
   * Create a new GSC connection
   * POST /integrations/gsc/connections
   */
  @Post()
  @ApiOperation({ summary: 'Create a new GSC connection' })
  @ApiResponse({
    status: 201,
    description: 'GSC connection created',
    type: GSCConnectionResponseDto,
  })
  async createConnection(
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateGSCConnectionDto,
  ): Promise<GSCConnectionResponseDto> {
    this.logger.log(`Creating GSC connection for site: ${dto.siteUrl}`);
    return this.connectionService.createConnection(tenantId, userId, dto);
  }

  /**
   * Update a GSC connection
   * PATCH /integrations/gsc/connections/:id
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a GSC connection' })
  @ApiResponse({
    status: 200,
    description: 'GSC connection updated',
    type: GSCConnectionResponseDto,
  })
  async updateConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateGSCConnectionDto,
  ): Promise<GSCConnectionResponseDto> {
    this.logger.log(`Updating GSC connection: ${connectionId}`);
    return this.connectionService.updateConnection(
      connectionId,
      tenantId,
      userId,
      dto,
    );
  }

  /**
   * Delete a GSC connection
   * DELETE /integrations/gsc/connections/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a GSC connection' })
  @ApiResponse({ status: 204, description: 'GSC connection deleted' })
  async deleteConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
  ): Promise<void> {
    this.logger.log(`Deleting GSC connection: ${connectionId}`);
    await this.connectionService.deleteConnection(
      connectionId,
      tenantId,
      userId,
    );
  }

  /**
   * Test GSC connection
   * POST /integrations/gsc/connections/:id/test
   */
  @Post(':id/test')
  @ApiOperation({ summary: 'Test GSC connection' })
  @ApiResponse({
    status: 200,
    description: 'Connection test result',
    type: TestConnectionResponseDto,
  })
  async testConnection(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
  ): Promise<TestConnectionResponseDto> {
    this.logger.log(`Testing GSC connection: ${connectionId}`);
    return this.connectionService.testConnection(
      connectionId,
      tenantId,
      userId,
    );
  }

  /**
   * Trigger sync for a connection
   * POST /integrations/gsc/connections/:id/sync
   */
  @Post(':id/sync')
  @ApiOperation({ summary: 'Trigger sync for a GSC connection' })
  @ApiResponse({
    status: 200,
    description: 'Sync job created',
    type: GSCSyncJobResponseDto,
  })
  async triggerSync(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto?: TriggerSyncDto,
  ): Promise<GSCSyncJobResponseDto> {
    this.logger.log(`Triggering sync for connection: ${connectionId}`);
    return this.connectionService.triggerSync(
      connectionId,
      tenantId,
      userId,
      dto,
    );
  }

  /**
   * Get sync jobs for a connection
   * GET /integrations/gsc/connections/:id/sync-jobs
   */
  @Get(':id/sync-jobs')
  @ApiOperation({ summary: 'Get sync jobs for a connection' })
  @ApiResponse({
    status: 200,
    description: 'List of sync jobs',
    type: [GSCSyncJobResponseDto],
  })
  async getConnectionSyncJobs(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
    @Query('limit') limit?: number,
  ): Promise<GSCSyncJobResponseDto[]> {
    this.logger.log(`Getting sync jobs for connection: ${connectionId}`);
    return this.connectionService.getConnectionSyncJobs(
      connectionId,
      tenantId,
      limit ? parseInt(limit.toString()) : 10,
    );
  }

  /**
   * Get connection statistics
   * GET /integrations/gsc/connections/:id/stats
   */
  @Get(':id/stats')
  @ApiOperation({ summary: 'Get connection statistics' })
  @ApiResponse({ status: 200, description: 'Connection statistics' })
  async getConnectionStats(
    @Param('id') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting stats for connection: ${connectionId}`);
    return this.connectionService.getConnectionStats(connectionId, tenantId);
  }

  /**
   * Get available sites
   * GET /integrations/gsc/connections/available-sites
   */
  @Get('available-sites')
  @ApiOperation({ summary: 'Get available GSC sites for user' })
  @ApiResponse({ status: 200, description: 'List of available sites' })
  async getAvailableSites(
    @CurrentTenant('id') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    this.logger.log(`Getting available sites for user: ${userId}`);
    return this.connectionService.getAvailableSites(userId, tenantId);
  }
}
