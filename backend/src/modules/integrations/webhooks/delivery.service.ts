import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Webhook, WebhookAuthMethod } from './entities/webhook.entity';
import { WebhookDelivery, DeliveryStatus } from './entities/webhook-delivery.entity';
import { WebhookDeliveryLog } from './entities/webhook-delivery-log.entity';
import { WebhookService } from './webhook.service';
import axios, { AxiosInstance } from 'axios';
import * as crypto from 'crypto';

/**
 * Webhook Delivery Service
 * Handles webhook delivery with advanced retry logic, HMAC signing, and authentication
 * ~500 LOC
 */
@Injectable()
export class WebhookDeliveryService {
  private readonly logger = new Logger(WebhookDeliveryService.name);
  private axiosInstance: AxiosInstance;

  constructor(
    @InjectRepository(Webhook)
    private webhookRepository: Repository<Webhook>,
    @InjectRepository(WebhookDelivery)
    private webhookDeliveryRepository: Repository<WebhookDelivery>,
    @InjectRepository(WebhookDeliveryLog)
    private webhookDeliveryLogRepository: Repository<WebhookDeliveryLog>,
    private webhookService: WebhookService,
  ) {
    this.axiosInstance = axios.create();
  }

  /**
   * Process pending webhook deliveries
   * Runs every minute
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async processPendingDeliveries() {
    this.logger.log('Processing pending webhook deliveries...');

    try {
      // Get pending and retry deliveries
      const deliveries = await this.webhookDeliveryRepository.find({
        where: [
          { status: DeliveryStatus.PENDING },
          {
            status: DeliveryStatus.RETRYING,
            nextRetryAt: LessThan(new Date()),
          },
        ],
        relations: ['webhook'],
        take: 100,
      });

      if (deliveries.length === 0) {
        return;
      }

      this.logger.log(`Found ${deliveries.length} deliveries to process`);

      // Process deliveries in parallel (with concurrency limit)
      const batchSize = 10;
      for (let i = 0; i < deliveries.length; i += batchSize) {
        const batch = deliveries.slice(i, i + batchSize);
        await Promise.all(batch.map(delivery => this.deliverWebhook(delivery)));
      }
    } catch (error) {
      this.logger.error('Error processing pending deliveries:', error);
    }
  }

  /**
   * Deliver a single webhook
   */
  async deliverWebhook(delivery: WebhookDelivery): Promise<void> {
    this.logger.log(`Delivering webhook: ${delivery.id}`);

    // Reload webhook to ensure we have the latest
    const webhook = await this.webhookRepository.findOne({
      where: { id: delivery.webhookId },
    });

    if (!webhook) {
      this.logger.warn(`Webhook ${delivery.webhookId} not found`);
      delivery.status = DeliveryStatus.FAILED;
      delivery.error = 'Webhook not found';
      await this.webhookDeliveryRepository.save(delivery);
      return;
    }

    if (!webhook.isActive) {
      this.logger.warn(`Webhook ${delivery.webhookId} is inactive, skipping delivery`);
      delivery.status = DeliveryStatus.FAILED;
      delivery.error = 'Webhook is inactive';
      await this.webhookDeliveryRepository.save(delivery);
      return;
    }

    // Update delivery status to sent
    delivery.status = DeliveryStatus.SENT;
    delivery.attemptNumber += 1;
    delivery.sentAt = new Date();
    await this.webhookDeliveryRepository.save(delivery);

    const startTime = Date.now();

    try {
      // Prepare request
      const { headers, body } = await this.prepareRequest(webhook, delivery);

      // Send webhook
      const response = await this.axiosInstance.post(webhook.url, body, {
        headers,
        timeout: webhook.timeoutMs || 10000,
        validateStatus: () => true, // Don't throw on any status
      });

      const duration = Date.now() - startTime;

      // Update delivery with response
      delivery.statusCode = response.status;
      delivery.responseHeaders = response.headers as Record<string, string>;
      delivery.responseBody = JSON.stringify(response.data).substring(0, 2000);
      delivery.responseTime = duration;

      // Log the delivery attempt
      await this.logDelivery(webhook.id, delivery.id, 'sent', {
        method: 'POST',
        url: webhook.url,
        headers,
        body: JSON.stringify(delivery.payload),
        timestamp: new Date().toISOString(),
      }, response.status >= 200 && response.status < 300 ? {
        statusCode: response.status,
        headers: response.headers as Record<string, string>,
        body: JSON.stringify(response.data).substring(0, 500),
        timestamp: new Date().toISOString(),
        duration,
      } : undefined);

      // Check if delivery was successful (2xx status codes)
      if (response.status >= 200 && response.status < 300) {
        delivery.status = DeliveryStatus.SUCCESS;
        delivery.deliveredAt = new Date();

        this.logger.log(
          `Webhook delivered successfully: ${delivery.id} (${duration}ms, status ${response.status})`,
        );

        // Update webhook statistics
        await this.webhookService.updateStatistics(webhook.id, duration, true);
      } else {
        // Check if status code should be retried
        const shouldRetry = this.shouldRetry(response.status, webhook);

        if (shouldRetry && delivery.attemptNumber < (webhook.maxRetries + 1)) {
          delivery.status = DeliveryStatus.RETRYING;
          delivery.nextRetryAt = this.calculateNextRetry(
            delivery.attemptNumber,
            webhook.retryDelayMs,
            webhook.retryBackoff,
          );

          this.logger.warn(
            `Webhook delivery failed with status ${response.status}, will retry: ${delivery.id} (attempt ${delivery.attemptNumber}/${webhook.maxRetries + 1})`,
          );
        } else {
          delivery.status = DeliveryStatus.FAILED;
          delivery.error = `HTTP ${response.status}: ${response.statusText}`;

          this.logger.error(
            `Webhook delivery failed permanently: ${delivery.id} (${response.status})`,
          );

          // Update webhook statistics
          await this.webhookService.updateStatistics(webhook.id, duration, false);
        }
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      delivery.responseTime = duration;
      delivery.error = error.message || 'Unknown error';

      // Determine if we should retry
      if (delivery.attemptNumber < (webhook.maxRetries + 1)) {
        delivery.status = DeliveryStatus.RETRYING;
        delivery.nextRetryAt = this.calculateNextRetry(
          delivery.attemptNumber,
          webhook.retryDelayMs,
          webhook.retryBackoff,
        );

        this.logger.warn(
          `Webhook delivery error, will retry: ${delivery.id} (attempt ${delivery.attemptNumber}/${webhook.maxRetries + 1})`,
          error,
        );
      } else {
        delivery.status = DeliveryStatus.FAILED;

        this.logger.error(`Webhook delivery failed permanently: ${delivery.id}`, error);

        // Update webhook statistics
        await this.webhookService.updateStatistics(webhook.id, duration, false);
      }

      // Log the failed attempt
      await this.logDelivery(webhook.id, delivery.id, 'failed', {
        method: 'POST',
        url: webhook.url,
        headers: {},
        body: JSON.stringify(delivery.payload),
        timestamp: new Date().toISOString(),
      }, undefined, error.message);
    }

    // Save delivery
    await this.webhookDeliveryRepository.save(delivery);
  }

  /**
   * Prepare request with authentication and signing
   */
  private async prepareRequest(
    webhook: Webhook,
    delivery: WebhookDelivery,
  ): Promise<{ headers: Record<string, string>; body: string }> {
    const payloadString = JSON.stringify(delivery.payload);

    // Generate signature
    const signature = this.generateSignature(payloadString, webhook.secret);

    // Prepare base headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Event': delivery.event,
      'X-Webhook-Delivery-Id': delivery.id,
      'X-Webhook-Timestamp': new Date().toISOString(),
      ...webhook.headers,
    };

    // Add authentication headers
    await this.addAuthHeaders(headers, webhook);

    return {
      headers,
      body: payloadString,
    };
  }

  /**
   * Add authentication headers based on auth method
   */
  private async addAuthHeaders(
    headers: Record<string, string>,
    webhook: Webhook,
  ): Promise<void> {
    if (!webhook.authConfig) {
      return;
    }

    switch (webhook.authMethod) {
      case 'basic':
        if (webhook.authConfig.username && webhook.authConfig.password) {
          const credentials = Buffer.from(
            `${webhook.authConfig.username}:${webhook.authConfig.password}`,
          ).toString('base64');
          headers['Authorization'] = `Basic ${credentials}`;
        }
        break;

      case 'bearer':
        if (webhook.authConfig.token) {
          headers['Authorization'] = `Bearer ${webhook.authConfig.token}`;
        }
        break;

      case 'api_key':
        if (webhook.authConfig.apiKey && webhook.authConfig.apiKeyHeader) {
          headers[webhook.authConfig.apiKeyHeader] = webhook.authConfig.apiKey;
        }
        break;

      case 'oauth2':
        // OAuth2 token refresh would be handled separately
        if (webhook.authConfig.token) {
          headers['Authorization'] = `Bearer ${webhook.authConfig.token}`;
        }
        break;
    }
  }

  /**
   * Generate HMAC SHA-256 signature for webhook payload
   */
  generateSignature(payload: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
  }

  /**
   * Verify webhook signature (for incoming webhooks)
   */
  verifySignature(payload: string, signature: string, secret: string): boolean {
    try {
      const expectedSignature = this.generateSignature(payload, secret);
      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature),
      );
    } catch {
      return false;
    }
  }

  /**
   * Check if status code should trigger a retry
   */
  private shouldRetry(statusCode: number, webhook: Webhook): boolean {
    const retryStatusCodes = (webhook.retryStatusCodes || [])
      .map(code => parseInt(code, 10));

    // Default retry codes if not specified
    const defaultRetryStatusCodes = [408, 429, 500, 502, 503, 504];
    const codesToCheck =
      retryStatusCodes.length > 0 ? retryStatusCodes : defaultRetryStatusCodes;

    return codesToCheck.includes(statusCode);
  }

  /**
   * Calculate next retry time with exponential or linear backoff
   */
  private calculateNextRetry(
    attempts: number,
    baseDelayMs: number = 1000,
    backoffType: 'linear' | 'exponential' = 'exponential',
  ): Date {
    let delayMs: number;

    if (backoffType === 'exponential') {
      // Exponential backoff: delay * (2^(attempt-1))
      delayMs = baseDelayMs * Math.pow(2, attempts - 1);
    } else {
      // Linear backoff: delay * attempt
      delayMs = baseDelayMs * attempts;
    }

    // Cap at 24 hours
    delayMs = Math.min(delayMs, 24 * 60 * 60 * 1000);

    const nextRetry = new Date(Date.now() + delayMs);
    return nextRetry;
  }

  /**
   * Log webhook delivery attempt
   */
  private async logDelivery(
    webhookId: string,
    deliveryId: string,
    status: string,
    request: any,
    response?: any,
    error?: string,
  ): Promise<void> {
    try {
      const log = this.webhookDeliveryLogRepository.create({
        webhookId,
        deliveryId,
        status,
        request,
        response,
        error,
      });

      await this.webhookDeliveryLogRepository.save(log);
    } catch (err) {
      this.logger.error('Failed to log delivery:', err);
    }
  }

  /**
   * Clean up old deliveries (older than 30 days)
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupOldDeliveries() {
    this.logger.log('Cleaning up old webhook deliveries...');

    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await this.webhookDeliveryRepository
        .createQueryBuilder()
        .delete()
        .where('createdAt < :date', { date: thirtyDaysAgo })
        .andWhere('status IN (:...statuses)', {
          statuses: [DeliveryStatus.SUCCESS, DeliveryStatus.FAILED],
        })
        .execute();

      this.logger.log(`Deleted ${result.affected || 0} old webhook deliveries`);

      // Also clean up old logs
      const logsResult = await this.webhookDeliveryLogRepository
        .createQueryBuilder()
        .delete()
        .where('timestamp < :date', { date: thirtyDaysAgo })
        .execute();

      this.logger.log(`Deleted ${logsResult.affected || 0} old webhook delivery logs`);
    } catch (error) {
      this.logger.error('Error during cleanup:', error);
    }
  }

  /**
   * Retry failed delivery manually
   */
  async retryDelivery(deliveryId: string): Promise<WebhookDelivery> {
    const delivery = await this.webhookDeliveryRepository.findOne({
      where: { id: deliveryId },
      relations: ['webhook'],
    });

    if (!delivery) {
      throw new Error('Delivery not found');
    }

    if (delivery.status === DeliveryStatus.SUCCESS) {
      throw new Error('Cannot retry successful delivery');
    }

    // Reset delivery for retry
    delivery.status = DeliveryStatus.PENDING;
    delivery.attemptNumber = 0;
    delivery.nextRetryAt = null;
    delivery.sentAt = null;
    delivery.deliveredAt = null;

    const updated = await this.webhookDeliveryRepository.save(delivery);

    // Deliver immediately
    await this.deliverWebhook(updated);

    return updated;
  }
}
