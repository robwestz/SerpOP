import { Injectable, Logger } from '@nestjs/common';
import { WebhookEvent } from '../entities/webhook.entity';

/**
 * Webhook Event Service
 * Manages event types, filtering, and payload transformation
 * ~300 LOC
 */
@Injectable()
export class WebhookEventService {
  private readonly logger = new Logger(WebhookEventService.name);

  // Event type registry
  private readonly eventRegistry = new Map<string, EventMetadata>();

  // Event categories
  private readonly eventCategories = {
    projects: [
      'project.created',
      'project.updated',
      'project.deleted',
      'project.archived',
    ],
    keywords: [
      'keyword.created',
      'keyword.updated',
      'keyword.deleted',
      'keyword.rank_changed',
      'keyword.rank_improved',
      'keyword.rank_dropped',
    ],
    rankings: [
      'ranking.updated',
      'ranking.volatility_detected',
      'ranking.serp_feature_gained',
      'ranking.serp_feature_lost',
    ],
    audits: [
      'audit.started',
      'audit.completed',
      'audit.failed',
      'audit.critical_issue_found',
      'audit.issue_resolved',
    ],
    backlinks: [
      'backlink.gained',
      'backlink.lost',
      'backlink.toxic_detected',
      'backlink.quality_changed',
    ],
    competitors: [
      'competitor.added',
      'competitor.removed',
      'competitor.ranking_change',
      'competitor.backlink_gap_detected',
    ],
    content: [
      'content.published',
      'content.updated',
      'content.deleted',
      'content.score_changed',
    ],
    integrations: [
      'integration.connected',
      'integration.disconnected',
      'integration.sync_completed',
      'integration.sync_failed',
      'integration.quota_exceeded',
    ],
    reports: [
      'report.generated',
      'report.scheduled',
      'report.failed',
    ],
    alerts: [
      'alert.triggered',
      'alert.resolved',
      'alert.acknowledged',
    ],
    users: [
      'user.created',
      'user.updated',
      'user.deleted',
      'user.invited',
      'user.role_changed',
    ],
    billing: [
      'subscription.created',
      'subscription.updated',
      'subscription.cancelled',
      'invoice.generated',
      'payment.succeeded',
      'payment.failed',
    ],
  };

  constructor() {
    this.initializeEventRegistry();
  }

  /**
   * Initialize the event registry with metadata
   */
  private initializeEventRegistry() {
    const allEvents = this.getAllEvents();
    allEvents.forEach(event => {
      this.eventRegistry.set(event, {
        name: event,
        category: this.getCategoryForEvent(event),
        description: this.getDescriptionForEvent(event),
      });
    });

    this.logger.log(`Initialized event registry with ${this.eventRegistry.size} events`);
  }

  /**
   * Get all registered webhook events
   */
  getAllEvents(): string[] {
    return Object.values(WebhookEvent).filter(
      value => typeof value === 'string',
    ) as string[];
  }

  /**
   * Get all event categories
   */
  getEventCategories() {
    return Object.entries(this.eventCategories).map(([key, events]) => ({
      name: this.getCategoryName(key),
      category: key,
      events,
      description: this.getCategoryDescription(key),
      icon: this.getCategoryIcon(key),
    }));
  }

  /**
   * Get events by category
   */
  getEventsByCategory(category: string): string[] {
    return this.eventCategories[category] || [];
  }

  /**
   * Check if event type is registered
   */
  isEventRegistered(event: string): boolean {
    return this.eventRegistry.has(event);
  }

  /**
   * Register a custom event type
   */
  registerEvent(event: string, metadata: Partial<EventMetadata> = {}) {
    const fullMetadata: EventMetadata = {
      name: event,
      category: metadata.category || 'custom',
      description: metadata.description || `Custom event: ${event}`,
    };

    this.eventRegistry.set(event, fullMetadata);
    this.logger.log(`Registered custom event: ${event}`);
  }

  /**
   * Get event metadata
   */
  getEventMetadata(event: string): EventMetadata | null {
    return this.eventRegistry.get(event) || null;
  }

  /**
   * Filter events based on webhook configuration
   */
  filterEventsByWebhookConfig(
    events: string[],
    webhookEvents: string[],
  ): string[] {
    if (!webhookEvents || webhookEvents.length === 0) {
      return [];
    }

    return events.filter(event => webhookEvents.includes(event));
  }

  /**
   * Transform payload based on event type
   */
  transformPayload(event: string, rawPayload: any): any {
    const timestamp = new Date().toISOString();

    return {
      id: this.generateDeliveryId(),
      event,
      timestamp,
      data: rawPayload,
    };
  }

  /**
   * Validate payload matches event schema
   */
  validatePayload(event: string, payload: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!payload) {
      errors.push('Payload cannot be empty');
    }

    if (!payload.id) {
      errors.push('Payload must have an id field');
    }

    if (!payload.timestamp) {
      errors.push('Payload must have a timestamp field');
    }

    // Event-specific validation
    switch (event) {
      case 'keyword.rank_changed':
      case 'keyword.rank_improved':
      case 'keyword.rank_dropped':
        if (!payload.data?.keyword || !payload.data?.oldRank || !payload.data?.newRank) {
          errors.push(
            'Ranking event must have keyword, oldRank, and newRank in data',
          );
        }
        break;

      case 'project.created':
      case 'project.updated':
      case 'project.deleted':
        if (!payload.data?.projectId) {
          errors.push('Project event must have projectId in data');
        }
        break;

      case 'backlink.gained':
      case 'backlink.lost':
        if (!payload.data?.url || !payload.data?.backlink) {
          errors.push('Backlink event must have url and backlink in data');
        }
        break;

      case 'audit.started':
      case 'audit.completed':
      case 'audit.failed':
        if (!payload.data?.auditId) {
          errors.push('Audit event must have auditId in data');
        }
        break;

      case 'alert.triggered':
        if (!payload.data?.alertId || !payload.data?.severity) {
          errors.push('Alert event must have alertId and severity in data');
        }
        break;

      case 'payment.succeeded':
      case 'payment.failed':
        if (!payload.data?.paymentId || !payload.data?.amount) {
          errors.push('Payment event must have paymentId and amount in data');
        }
        break;
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get category for event
   */
  private getCategoryForEvent(event: string): string {
    for (const [category, events] of Object.entries(this.eventCategories)) {
      if (events.includes(event)) {
        return category;
      }
    }
    return 'other';
  }

  /**
   * Get description for event
   */
  private getDescriptionForEvent(event: string): string {
    const descriptions: Record<string, string> = {
      'project.created': 'Triggered when a new project is created',
      'project.updated': 'Triggered when a project is updated',
      'project.deleted': 'Triggered when a project is deleted',
      'project.archived': 'Triggered when a project is archived',
      'keyword.created': 'Triggered when a keyword is added to project',
      'keyword.updated': 'Triggered when keyword properties are updated',
      'keyword.deleted': 'Triggered when a keyword is removed',
      'keyword.rank_changed': 'Triggered when keyword ranking changes',
      'keyword.rank_improved': 'Triggered when keyword ranking improves',
      'keyword.rank_dropped': 'Triggered when keyword ranking drops',
      'ranking.updated': 'Triggered when SERP ranking data is updated',
      'ranking.volatility_detected': 'Triggered when significant ranking volatility is detected',
      'ranking.serp_feature_gained': 'Triggered when a new SERP feature is gained',
      'ranking.serp_feature_lost': 'Triggered when a SERP feature is lost',
      'audit.started': 'Triggered when a site audit starts',
      'audit.completed': 'Triggered when a site audit completes',
      'audit.failed': 'Triggered when a site audit fails',
      'audit.critical_issue_found': 'Triggered when critical SEO issues are found',
      'audit.issue_resolved': 'Triggered when an issue is resolved',
      'backlink.gained': 'Triggered when a new backlink is detected',
      'backlink.lost': 'Triggered when a backlink is lost',
      'backlink.toxic_detected': 'Triggered when toxic backlinks are detected',
      'backlink.quality_changed': 'Triggered when backlink quality rating changes',
      'competitor.added': 'Triggered when a competitor is added',
      'competitor.removed': 'Triggered when a competitor is removed',
      'competitor.ranking_change': 'Triggered when competitor ranking changes',
      'competitor.backlink_gap_detected': 'Triggered when backlink gap changes',
      'content.published': 'Triggered when content is published',
      'content.updated': 'Triggered when content is updated',
      'content.deleted': 'Triggered when content is deleted',
      'content.score_changed': 'Triggered when content score changes',
      'integration.connected': 'Triggered when external integration connects',
      'integration.disconnected': 'Triggered when integration disconnects',
      'integration.sync_completed': 'Triggered when integration data sync completes',
      'integration.sync_failed': 'Triggered when integration sync fails',
      'integration.quota_exceeded': 'Triggered when integration quota is exceeded',
      'report.generated': 'Triggered when a report is generated',
      'report.scheduled': 'Triggered when a report is scheduled',
      'report.failed': 'Triggered when report generation fails',
      'alert.triggered': 'Triggered when an alert is activated',
      'alert.resolved': 'Triggered when an alert is resolved',
      'alert.acknowledged': 'Triggered when an alert is acknowledged',
      'user.created': 'Triggered when a new user is created',
      'user.updated': 'Triggered when user profile is updated',
      'user.deleted': 'Triggered when a user is deleted',
      'user.invited': 'Triggered when a user is invited',
      'user.role_changed': 'Triggered when user role is changed',
      'subscription.created': 'Triggered when subscription is created',
      'subscription.updated': 'Triggered when subscription is updated',
      'subscription.cancelled': 'Triggered when subscription is cancelled',
      'invoice.generated': 'Triggered when an invoice is generated',
      'payment.succeeded': 'Triggered when payment is successful',
      'payment.failed': 'Triggered when payment fails',
    };

    return descriptions[event] || `Event: ${event}`;
  }

  /**
   * Get category display name
   */
  private getCategoryName(category: string): string {
    const names: Record<string, string> = {
      projects: 'Projects',
      keywords: 'Keywords',
      rankings: 'Rankings',
      audits: 'Audits',
      backlinks: 'Backlinks',
      competitors: 'Competitors',
      content: 'Content',
      integrations: 'Integrations',
      reports: 'Reports',
      alerts: 'Alerts',
      users: 'Users',
      billing: 'Billing',
    };
    return names[category] || category;
  }

  /**
   * Get category description
   */
  private getCategoryDescription(category: string): string {
    const descriptions: Record<string, string> = {
      projects: 'Project lifecycle events',
      keywords: 'Keyword tracking and ranking events',
      rankings: 'SERP ranking and volatility events',
      audits: 'Site audit and technical SEO events',
      backlinks: 'Backlink profile changes',
      competitors: 'Competitor analysis events',
      content: 'Content management events',
      integrations: 'Third-party integration events',
      reports: 'Report generation events',
      alerts: 'Alert and notification events',
      users: 'User management events',
      billing: 'Subscription and billing events',
    };
    return descriptions[category] || `${category} events`;
  }

  /**
   * Get category icon
   */
  private getCategoryIcon(category: string): string {
    const icons: Record<string, string> = {
      projects: 'folder',
      keywords: 'hash',
      rankings: 'trending-up',
      audits: 'shield-check',
      backlinks: 'link',
      competitors: 'users',
      content: 'file-text',
      integrations: 'plug',
      reports: 'bar-chart',
      alerts: 'bell',
      users: 'user',
      billing: 'credit-card',
    };
    return icons[category] || 'circle';
  }

  /**
   * Generate unique delivery ID
   */
  private generateDeliveryId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

interface EventMetadata {
  name: string;
  category: string;
  description: string;
}
