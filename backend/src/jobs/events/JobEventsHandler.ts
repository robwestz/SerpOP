import { Job, Queue } from 'bullmq';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName } from '../queue/QueueManager';
import { EventEmitter } from 'events';
import axios from 'axios';

export type JobEventType =
  | 'job.created'
  | 'job.started'
  | 'job.progress'
  | 'job.completed'
  | 'job.failed'
  | 'job.retried'
  | 'job.removed'
  | 'queue.paused'
  | 'queue.resumed'
  | 'queue.drained'
  | 'worker.stalled'
  | 'worker.error';

export interface JobEvent {
  id: string;
  type: JobEventType;
  timestamp: Date;
  queueName: string;
  jobId?: string;
  jobName?: string;
  data?: any;
  metadata?: Record<string, any>;
}

export interface Webhook {
  id: string;
  url: string;
  events: JobEventType[];
  headers?: Record<string, string>;
  isActive: boolean;
  retryAttempts: number;
  timeout: number;
  filters?: {
    queueNames?: string[];
    jobNames?: string[];
  };
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: JobEvent;
  status: 'pending' | 'success' | 'failed';
  attemptsMade: number;
  lastAttempt?: Date;
  responseStatus?: number;
  responseBody?: string;
  error?: string;
}

export class JobEventsHandler extends EventEmitter {
  private static instance: JobEventsHandler;
  private queueManager: QueueManager;
  private logger: Logger;
  private webhooks: Map<string, Webhook> = new Map();
  private eventHistory: JobEvent[] = [];
  private maxHistorySize: number = 1000;
  private deliveryQueue: WebhookDelivery[] = [];

  private constructor(queueManager: QueueManager) {
    super();
    this.queueManager = queueManager;
    this.logger = new Logger('JobEventsHandler');
    this.setupQueueListeners();
  }

  public static getInstance(queueManager?: QueueManager): JobEventsHandler {
    if (!JobEventsHandler.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      JobEventsHandler.instance = new JobEventsHandler(queueManager);
    }
    return JobEventsHandler.instance;
  }

  private setupQueueListeners(): void {
    const queueNames = Object.values(QueueName);

    for (const queueName of queueNames) {
      const queue = this.queueManager.getQueue(queueName);

      // Listen to queue events
      queue.on('waiting', (job: Job) => {
        this.emitJobEvent('job.created', queueName, job);
      });

      queue.on('active', (job: Job) => {
        this.emitJobEvent('job.started', queueName, job);
      });

      queue.on('progress', (job: Job, progress: number | object) => {
        this.emitJobEvent('job.progress', queueName, job, { progress });
      });

      queue.on('completed', (job: Job, result: any) => {
        this.emitJobEvent('job.completed', queueName, job, { result });
      });

      queue.on('failed', (job: Job | undefined, error: Error) => {
        if (job) {
          this.emitJobEvent('job.failed', queueName, job, {
            error: error.message,
            stack: error.stack,
          });
        }
      });

      queue.on('removed', (job: Job) => {
        this.emitJobEvent('job.removed', queueName, job);
      });

      queue.on('paused', () => {
        this.emitQueueEvent('queue.paused', queueName);
      });

      queue.on('resumed', () => {
        this.emitQueueEvent('queue.resumed', queueName);
      });

      queue.on('drained', () => {
        this.emitQueueEvent('queue.drained', queueName);
      });

      queue.on('error', (error: Error) => {
        this.emitWorkerEvent('worker.error', queueName, { error: error.message });
      });
    }

    this.logger.info('Queue event listeners set up');
  }

  private emitJobEvent(
    type: JobEventType,
    queueName: string,
    job: Job,
    metadata?: Record<string, any>
  ): void {
    const event: JobEvent = {
      id: `${type}-${job.id}-${Date.now()}`,
      type,
      timestamp: new Date(),
      queueName,
      jobId: job.id as string,
      jobName: job.name,
      data: job.data,
      metadata,
    };

    this.processEvent(event);
  }

  private emitQueueEvent(
    type: JobEventType,
    queueName: string,
    metadata?: Record<string, any>
  ): void {
    const event: JobEvent = {
      id: `${type}-${queueName}-${Date.now()}`,
      type,
      timestamp: new Date(),
      queueName,
      metadata,
    };

    this.processEvent(event);
  }

  private emitWorkerEvent(
    type: JobEventType,
    queueName: string,
    metadata?: Record<string, any>
  ): void {
    const event: JobEvent = {
      id: `${type}-${queueName}-${Date.now()}`,
      type,
      timestamp: new Date(),
      queueName,
      metadata,
    };

    this.processEvent(event);
  }

  private processEvent(event: JobEvent): void {
    // Add to history
    this.eventHistory.push(event);

    // Trim history if too large
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
    }

    // Emit to internal listeners
    this.emit(event.type, event);
    this.emit('*', event); // Wildcard listener

    // Log event
    this.logger.debug(`Event: ${event.type}`, {
      queueName: event.queueName,
      jobId: event.jobId,
    });

    // Trigger webhooks
    this.triggerWebhooks(event);
  }

  private async triggerWebhooks(event: JobEvent): Promise<void> {
    for (const [webhookId, webhook] of this.webhooks) {
      if (!webhook.isActive) continue;

      // Check if webhook is interested in this event type
      if (!webhook.events.includes(event.type)) continue;

      // Apply filters
      if (webhook.filters) {
        if (webhook.filters.queueNames && !webhook.filters.queueNames.includes(event.queueName)) {
          continue;
        }

        if (webhook.filters.jobNames && event.jobName && !webhook.filters.jobNames.includes(event.jobName)) {
          continue;
        }
      }

      // Create delivery record
      const delivery: WebhookDelivery = {
        id: `delivery-${webhookId}-${event.id}`,
        webhookId,
        event,
        status: 'pending',
        attemptsMade: 0,
      };

      this.deliveryQueue.push(delivery);

      // Attempt delivery (async, don't wait)
      this.deliverWebhook(delivery, webhook).catch(error => {
        this.logger.error('Webhook delivery failed', { webhookId, error });
      });
    }
  }

  private async deliverWebhook(
    delivery: WebhookDelivery,
    webhook: Webhook
  ): Promise<void> {
    for (let attempt = 0; attempt < webhook.retryAttempts; attempt++) {
      try {
        delivery.attemptsMade++;
        delivery.lastAttempt = new Date();

        const response = await axios.post(webhook.url, delivery.event, {
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'SEO-Platform-Webhooks/1.0',
            ...webhook.headers,
          },
          timeout: webhook.timeout,
        });

        delivery.status = 'success';
        delivery.responseStatus = response.status;
        delivery.responseBody = JSON.stringify(response.data);

        this.logger.info('Webhook delivered successfully', {
          webhookId: webhook.id,
          eventType: delivery.event.type,
          attempt: attempt + 1,
        });

        return;
      } catch (error) {
        const isLastAttempt = attempt === webhook.retryAttempts - 1;

        if (axios.isAxiosError(error)) {
          delivery.responseStatus = error.response?.status;
          delivery.error = error.message;
        } else if (error instanceof Error) {
          delivery.error = error.message;
        }

        if (isLastAttempt) {
          delivery.status = 'failed';

          this.logger.error('Webhook delivery failed after all retries', {
            webhookId: webhook.id,
            eventType: delivery.event.type,
            attempts: webhook.retryAttempts,
            error: delivery.error,
          });
        } else {
          // Wait before retry with exponential backoff
          const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
  }

  // ============================================================================
  // Webhook Management
  // ============================================================================

  public registerWebhook(webhook: Omit<Webhook, 'id'>): string {
    const id = `webhook-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const fullWebhook: Webhook = {
      id,
      ...webhook,
    };

    this.webhooks.set(id, fullWebhook);

    this.logger.info('Webhook registered', { id, url: webhook.url, events: webhook.events });

    return id;
  }

  public updateWebhook(id: string, updates: Partial<Omit<Webhook, 'id'>>): boolean {
    const webhook = this.webhooks.get(id);

    if (!webhook) {
      return false;
    }

    Object.assign(webhook, updates);

    this.logger.info('Webhook updated', { id });

    return true;
  }

  public removeWebhook(id: string): boolean {
    const deleted = this.webhooks.delete(id);

    if (deleted) {
      this.logger.info('Webhook removed', { id });
    }

    return deleted;
  }

  public getWebhook(id: string): Webhook | undefined {
    return this.webhooks.get(id);
  }

  public getAllWebhooks(): Webhook[] {
    return Array.from(this.webhooks.values());
  }

  public getActiveWebhooks(): Webhook[] {
    return Array.from(this.webhooks.values()).filter(w => w.isActive);
  }

  // ============================================================================
  // Event History & Streaming
  // ============================================================================

  public getEventHistory(filter?: {
    types?: JobEventType[];
    queueNames?: string[];
    since?: Date;
    limit?: number;
  }): JobEvent[] {
    let events = [...this.eventHistory];

    if (filter) {
      if (filter.types) {
        events = events.filter(e => filter.types!.includes(e.type));
      }

      if (filter.queueNames) {
        events = events.filter(e => filter.queueNames!.includes(e.queueName));
      }

      if (filter.since) {
        events = events.filter(e => e.timestamp >= filter.since!);
      }

      if (filter.limit) {
        events = events.slice(-filter.limit);
      }
    }

    return events;
  }

  public streamEvents(
    callback: (event: JobEvent) => void,
    filter?: {
      types?: JobEventType[];
      queueNames?: string[];
    }
  ): () => void {
    const listener = (event: JobEvent) => {
      if (filter) {
        if (filter.types && !filter.types.includes(event.type)) {
          return;
        }

        if (filter.queueNames && !filter.queueNames.includes(event.queueName)) {
          return;
        }
      }

      callback(event);
    };

    this.on('*', listener);

    // Return unsubscribe function
    return () => {
      this.off('*', listener);
    };
  }

  // ============================================================================
  // Delivery Status
  // ============================================================================

  public getDeliveryHistory(webhookId?: string, limit: number = 100): WebhookDelivery[] {
    let deliveries = [...this.deliveryQueue];

    if (webhookId) {
      deliveries = deliveries.filter(d => d.webhookId === webhookId);
    }

    return deliveries.slice(-limit);
  }

  public getFailedDeliveries(): WebhookDelivery[] {
    return this.deliveryQueue.filter(d => d.status === 'failed');
  }

  public retryFailedDelivery(deliveryId: string): boolean {
    const delivery = this.deliveryQueue.find(d => d.id === deliveryId);

    if (!delivery || delivery.status !== 'failed') {
      return false;
    }

    const webhook = this.webhooks.get(delivery.webhookId);

    if (!webhook) {
      return false;
    }

    // Reset delivery status
    delivery.status = 'pending';
    delivery.attemptsMade = 0;
    delivery.error = undefined;

    // Attempt delivery
    this.deliverWebhook(delivery, webhook).catch(error => {
      this.logger.error('Webhook retry failed', { deliveryId, error });
    });

    return true;
  }

  public clearEventHistory(): void {
    this.eventHistory = [];
    this.logger.info('Event history cleared');
  }

  public clearDeliveryQueue(): void {
    this.deliveryQueue = [];
    this.logger.info('Delivery queue cleared');
  }

  // ============================================================================
  // Statistics
  // ============================================================================

  public getEventStatistics(since?: Date): {
    totalEvents: number;
    eventsByType: Record<JobEventType, number>;
    eventsByQueue: Record<string, number>;
  } {
    let events = [...this.eventHistory];

    if (since) {
      events = events.filter(e => e.timestamp >= since);
    }

    const eventsByType: Record<string, number> = {};
    const eventsByQueue: Record<string, number> = {};

    for (const event of events) {
      eventsByType[event.type] = (eventsByType[event.type] || 0) + 1;
      eventsByQueue[event.queueName] = (eventsByQueue[event.queueName] || 0) + 1;
    }

    return {
      totalEvents: events.length,
      eventsByType: eventsByType as Record<JobEventType, number>,
      eventsByQueue,
    };
  }

  public getWebhookStatistics(): {
    totalWebhooks: number;
    activeWebhooks: number;
    totalDeliveries: number;
    successfulDeliveries: number;
    failedDeliveries: number;
    successRate: number;
  } {
    const totalDeliveries = this.deliveryQueue.length;
    const successfulDeliveries = this.deliveryQueue.filter(d => d.status === 'success').length;
    const failedDeliveries = this.deliveryQueue.filter(d => d.status === 'failed').length;

    return {
      totalWebhooks: this.webhooks.size,
      activeWebhooks: this.getActiveWebhooks().length,
      totalDeliveries,
      successfulDeliveries,
      failedDeliveries,
      successRate: totalDeliveries > 0 ? (successfulDeliveries / totalDeliveries) * 100 : 100,
    };
  }
}

export default JobEventsHandler;
