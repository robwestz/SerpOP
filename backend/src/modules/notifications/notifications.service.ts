import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, LessThan } from 'typeorm';
import { Notification, NotificationType, NotificationPriority } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
  ) {}

  /**
   * Create a new notification
   */
  async create(
    createDto: CreateNotificationDto,
    tenantId: string,
  ): Promise<Notification> {
    const notification = this.notificationRepository.create({
      ...createDto,
      tenantId,
      priority: createDto.priority || NotificationPriority.MEDIUM,
    });

    return await this.notificationRepository.save(notification);
  }

  /**
   * Create multiple notifications (bulk)
   */
  async createBulk(
    notifications: CreateNotificationDto[],
    tenantId: string,
  ): Promise<Notification[]> {
    const entities = notifications.map((dto) =>
      this.notificationRepository.create({
        ...dto,
        tenantId,
        priority: dto.priority || NotificationPriority.MEDIUM,
      }),
    );

    return await this.notificationRepository.save(entities);
  }

  /**
   * Get all notifications for a user
   */
  async findAll(
    userId: string,
    tenantId: string,
    options?: {
      unreadOnly?: boolean;
      limit?: number;
      offset?: number;
      type?: NotificationType;
    },
  ): Promise<{ notifications: Notification[]; total: number; unread: number }> {
    const query = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId })
      .andWhere('notification.tenantId = :tenantId', { tenantId })
      .andWhere('notification.deletedAt IS NULL');

    if (options?.unreadOnly) {
      query.andWhere('notification.read = :read', { read: false });
    }

    if (options?.type) {
      query.andWhere('notification.type = :type', { type: options.type });
    }

    query.orderBy('notification.createdAt', 'DESC');

    if (options?.limit) {
      query.take(options.limit);
    }

    if (options?.offset) {
      query.skip(options.offset);
    }

    const [notifications, total] = await query.getManyAndCount();

    // Get unread count
    const unread = await this.notificationRepository.count({
      where: {
        userId,
        tenantId,
        read: false,
        deletedAt: IsNull(),
      },
    });

    return { notifications, total, unread };
  }

  /**
   * Get a single notification by ID
   */
  async findOne(
    id: string,
    userId: string,
    tenantId: string,
  ): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: {
        id,
        userId,
        tenantId,
        deletedAt: IsNull(),
      },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    return notification;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(
    id: string,
    userId: string,
    tenantId: string,
  ): Promise<Notification> {
    const notification = await this.findOne(id, userId, tenantId);

    notification.read = true;
    notification.readAt = new Date();

    return await this.notificationRepository.save(notification);
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: string, tenantId: string): Promise<void> {
    await this.notificationRepository.update(
      {
        userId,
        tenantId,
        read: false,
        deletedAt: IsNull(),
      },
      {
        read: true,
        readAt: new Date(),
      },
    );
  }

  /**
   * Delete notification (soft delete)
   */
  async remove(
    id: string,
    userId: string,
    tenantId: string,
  ): Promise<void> {
    const notification = await this.findOne(id, userId, tenantId);

    notification.deletedAt = new Date();
    await this.notificationRepository.save(notification);
  }

  /**
   * Delete all notifications for a user (soft delete)
   */
  async removeAll(userId: string, tenantId: string): Promise<void> {
    await this.notificationRepository.update(
      {
        userId,
        tenantId,
        deletedAt: IsNull(),
      },
      {
        deletedAt: new Date(),
      },
    );
  }

  /**
   * Get unread count for a user
   */
  async getUnreadCount(userId: string, tenantId: string): Promise<number> {
    return await this.notificationRepository.count({
      where: {
        userId,
        tenantId,
        read: false,
        deletedAt: IsNull(),
      },
    });
  }

  /**
   * Clean up old read notifications (for maintenance)
   */
  async cleanupOldNotifications(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.notificationRepository.delete({
      read: true,
      createdAt: LessThan(cutoffDate),
    });

    return result.affected || 0;
  }

  /**
   * Create ranking change notification
   */
  async notifyRankingChange(
    userId: string,
    tenantId: string,
    keyword: string,
    oldPosition: number,
    newPosition: number,
    projectName: string,
  ): Promise<Notification> {
    const change = oldPosition - newPosition;
    const direction = change > 0 ? 'improved' : 'declined';
    const emoji = change > 0 ? '📈' : '📉';

    return await this.create(
      {
        userId,
        type: NotificationType.RANKING_CHANGE,
        priority:
          Math.abs(change) >= 5
            ? NotificationPriority.HIGH
            : NotificationPriority.MEDIUM,
        title: `${emoji} Ranking ${direction} for "${keyword}"`,
        message: `Position changed from #${oldPosition} to #${newPosition} (${change > 0 ? '+' : ''}${change}) in project "${projectName}"`,
        metadata: {
          keyword,
          oldPosition,
          newPosition,
          change,
          projectName,
        },
        actionUrl: `/dashboard/rankings?keyword=${encodeURIComponent(keyword)}`,
        actionLabel: 'View Rankings',
      },
      tenantId,
    );
  }

  /**
   * Create integration status notification
   */
  async notifyIntegrationStatus(
    userId: string,
    tenantId: string,
    integration: string,
    status: 'connected' | 'disconnected' | 'error',
    message?: string,
  ): Promise<Notification> {
    const statusEmoji = {
      connected: '✅',
      disconnected: '⚠️',
      error: '❌',
    };

    const priority = {
      connected: NotificationPriority.LOW,
      disconnected: NotificationPriority.MEDIUM,
      error: NotificationPriority.HIGH,
    };

    return await this.create(
      {
        userId,
        type: NotificationType.INTEGRATION_STATUS,
        priority: priority[status],
        title: `${statusEmoji[status]} ${integration} integration ${status}`,
        message: message || `The ${integration} integration status has changed to ${status}.`,
        metadata: {
          integration,
          status,
        },
        actionUrl: '/dashboard/integrations',
        actionLabel: 'Manage Integrations',
      },
      tenantId,
    );
  }

  /**
   * Create export complete notification
   */
  async notifyExportComplete(
    userId: string,
    tenantId: string,
    exportType: string,
    format: string,
    downloadUrl?: string,
  ): Promise<Notification> {
    return await this.create(
      {
        userId,
        type: NotificationType.EXPORT_COMPLETE,
        priority: NotificationPriority.LOW,
        title: '✅ Export complete',
        message: `Your ${exportType} export (${format.toUpperCase()}) is ready for download.`,
        metadata: {
          exportType,
          format,
          downloadUrl,
        },
        actionUrl: downloadUrl,
        actionLabel: 'Download',
      },
      tenantId,
    );
  }

  /**
   * Create system notification
   */
  async notifySystem(
    userId: string,
    tenantId: string,
    title: string,
    message: string,
    priority: NotificationPriority = NotificationPriority.MEDIUM,
    metadata?: Record<string, any>,
  ): Promise<Notification> {
    return await this.create(
      {
        userId,
        type: NotificationType.SYSTEM,
        priority,
        title,
        message,
        metadata,
      },
      tenantId,
    );
  }

  /**
   * Broadcast notification to all users in a tenant
   */
  async broadcastToTenant(
    tenantId: string,
    notification: Omit<CreateNotificationDto, 'userId'>,
  ): Promise<Notification[]> {
    // This would need to fetch all users from the tenant
    // For now, we'll return an empty array as placeholder
    // In production, you'd query the User repository for all users in the tenant
    return [];
  }
}
