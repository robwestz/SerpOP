/**
 * Real-time Module Integration Examples
 *
 * This file shows how to integrate the realtime module
 * into your NestJS application and other modules.
 */

// ============================================
// 1. APP MODULE INTEGRATION
// ============================================

import { Module } from '@nestjs/common';
import { RealtimeModule } from './modules/realtime';

@Module({
  imports: [
    // ... other imports
    RealtimeModule,
  ],
})
export class AppModule {}

// ============================================
// 2. USING EVENT BROADCASTER IN OTHER MODULES
// ============================================

import { Injectable } from '@nestjs/common';
import { EventBroadcasterService } from './modules/realtime';

@Injectable()
export class KeywordService {
  constructor(
    private readonly eventBroadcaster: EventBroadcasterService,
  ) {}

  async updateKeywordRanking(keywordId: string, newPosition: number, oldPosition: number) {
    // Update database...

    // Broadcast ranking change in real-time
    await this.eventBroadcaster.broadcastToTenant(
      this.getTenantId(),
      'ranking:changed',
      {
        keywordId,
        currentPosition: newPosition,
        previousPosition: oldPosition,
        change: oldPosition - newPosition,
        timestamp: new Date(),
      },
    );
  }

  private getTenantId(): string {
    // Get from context or request
    return 'tenant-123';
  }
}

// ============================================
// 3. SENDING NOTIFICATIONS
// ============================================

@Injectable()
export class NotificationService {
  constructor(
    private readonly eventBroadcaster: EventBroadcasterService,
  ) {}

  async sendNotificationToUser(userId: string, title: string, message: string) {
    await this.eventBroadcaster.broadcastToUser(
      userId,
      'notification:created',
      {
        id: `notif_${Date.now()}`,
        title,
        message,
        type: 'info',
        priority: 'medium',
        createdAt: new Date(),
      },
    );
  }

  async sendAlertToTenant(tenantId: string, alertType: string, message: string) {
    await this.eventBroadcaster.broadcastToTenant(
      tenantId,
      'alert:triggered',
      {
        alertType,
        message,
        priority: 'high',
        triggeredAt: new Date(),
      },
    );
  }
}

// ============================================
// 4. TRACKING USER PRESENCE
// ============================================

@Injectable()
export class UserActivityService {
  constructor(
    private readonly presenceService: PresenceService,
  ) {}

  async getOnlineTeamMembers(tenantId: string): Promise<any[]> {
    const onlineUsers = await this.presenceService.getOnlineUsers(tenantId);
    return onlineUsers;
  }

  async checkIfUserOnline(userId: string, tenantId: string): Promise<boolean> {
    const presence = await this.presenceService.getPresence(userId, tenantId);
    return presence?.status === 'online';
  }
}

// ============================================
// 5. REAL-TIME ANALYTICS UPDATES
// ============================================

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly eventBroadcaster: EventBroadcasterService,
  ) {}

  async updateMetricRealtime(metricId: string, value: number, previousValue: number) {
    const change = value - previousValue;
    const changePercentage = previousValue > 0
      ? ((change / previousValue) * 100)
      : 0;

    await this.eventBroadcaster.broadcastToRoom(
      `metric:${metricId}`,
      'metric:updated',
      {
        metricId,
        value,
        previousValue,
        change,
        changePercentage,
        timestamp: new Date(),
      },
    );
  }

  async detectTrafficSpike(sourceId: string, currentTraffic: number, normalTraffic: number) {
    const spikePercentage = ((currentTraffic - normalTraffic) / normalTraffic) * 100;

    if (spikePercentage > 50) { // 50% spike threshold
      await this.eventBroadcaster.broadcastToTenant(
        this.getTenantId(),
        'traffic:spike',
        {
          sourceId,
          currentTraffic,
          normalTraffic,
          spikePercentage,
          detectedAt: new Date(),
        },
      );
    }
  }

  private getTenantId(): string {
    return 'tenant-123';
  }
}

// ============================================
// 6. ROOM-BASED COLLABORATION
// ============================================

@Injectable()
export class ProjectCollaborationService {
  constructor(
    private readonly roomService: RoomService,
    private readonly eventBroadcaster: EventBroadcasterService,
  ) {}

  async createProjectRoom(projectId: string, projectName: string, creatorId: string) {
    // Room would be created through the gateway, but you can also create programmatically
    // This is just an example of how to broadcast to a project room

    const roomId = `project:${projectId}`;

    // Broadcast activity to project room
    await this.eventBroadcaster.broadcastToRoom(
      roomId,
      'activity:created',
      {
        action: 'project_created',
        entityType: 'project',
        entityId: projectId,
        description: `Project "${projectName}" was created`,
        timestamp: new Date(),
      },
    );
  }

  async broadcastCommentToProject(projectId: string, userId: string, comment: string) {
    const roomId = `project:${projectId}`;

    await this.eventBroadcaster.broadcastToRoom(
      roomId,
      'comment:created',
      {
        id: `comment_${Date.now()}`,
        userId,
        content: comment,
        createdAt: new Date(),
      },
    );
  }
}

// ============================================
// 7. FRONTEND INTEGRATION EXAMPLE
// ============================================

/**
 * TypeScript/React Frontend Example
 *
 * import { io, Socket } from 'socket.io-client';
 *
 * class RealtimeService {
 *   private collaborationSocket: Socket;
 *   private notificationsSocket: Socket;
 *   private analyticsSocket: Socket;
 *
 *   connect(token: string) {
 *     const config = {
 *       auth: { token },
 *       transports: ['websocket', 'polling'],
 *     };
 *
 *     // Connect to all gateways
 *     this.collaborationSocket = io('http://localhost:3000/collaboration', config);
 *     this.notificationsSocket = io('http://localhost:3000/notifications', config);
 *     this.analyticsSocket = io('http://localhost:3000/analytics', config);
 *
 *     // Setup listeners
 *     this.setupCollaborationListeners();
 *     this.setupNotificationListeners();
 *     this.setupAnalyticsListeners();
 *   }
 *
 *   private setupCollaborationListeners() {
 *     this.collaborationSocket.on('user:typing', (data) => {
 *       console.log(`${data.email} is typing...`);
 *     });
 *
 *     this.collaborationSocket.on('comment:created', (data) => {
 *       console.log('New comment:', data);
 *     });
 *   }
 *
 *   private setupNotificationListeners() {
 *     this.notificationsSocket.on('notification:created', (data) => {
 *       // Show notification toast
 *       showToast(data.title, data.message, data.type);
 *     });
 *   }
 *
 *   private setupAnalyticsListeners() {
 *     this.analyticsSocket.on('metric:updated', (data) => {
 *       // Update dashboard in real-time
 *       updateMetric(data.metricId, data.value);
 *     });
 *
 *     this.analyticsSocket.on('traffic:spike', (data) => {
 *       // Show alert
 *       showAlert(`Traffic spike detected: ${data.spikePercentage}%`);
 *     });
 *   }
 *
 *   joinRoom(roomId: string) {
 *     this.collaborationSocket.emit('room:join', { roomId });
 *   }
 *
 *   sendTypingIndicator(roomId: string, isTyping: boolean) {
 *     this.collaborationSocket.emit('user:typing', { roomId, isTyping });
 *   }
 *
 *   subscribeToMetrics(metricIds: string[]) {
 *     this.analyticsSocket.emit('metrics:subscribe', { metricIds });
 *   }
 * }
 */

// ============================================
// 8. TESTING EXAMPLE
// ============================================

/**
 * Jest Test Example
 *
 * import { Test } from '@nestjs/testing';
 * import { RealtimeModule } from './modules/realtime';
 * import { EventBroadcasterService } from './modules/realtime';
 *
 * describe('Realtime Integration', () => {
 *   let eventBroadcaster: EventBroadcasterService;
 *
 *   beforeEach(async () => {
 *     const module = await Test.createTestingModule({
 *       imports: [RealtimeModule],
 *     }).compile();
 *
 *     eventBroadcaster = module.get<EventBroadcasterService>(EventBroadcasterService);
 *   });
 *
 *   it('should broadcast event to tenant', async () => {
 *     await eventBroadcaster.broadcastToTenant(
 *       'tenant-123',
 *       'test:event',
 *       { message: 'test' }
 *     );
 *     // Assert event was broadcast
 *   });
 * });
 */

export default {
  message: 'See examples above for integration patterns',
};
