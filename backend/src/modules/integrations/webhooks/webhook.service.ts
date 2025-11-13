import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsOrder } from 'typeorm';
import { Webhook, WebhookEvent, WebhookStatistics } from './entities/webhook.entity';
import { WebhookDelivery, DeliveryStatus } from './entities/webhook-delivery.entity';
import { WebhookDeliveryLog } from './entities/webhook-delivery-log.entity';
import { CreateWebhookDto, UpdateWebhookDto } from './dto/webhook.dto';
import { randomBytes } from 'crypto';

/**
 * Webhook Management Service
 * Manages webhook registrations, delivery tracking, and statistics
 * ~600 LOC
 */
@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    @InjectRepository(Webhook)
    private webhookRepository: Repository<Webhook>,
    @InjectRepository(WebhookDelivery)
    private webhookDeliveryRepository: Repository<WebhookDelivery>,
    @InjectRepository(WebhookDeliveryLog)
    private webhookDeliveryLogRepository: Repository<WebhookDeliveryLog>,
  ) {}

  /**
   * Create a new webhook
   */
  async create(tenantId: string, dto: CreateWebhookDto): Promise<Webhook> {
    this.logger.log(`Creating webhook for tenant: ${tenantId}`);

    // Generate secret if not provided
    const secret = dto.secret || this.generateSecret();

    const webhook = this.webhookRepository.create({
      tenantId,
      projectId: dto.projectId,
      name: dto.name,
      url: dto.url,
      description: dto.description,
      events: dto.events,
      secret,
      headers: dto.headers || {},
      maxRetries: dto.maxRetries || 3,
      retryDelayMs: dto.retryDelayMs || 1000,
      timeoutMs: dto.timeoutMs || 10000,
      retryBackoff: dto.retryBackoff || 'exponential',
      retryStatusCodes: (dto.retryStatusCodes || [408, 429, 500, 502, 503, 504]).map(
        code => code.toString(),
      ),
      authMethod: dto.authMethod || 'none',
      authConfig: dto.authConfig || undefined,
      metadata: dto.metadata || undefined,
      isActive: dto.isActive !== false,
      totalDeliveries: 0,
      successfulDeliveries: 0,
      failedDeliveries: 0,
      averageResponseTime: 0,
    });

    return this.webhookRepository.save(webhook);
  }

  /**
   * Get all webhooks for a tenant
   */
  async findAll(
    tenantId: string,
    projectId?: string,
    isActive?: boolean,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ webhooks: Webhook[]; total: number }> {
    const query = this.webhookRepository
      .createQueryBuilder('webhook')
      .where('webhook.tenantId = :tenantId', { tenantId });

    if (projectId) {
      query.andWhere('(webhook.projectId = :projectId OR webhook.projectId IS NULL)', {
        projectId,
      });
    }

    if (isActive !== undefined) {
      query.andWhere('webhook.isActive = :isActive', { isActive });
    }

    const total = await query.getCount();
    const webhooks = await query
      .orderBy('webhook.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    return { webhooks, total };
  }

  /**
   * Get webhook by ID
   */
  async findOne(id: string, tenantId: string): Promise<Webhook> {
    const webhook = await this.webhookRepository.findOne({
      where: { id, tenantId },
      relations: ['deliveries'],
    });

    if (!webhook) {
      throw new NotFoundException('Webhook not found');
    }

    return webhook;
  }

  /**
   * Update webhook
   */
  async update(id: string, tenantId: string, dto: UpdateWebhookDto): Promise<Webhook> {
    this.logger.log(`Updating webhook: ${id}`);

    const webhook = await this.findOne(id, tenantId);

    // Handle updates
    if (dto.name !== undefined) webhook.name = dto.name;
    if (dto.url !== undefined) webhook.url = dto.url;
    if (dto.description !== undefined) webhook.description = dto.description;
    if (dto.events !== undefined) webhook.events = dto.events;
    if (dto.isActive !== undefined) webhook.isActive = dto.isActive;
    if (dto.headers !== undefined) webhook.headers = dto.headers;
    if (dto.maxRetries !== undefined) webhook.maxRetries = dto.maxRetries;
    if (dto.retryDelayMs !== undefined) webhook.retryDelayMs = dto.retryDelayMs;
    if (dto.timeoutMs !== undefined) webhook.timeoutMs = dto.timeoutMs;
    if (dto.retryBackoff !== undefined) webhook.retryBackoff = dto.retryBackoff;
    if (dto.retryStatusCodes !== undefined)
      webhook.retryStatusCodes = dto.retryStatusCodes.map(code => code.toString());
    if (dto.authMethod !== undefined) webhook.authMethod = dto.authMethod;
    if (dto.authConfig !== undefined) webhook.authConfig = dto.authConfig;
    if (dto.metadata !== undefined) webhook.metadata = dto.metadata;

    return this.webhookRepository.save(webhook);
  }

  /**
   * Delete webhook
   */
  async remove(id: string, tenantId: string): Promise<void> {
    this.logger.log(`Deleting webhook: ${id}`);

    const webhook = await this.findOne(id, tenantId);
    await this.webhookRepository.remove(webhook);
  }

  /**
   * Toggle webhook active status
   */
  async toggleActive(id: string, tenantId: string, isActive: boolean): Promise<Webhook> {
    const webhook = await this.findOne(id, tenantId);
    webhook.isActive = isActive;
    return this.webhookRepository.save(webhook);
  }

  /**
   * Trigger webhooks for a specific event
   */
  async triggerEvent(
    tenantId: string,
    event: string,
    payload: Record<string, any>,
    projectId?: string,
  ): Promise<void> {
    this.logger.log(`Triggering webhooks for event: ${event}`);

    // Find all active webhooks for this event
    const query = this.webhookRepository
      .createQueryBuilder('webhook')
      .where('webhook.tenantId = :tenantId', { tenantId })
      .andWhere('webhook.isActive = :isActive', { isActive: true })
      .andWhere(':event = ANY(webhook.events)', { event });

    if (projectId) {
      query.andWhere('(webhook.projectId = :projectId OR webhook.projectId IS NULL)', {
        projectId,
      });
    }

    const webhooks = await query.getMany();

    if (webhooks.length === 0) {
      this.logger.log(`No active webhooks found for event: ${event}`);
      return;
    }

    this.logger.log(`Found ${webhooks.length} webhooks for event: ${event}`);

    // Create delivery records for each webhook
    const deliveries = webhooks.map(webhook =>
      this.webhookDeliveryRepository.create({
        webhookId: webhook.id,
        event,
        payload,
        status: DeliveryStatus.PENDING,
        attemptNumber: 0,
      }),
    );

    await this.webhookDeliveryRepository.save(deliveries);

    this.logger.log(`Created ${deliveries.length} webhook delivery records for event: ${event}`);
  }

  /**
   * Get webhook deliveries
   */
  async getDeliveries(
    webhookId: string,
    tenantId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ deliveries: WebhookDelivery[]; total: number }> {
    await this.findOne(webhookId, tenantId); // Verify webhook exists

    const [deliveries, total] = await Promise.all([
      this.webhookDeliveryRepository.find({
        where: { webhookId },
        order: { createdAt: 'DESC' as const },
        skip: offset,
        take: limit,
        relations: ['webhook'],
      }),
      this.webhookDeliveryRepository.count({ where: { webhookId } }),
    ]);

    return { deliveries, total };
  }

  /**
   * Get delivery logs
   */
  async getDeliveryLogs(
    webhookId: string,
    tenantId: string,
    limit: number = 100,
  ): Promise<WebhookDeliveryLog[]> {
    await this.findOne(webhookId, tenantId); // Verify webhook exists

    return this.webhookDeliveryLogRepository.find({
      where: { webhookId },
      order: { timestamp: 'DESC' as const },
      take: limit,
    });
  }

  /**
   * Clear delivery logs
   */
  async clearDeliveryLogs(webhookId: string, tenantId: string): Promise<void> {
    await this.findOne(webhookId, tenantId); // Verify webhook exists

    await this.webhookDeliveryLogRepository.delete({ webhookId });
    this.logger.log(`Cleared delivery logs for webhook: ${webhookId}`);
  }

  /**
   * Get webhook statistics
   */
  async getStatistics(webhookId: string, tenantId: string): Promise<WebhookStatistics> {
    const webhook = await this.findOne(webhookId, tenantId);
    return webhook.getStatistics();
  }

  /**
   * Get delivery statistics
   */
  async getDeliveryStats(webhookId: string, tenantId: string) {
    const webhook = await this.findOne(webhookId, tenantId);

    const [total, pending, success, failed, retrying] = await Promise.all([
      this.webhookDeliveryRepository.count({ where: { webhookId } }),
      this.webhookDeliveryRepository.count({
        where: { webhookId, status: DeliveryStatus.PENDING },
      }),
      this.webhookDeliveryRepository.count({
        where: { webhookId, status: DeliveryStatus.SUCCESS },
      }),
      this.webhookDeliveryRepository.count({
        where: { webhookId, status: DeliveryStatus.FAILED },
      }),
      this.webhookDeliveryRepository.count({
        where: { webhookId, status: DeliveryStatus.RETRYING },
      }),
    ]);

    return {
      total,
      pending,
      success,
      failed,
      retrying,
      successRate: total > 0 ? ((success / total) * 100).toFixed(2) : 0,
      averageResponseTime: webhook.averageResponseTime,
      lastSuccessAt: webhook.lastSuccessAt,
      lastFailureAt: webhook.lastFailureAt,
    };
  }

  /**
   * Test webhook by sending a test event
   */
  async testWebhook(id: string, tenantId: string, eventType?: string): Promise<WebhookDelivery> {
    this.logger.log(`Testing webhook: ${id}`);

    const webhook = await this.findOne(id, tenantId);

    const event = eventType || 'webhook.test';
    const testPayload = {
      id: `test-${Date.now()}`,
      event,
      timestamp: new Date().toISOString(),
      data: {
        webhookId: webhook.id,
        webhookName: webhook.name,
        message: 'This is a test webhook delivery',
        testMode: true,
      },
    };

    const delivery = this.webhookDeliveryRepository.create({
      webhookId: webhook.id,
      event,
      payload: testPayload,
      status: DeliveryStatus.PENDING,
      attemptNumber: 0,
    });

    return this.webhookDeliveryRepository.save(delivery);
  }

  /**
   * Get a specific delivery
   */
  async getDelivery(deliveryId: string, tenantId: string): Promise<WebhookDelivery> {
    const delivery = await this.webhookDeliveryRepository.findOne({
      where: { id: deliveryId },
      relations: ['webhook'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    // Verify the webhook belongs to the tenant
    if (delivery.webhook.tenantId !== tenantId) {
      throw new BadRequestException('Unauthorized');
    }

    return delivery;
  }

  /**
   * Generate webhook secret
   */
  generateSecret(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Regenerate webhook secret
   */
  async regenerateSecret(id: string, tenantId: string): Promise<string> {
    this.logger.log(`Regenerating secret for webhook: ${id}`);

    const webhook = await this.findOne(id, tenantId);
    webhook.secret = this.generateSecret();

    await this.webhookRepository.save(webhook);
    return webhook.secret;
  }

  /**
   * Update webhook statistics
   */
  async updateStatistics(
    webhookId: string,
    responseTime: number,
    success: boolean,
  ): Promise<void> {
    const webhook = await this.webhookRepository.findOne({ where: { id: webhookId } });

    if (!webhook) {
      return;
    }

    webhook.totalDeliveries += 1;

    if (success) {
      webhook.successfulDeliveries += 1;
      webhook.lastSuccessAt = new Date();
    } else {
      webhook.failedDeliveries += 1;
      webhook.lastFailureAt = new Date();
    }

    // Calculate average response time
    const totalResponseTime =
      webhook.averageResponseTime * (webhook.totalDeliveries - 1) + responseTime;
    webhook.averageResponseTime = totalResponseTime / webhook.totalDeliveries;

    webhook.lastTriggeredAt = new Date();

    await this.webhookRepository.save(webhook);
  }

  /**
   * Get all event types
   */
  getAllEventTypes(): string[] {
    return Object.values(WebhookEvent).filter(v => typeof v === 'string') as string[];
  }
}
