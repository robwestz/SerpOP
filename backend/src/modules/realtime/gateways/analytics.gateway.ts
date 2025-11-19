import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets';
import { Logger, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { Server } from 'socket.io';
import { AuthenticatedSocket, AnalyticsEventType } from '../types/websocket.types';
import { WsJwtAuthGuard } from '../guards/ws-jwt-auth.guard';
import { WsRateLimitMiddleware } from '../middleware/ws-rate-limit.middleware';
import { EventBroadcasterService } from '../services/event-broadcaster.service';
import {
  SubscribeMetricsDto,
  MetricUpdateDto,
  RankingChangeDto,
  TrafficSpikeDto,
  GoalCompletionDto,
  SubscribeDashboardDto,
  UnsubscribeMetricsDto,
  RequestMetricSnapshotDto,
  LiveDashboardDataDto,
} from '../dto/analytics.dto';

/**
 * Analytics WebSocket Gateway
 * Handles real-time analytics features:
 * - Real-time metric updates
 * - Live dashboard data
 * - Ranking position changes
 * - Traffic spike alerts
 * - Goal completion notifications
 */
@WebSocketGateway({
  namespace: '/analytics',
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true }))
export class AnalyticsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AnalyticsGateway.name);
  private readonly userMetricSubscriptions: Map<string, Set<string>>; // userId -> Set of metricIds
  private readonly userDashboardSubscriptions: Map<string, Set<string>>; // userId -> Set of dashboardIds

  constructor(
    private readonly eventBroadcaster: EventBroadcasterService,
    private readonly rateLimitMiddleware: WsRateLimitMiddleware,
  ) {
    this.userMetricSubscriptions = new Map();
    this.userDashboardSubscriptions = new Map();
  }

  /**
   * Gateway initialization
   */
  afterInit(server: Server) {
    this.logger.log('Analytics Gateway initialized');
    this.eventBroadcaster.setServer(server);
  }

  /**
   * Handle new client connections
   */
  async handleConnection(client: AuthenticatedSocket) {
    try {
      this.logger.log(`Client connected to analytics: ${client.id} (User: ${client.userId})`);

      // Join user's personal analytics room
      const userAnalyticsRoom = `analytics:${client.userId}`;
      client.join(userAnalyticsRoom);

      // Join tenant analytics room
      const tenantAnalyticsRoom = `analytics:tenant:${client.tenantId}`;
      client.join(tenantAnalyticsRoom);

      // Initialize subscriptions
      this.userMetricSubscriptions.set(client.userId, new Set());
      this.userDashboardSubscriptions.set(client.userId, new Set());

      // Send connection success
      client.emit('connection:success', {
        userId: client.userId,
        tenantId: client.tenantId,
        rooms: [userAnalyticsRoom, tenantAnalyticsRoom],
      });
    } catch (error) {
      this.logger.error(`Connection error for client ${client.id}: ${error.message}`);
      client.emit('connection:error', { message: error.message });
      client.disconnect(true);
    }
  }

  /**
   * Handle client disconnections
   */
  async handleDisconnect(client: AuthenticatedSocket) {
    try {
      this.logger.log(`Client disconnected from analytics: ${client.id} (User: ${client.userId})`);

      // Clean up subscriptions
      this.userMetricSubscriptions.delete(client.userId);
      this.userDashboardSubscriptions.delete(client.userId);
    } catch (error) {
      this.logger.error(`Disconnect error for client ${client.id}: ${error.message}`);
    }
  }

  /**
   * Subscribe to metric updates
   */
  @SubscribeMessage('metrics:subscribe')
  async handleSubscribeMetrics(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: SubscribeMetricsDto,
  ): Promise<any> {
    try {
      const userMetrics = this.userMetricSubscriptions.get(client.userId) || new Set();

      // Add metrics to user's subscriptions
      payload.metricIds.forEach((metricId) => {
        userMetrics.add(metricId);
        // Join metric-specific room
        client.join(`metric:${metricId}`);
      });

      this.userMetricSubscriptions.set(client.userId, userMetrics);

      this.logger.log(
        `User ${client.userId} subscribed to ${payload.metricIds.length} metrics`,
      );

      return {
        success: true,
        subscribedMetrics: Array.from(userMetrics),
        count: userMetrics.size,
      };
    } catch (error) {
      this.logger.error(`Subscribe metrics error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Unsubscribe from metric updates
   */
  @SubscribeMessage('metrics:unsubscribe')
  async handleUnsubscribeMetrics(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: UnsubscribeMetricsDto,
  ): Promise<any> {
    try {
      const userMetrics = this.userMetricSubscriptions.get(client.userId);

      if (userMetrics) {
        payload.metricIds.forEach((metricId) => {
          userMetrics.delete(metricId);
          // Leave metric-specific room
          client.leave(`metric:${metricId}`);
        });
      }

      this.logger.log(
        `User ${client.userId} unsubscribed from ${payload.metricIds.length} metrics`,
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Unsubscribe metrics error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Publish metric update
   */
  @SubscribeMessage('metric:update')
  async handleMetricUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: MetricUpdateDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'metric:update');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const metricUpdate = {
        ...payload,
        tenantId: client.tenantId,
        timestamp: payload.timestamp || new Date().toISOString(),
      };

      // Broadcast to metric-specific room
      await this.eventBroadcaster.broadcastToRoom(
        `metric:${payload.metricId}`,
        AnalyticsEventType.METRIC_UPDATED,
        metricUpdate,
      );

      // Also broadcast to tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        AnalyticsEventType.METRIC_UPDATED,
        metricUpdate,
      );

      return { success: true, metric: metricUpdate };
    } catch (error) {
      this.logger.error(`Metric update error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Publish ranking change
   */
  @SubscribeMessage('ranking:changed')
  async handleRankingChange(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: RankingChangeDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'ranking:changed');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const rankingChange = {
        ...payload,
        tenantId: client.tenantId,
        timestamp: payload.timestamp || new Date().toISOString(),
      };

      // Broadcast to tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        AnalyticsEventType.RANKING_CHANGED,
        rankingChange,
      );

      return { success: true, ranking: rankingChange };
    } catch (error) {
      this.logger.error(`Ranking change error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Publish traffic spike alert
   */
  @SubscribeMessage('traffic:spike')
  async handleTrafficSpike(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TrafficSpikeDto,
  ): Promise<any> {
    try {
      const trafficSpike = {
        ...payload,
        tenantId: client.tenantId,
        detectedAt: payload.detectedAt || new Date().toISOString(),
      };

      // Broadcast to tenant (high priority alert)
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        AnalyticsEventType.TRAFFIC_SPIKE,
        trafficSpike,
      );

      this.logger.log(
        `Traffic spike detected for ${payload.sourceName}: ${payload.spikePercentage}% increase`,
      );

      return { success: true, spike: trafficSpike };
    } catch (error) {
      this.logger.error(`Traffic spike error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Publish goal completion
   */
  @SubscribeMessage('goal:completed')
  async handleGoalCompletion(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: GoalCompletionDto,
  ): Promise<any> {
    try {
      const goalCompletion = {
        ...payload,
        tenantId: client.tenantId,
        completedAt: payload.completedAt || new Date().toISOString(),
      };

      // Broadcast to tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        AnalyticsEventType.GOAL_COMPLETED,
        goalCompletion,
      );

      this.logger.log(`Goal completed: ${payload.goalName} (${payload.completionPercentage}%)`);

      return { success: true, goal: goalCompletion };
    } catch (error) {
      this.logger.error(`Goal completion error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Subscribe to dashboard
   */
  @SubscribeMessage('dashboard:subscribe')
  async handleSubscribeDashboard(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: SubscribeDashboardDto,
  ): Promise<any> {
    try {
      const userDashboards = this.userDashboardSubscriptions.get(client.userId) || new Set();

      // Add dashboard to user's subscriptions
      userDashboards.add(payload.dashboardId);
      this.userDashboardSubscriptions.set(client.userId, userDashboards);

      // Join dashboard-specific room
      const dashboardRoom = `dashboard:${payload.dashboardId}`;
      client.join(dashboardRoom);

      this.logger.log(
        `User ${client.userId} subscribed to dashboard ${payload.dashboardId}`,
      );

      // Return initial dashboard data (would typically query database)
      const initialData: LiveDashboardDataDto = {
        dashboardId: payload.dashboardId,
        metrics: [],
        rankings: [],
        trafficSpikes: [],
        timestamp: new Date().toISOString(),
      };

      return {
        success: true,
        dashboardId: payload.dashboardId,
        data: initialData,
      };
    } catch (error) {
      this.logger.error(`Subscribe dashboard error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Unsubscribe from dashboard
   */
  @SubscribeMessage('dashboard:unsubscribe')
  async handleUnsubscribeDashboard(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { dashboardId: string },
  ): Promise<any> {
    try {
      const userDashboards = this.userDashboardSubscriptions.get(client.userId);

      if (userDashboards) {
        userDashboards.delete(payload.dashboardId);
      }

      // Leave dashboard-specific room
      const dashboardRoom = `dashboard:${payload.dashboardId}`;
      client.leave(dashboardRoom);

      this.logger.log(
        `User ${client.userId} unsubscribed from dashboard ${payload.dashboardId}`,
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Unsubscribe dashboard error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Request metric snapshot
   */
  @SubscribeMessage('metric:get_snapshot')
  async handleGetMetricSnapshot(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: RequestMetricSnapshotDto,
  ): Promise<any> {
    try {
      // This would typically query a database for historical metric data
      // For now, return a mock snapshot
      const snapshot = {
        metricId: payload.metricId,
        timeRange: payload.timeRange || 'day',
        startDate: payload.startDate,
        endDate: payload.endDate,
        data: [],
        timestamp: new Date().toISOString(),
      };

      return { success: true, snapshot };
    } catch (error) {
      this.logger.error(`Get metric snapshot error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Broadcast live dashboard data
   */
  @SubscribeMessage('dashboard:broadcast_data')
  async handleBroadcastDashboardData(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: LiveDashboardDataDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(
        client,
        'dashboard:broadcast_data',
      );
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const dashboardData = {
        ...payload,
        timestamp: payload.timestamp || new Date().toISOString(),
      };

      // Broadcast to dashboard-specific room
      await this.eventBroadcaster.broadcastToRoom(
        `dashboard:${payload.dashboardId}`,
        'dashboard:data_update',
        dashboardData,
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Broadcast dashboard data error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Get active subscriptions
   */
  @SubscribeMessage('subscriptions:get')
  async handleGetSubscriptions(@ConnectedSocket() client: AuthenticatedSocket): Promise<any> {
    try {
      const metrics = this.userMetricSubscriptions.get(client.userId);
      const dashboards = this.userDashboardSubscriptions.get(client.userId);

      return {
        success: true,
        subscriptions: {
          metrics: metrics ? Array.from(metrics) : [],
          dashboards: dashboards ? Array.from(dashboards) : [],
        },
      };
    } catch (error) {
      this.logger.error(`Get subscriptions error: ${error.message}`);
      throw new WsException(error.message);
    }
  }
}
