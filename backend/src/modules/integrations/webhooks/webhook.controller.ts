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
import { WebhookService } from './webhook.service';
import { WebhookDeliveryService } from './delivery.service';
import { WebhookEventService } from './services/webhook-event.service';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import {
  CreateWebhookDto,
  UpdateWebhookDto,
  TriggerWebhookDto,
  TestWebhookDto,
} from './dto/webhook.dto';

/**
 * Webhook Controller
 * API endpoints for webhook management and delivery
 * ~250 LOC
 */
@Controller('integrations/webhooks')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    private readonly webhookService: WebhookService,
    private readonly deliveryService: WebhookDeliveryService,
    private readonly eventService: WebhookEventService,
  ) {}

  // ============================================================================
  // Webhook CRUD Operations
  // ============================================================================

  /**
   * Create webhook
   * POST /integrations/webhooks
   */
  @Post()
  async create(
    @CurrentTenant('id') tenantId: string,
    @Body() dto: CreateWebhookDto,
  ) {
    this.logger.log('Creating webhook');

    const webhook = await this.webhookService.create(tenantId, dto);

    return {
      success: true,
      webhook: {
        ...webhook,
        statistics: webhook.getStatistics(),
      },
    };
  }

  /**
   * List all webhooks with pagination
   * GET /integrations/webhooks
   */
  @Get()
  async findAll(
    @CurrentTenant('id') tenantId: string,
    @Query('projectId') projectId?: string,
    @Query('isActive') isActive?: string,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
  ) {
    this.logger.log('Listing webhooks');

    const isActiveBool =
      isActive === 'true' ? true : isActive === 'false' ? false : undefined;

    const { webhooks, total } = await this.webhookService.findAll(
      tenantId,
      projectId,
      isActiveBool,
      limit,
      offset,
    );

    return {
      success: true,
      webhooks: webhooks.map(w => ({
        ...w,
        statistics: w.getStatistics(),
      })),
      total,
      page: Math.floor(offset / limit) + 1,
      limit,
      hasMore: offset + limit < total,
    };
  }

  /**
   * Get webhook by ID
   * GET /integrations/webhooks/:id
   */
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting webhook: ${id}`);

    const webhook = await this.webhookService.findOne(id, tenantId);

    return {
      success: true,
      webhook: {
        ...webhook,
        statistics: webhook.getStatistics(),
      },
    };
  }

  /**
   * Update webhook
   * PATCH /integrations/webhooks/:id
   */
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
    @Body() dto: UpdateWebhookDto,
  ) {
    this.logger.log(`Updating webhook: ${id}`);

    const webhook = await this.webhookService.update(id, tenantId, dto);

    return {
      success: true,
      webhook: {
        ...webhook,
        statistics: webhook.getStatistics(),
      },
    };
  }

  /**
   * Delete webhook
   * DELETE /integrations/webhooks/:id
   */
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Deleting webhook: ${id}`);

    await this.webhookService.remove(id, tenantId);

    return {
      success: true,
      message: 'Webhook deleted successfully',
    };
  }

  /**
   * Toggle webhook active status
   * PATCH /integrations/webhooks/:id/toggle
   */
  @Patch(':id/toggle')
  async toggleWebhook(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
    @Body() body: { isActive: boolean },
  ) {
    this.logger.log(`Toggling webhook: ${id}`);

    const webhook = await this.webhookService.toggleActive(
      id,
      tenantId,
      body.isActive,
    );

    return {
      success: true,
      webhook: {
        ...webhook,
        statistics: webhook.getStatistics(),
      },
    };
  }

  // ============================================================================
  // Webhook Delivery & Testing
  // ============================================================================

  /**
   * Get webhook deliveries
   * GET /integrations/webhooks/:id/deliveries
   */
  @Get(':id/deliveries')
  async getDeliveries(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
  ) {
    this.logger.log(`Getting deliveries for webhook: ${id}`);

    const { deliveries, total } = await this.webhookService.getDeliveries(
      id,
      tenantId,
      limit,
      offset,
    );

    return {
      success: true,
      deliveries,
      total,
      page: Math.floor(offset / limit) + 1,
      limit,
      hasMore: offset + limit < total,
    };
  }

  /**
   * Get delivery logs
   * GET /integrations/webhooks/:id/logs
   */
  @Get(':id/logs')
  async getDeliveryLogs(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
    @Query('limit') limit: number = 100,
  ) {
    this.logger.log(`Getting delivery logs for webhook: ${id}`);

    const logs = await this.webhookService.getDeliveryLogs(id, tenantId, limit);

    return {
      success: true,
      logs,
    };
  }

  /**
   * Clear delivery logs
   * DELETE /integrations/webhooks/:id/logs
   */
  @Delete(':id/logs')
  async clearDeliveryLogs(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Clearing delivery logs for webhook: ${id}`);

    await this.webhookService.clearDeliveryLogs(id, tenantId);

    return {
      success: true,
      message: 'Delivery logs cleared',
    };
  }

  /**
   * Get delivery statistics
   * GET /integrations/webhooks/:id/statistics
   */
  @Get(':id/statistics')
  async getStatistics(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting statistics for webhook: ${id}`);

    const statistics = await this.webhookService.getStatistics(id, tenantId);

    return {
      success: true,
      statistics,
    };
  }

  /**
   * Get delivery stats (raw counts)
   * GET /integrations/webhooks/:id/stats
   */
  @Get(':id/stats')
  async getDeliveryStats(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting stats for webhook: ${id}`);

    const stats = await this.webhookService.getDeliveryStats(id, tenantId);

    return {
      success: true,
      stats,
    };
  }

  /**
   * Test webhook
   * POST /integrations/webhooks/:id/test
   */
  @Post(':id/test')
  async testWebhook(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
    @Body() dto: TestWebhookDto,
  ) {
    this.logger.log(`Testing webhook: ${id}`);

    const delivery = await this.webhookService.testWebhook(
      id,
      tenantId,
      dto.event,
    );

    // Process delivery immediately
    await this.deliveryService.deliverWebhook(delivery);

    return {
      success: true,
      message: 'Test webhook sent',
      deliveryId: delivery.id,
    };
  }

  /**
   * Retry failed delivery
   * POST /integrations/webhooks/deliveries/:deliveryId/retry
   */
  @Post('deliveries/:deliveryId/retry')
  async retryDelivery(
    @Param('deliveryId') deliveryId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Retrying delivery: ${deliveryId}`);

    // Verify user has access to this delivery
    await this.webhookService.getDelivery(deliveryId, tenantId);

    const delivery = await this.deliveryService.retryDelivery(deliveryId);

    return {
      success: true,
      message: 'Delivery retry initiated',
      delivery,
    };
  }

  // ============================================================================
  // Secret Management
  // ============================================================================

  /**
   * Regenerate webhook secret
   * POST /integrations/webhooks/:id/regenerate-secret
   */
  @Post(':id/regenerate-secret')
  async regenerateSecret(
    @Param('id') id: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Regenerating secret for webhook: ${id}`);

    const secret = await this.webhookService.regenerateSecret(id, tenantId);

    return {
      success: true,
      secret,
    };
  }

  /**
   * Generate a new secret (for creation form)
   * POST /integrations/webhooks/generate-secret
   */
  @Post('generate-secret')
  async generateSecret() {
    this.logger.log('Generating new secret');

    const secret = this.webhookService.generateSecret();

    return {
      success: true,
      secret,
    };
  }

  // ============================================================================
  // Event Management
  // ============================================================================

  /**
   * Get all event types
   * GET /integrations/webhooks/events/types
   */
  @Get('events/types')
  async getEventTypes() {
    this.logger.log('Getting event types');

    const events = this.eventService.getAllEvents();

    return {
      success: true,
      events,
      total: events.length,
    };
  }

  /**
   * Get event categories
   * GET /integrations/webhooks/events/categories
   */
  @Get('events/categories')
  async getEventCategories() {
    this.logger.log('Getting event categories');

    const categories = this.eventService.getEventCategories();

    return {
      success: true,
      categories,
    };
  }

  /**
   * Trigger webhook event manually (for testing/manual triggers)
   * POST /integrations/webhooks/trigger
   */
  @Post('trigger')
  async triggerEvent(
    @CurrentTenant('id') tenantId: string,
    @Body() dto: TriggerWebhookDto,
  ) {
    this.logger.log(`Manually triggering webhook event: ${dto.event}`);

    await this.webhookService.triggerEvent(
      tenantId,
      dto.event,
      dto.payload,
      dto.projectId,
    );

    return {
      success: true,
      message: 'Webhook event triggered',
    };
  }
}
