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
import { AuthenticatedSocket, CollaborationEventType, PresenceStatus } from '../types/websocket.types';
import { WsJwtAuthGuard } from '../guards/ws-jwt-auth.guard';
import { WsRateLimitMiddleware } from '../middleware/ws-rate-limit.middleware';
import { PresenceService } from '../services/presence.service';
import { RoomService } from '../services/room.service';
import { EventBroadcasterService } from '../services/event-broadcaster.service';
import {
  JoinRoomDto,
  LeaveRoomDto,
  TypingIndicatorDto,
  CursorPositionDto,
  CommentDto,
  UpdateCommentDto,
  DeleteCommentDto,
  ActivityDto,
  UpdatePresenceDto,
  BroadcastMessageDto,
} from '../dto/collaboration.dto';

/**
 * Collaboration WebSocket Gateway
 * Handles real-time collaboration features:
 * - Team presence tracking
 * - Real-time activity broadcasting
 * - Comment notifications
 * - Typing indicators
 * - Cursor position sharing
 * - Room management
 */
@WebSocketGateway({
  namespace: '/collaboration',
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true }))
export class CollaborationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(CollaborationGateway.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly roomService: RoomService,
    private readonly eventBroadcaster: EventBroadcasterService,
    private readonly rateLimitMiddleware: WsRateLimitMiddleware,
  ) {}

  /**
   * Gateway initialization
   */
  afterInit(server: Server) {
    this.logger.log('Collaboration Gateway initialized');
    this.eventBroadcaster.setServer(server);
  }

  /**
   * Handle new client connections
   */
  async handleConnection(client: AuthenticatedSocket) {
    try {
      this.logger.log(`Client connected: ${client.id} (User: ${client.userId})`);

      // Register user presence
      await this.presenceService.registerConnection(client);

      // Get user's rooms and join them
      const userRooms = await this.roomService.getUserRooms(client.userId, client.tenantId);
      for (const room of userRooms) {
        client.join(room.id);
        this.logger.log(`User ${client.userId} auto-joined room ${room.id}`);
      }

      // Broadcast user joined event to tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        CollaborationEventType.USER_JOINED,
        {
          userId: client.userId,
          email: client.email,
          timestamp: new Date(),
        },
        { excludeUserId: client.userId },
      );

      // Send connection success
      client.emit('connection:success', {
        userId: client.userId,
        tenantId: client.tenantId,
        sessionId: client.sessionId,
        rooms: userRooms.map((r) => r.id),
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
      this.logger.log(`Client disconnected: ${client.id} (User: ${client.userId})`);

      // Unregister user presence
      await this.presenceService.unregisterConnection(client);

      // Broadcast user left event to tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        CollaborationEventType.USER_LEFT,
        {
          userId: client.userId,
          email: client.email,
          timestamp: new Date(),
        },
      );
    } catch (error) {
      this.logger.error(`Disconnect error for client ${client.id}: ${error.message}`);
    }
  }

  /**
   * Handle heartbeat/ping
   */
  @SubscribeMessage('heartbeat')
  async handleHeartbeat(@ConnectedSocket() client: AuthenticatedSocket): Promise<any> {
    await this.presenceService.updateHeartbeat(client);
    return { timestamp: new Date(), status: 'ok' };
  }

  /**
   * Join a room
   */
  @SubscribeMessage('room:join')
  async handleJoinRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: JoinRoomDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'room:join');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      await this.roomService.joinRoom(client, payload.roomId);

      // Broadcast to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.USER_JOINED,
        {
          userId: client.userId,
          email: client.email,
          roomId: payload.roomId,
          metadata: payload.metadata,
          timestamp: new Date(),
        },
        { excludeUserId: client.userId },
      );

      return { success: true, roomId: payload.roomId };
    } catch (error) {
      this.logger.error(`Join room error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Leave a room
   */
  @SubscribeMessage('room:leave')
  async handleLeaveRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: LeaveRoomDto,
  ): Promise<any> {
    try {
      await this.roomService.leaveRoom(client, payload.roomId);

      // Broadcast to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.USER_LEFT,
        {
          userId: client.userId,
          email: client.email,
          roomId: payload.roomId,
          timestamp: new Date(),
        },
      );

      return { success: true, roomId: payload.roomId };
    } catch (error) {
      this.logger.error(`Leave room error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Update typing indicator
   */
  @SubscribeMessage('user:typing')
  async handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingIndicatorDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'user:typing');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      // Broadcast typing indicator to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.USER_TYPING,
        {
          userId: client.userId,
          email: client.email,
          isTyping: payload.isTyping,
          element: payload.element,
          timestamp: new Date(),
        },
        { excludeUserId: client.userId },
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Typing indicator error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Update cursor position
   */
  @SubscribeMessage('user:cursor_moved')
  async handleCursorMove(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: CursorPositionDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'user:cursor_moved');
      if (!rateLimit.allowed) {
        // Silently fail for cursor moves to avoid flooding
        return { success: false, rateLimited: true };
      }

      // Broadcast cursor position to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.USER_CURSOR_MOVED,
        {
          userId: client.userId,
          email: client.email,
          x: payload.x,
          y: payload.y,
          element: payload.element,
          metadata: payload.metadata,
          timestamp: new Date(),
        },
        { excludeUserId: client.userId },
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Cursor move error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Create comment
   */
  @SubscribeMessage('comment:create')
  async handleCreateComment(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: CommentDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'comment:create');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const comment = {
        id: `comment_${Date.now()}_${client.userId}`,
        userId: client.userId,
        email: client.email,
        content: payload.content,
        roomId: payload.roomId,
        parentId: payload.parentId,
        entityId: payload.entityId,
        entityType: payload.entityType,
        metadata: payload.metadata,
        createdAt: new Date(),
      };

      // Broadcast comment to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.COMMENT_CREATED,
        comment,
        { includeHistory: true },
      );

      return { success: true, comment };
    } catch (error) {
      this.logger.error(`Create comment error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Update comment
   */
  @SubscribeMessage('comment:update')
  async handleUpdateComment(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: UpdateCommentDto,
  ): Promise<any> {
    try {
      const comment = {
        id: payload.commentId,
        userId: client.userId,
        content: payload.content,
        roomId: payload.roomId,
        metadata: payload.metadata,
        updatedAt: new Date(),
      };

      // Broadcast update to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.COMMENT_UPDATED,
        comment,
      );

      return { success: true, comment };
    } catch (error) {
      this.logger.error(`Update comment error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Delete comment
   */
  @SubscribeMessage('comment:delete')
  async handleDeleteComment(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: DeleteCommentDto,
  ): Promise<any> {
    try {
      // Broadcast deletion to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.COMMENT_DELETED,
        {
          commentId: payload.commentId,
          userId: client.userId,
          roomId: payload.roomId,
          timestamp: new Date(),
        },
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Delete comment error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Create activity
   */
  @SubscribeMessage('activity:create')
  async handleCreateActivity(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ActivityDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'activity:create');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const activity = {
        id: `activity_${Date.now()}_${client.userId}`,
        userId: client.userId,
        email: client.email,
        action: payload.action,
        entityType: payload.entityType,
        entityId: payload.entityId,
        description: payload.description,
        roomId: payload.roomId,
        metadata: payload.metadata,
        createdAt: new Date(),
      };

      // Broadcast activity to room
      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        CollaborationEventType.ACTIVITY_CREATED,
        activity,
        { includeHistory: true },
      );

      return { success: true, activity };
    } catch (error) {
      this.logger.error(`Create activity error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Update presence status
   */
  @SubscribeMessage('presence:update')
  async handleUpdatePresence(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: UpdatePresenceDto,
  ): Promise<any> {
    try {
      await this.presenceService.updatePresence(
        client.userId,
        client.tenantId,
        payload.status,
        payload.metadata,
      );

      // Broadcast presence update to tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        'presence:update',
        {
          userId: client.userId,
          status: payload.status,
          metadata: payload.metadata,
          timestamp: new Date(),
        },
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Update presence error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Get room members
   */
  @SubscribeMessage('room:get_members')
  async handleGetRoomMembers(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { roomId: string },
  ): Promise<any> {
    try {
      const memberIds = await this.roomService.getRoomMembers(payload.roomId);

      // Get presence for each member
      const presenceMap = await this.presenceService.getMultiplePresence(
        memberIds,
        client.tenantId,
      );

      const members = memberIds.map((userId) => ({
        userId,
        presence: presenceMap.get(userId) || null,
      }));

      return { success: true, members };
    } catch (error) {
      this.logger.error(`Get room members error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Get online users in tenant
   */
  @SubscribeMessage('presence:get_online')
  async handleGetOnlineUsers(@ConnectedSocket() client: AuthenticatedSocket): Promise<any> {
    try {
      const onlineUsers = await this.presenceService.getOnlineUsers(client.tenantId);
      return { success: true, users: onlineUsers };
    } catch (error) {
      this.logger.error(`Get online users error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Broadcast custom message to room
   */
  @SubscribeMessage('broadcast:message')
  async handleBroadcastMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: BroadcastMessageDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'broadcast:message');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      await this.eventBroadcaster.broadcastToRoom(
        payload.roomId,
        payload.event,
        {
          ...payload.data,
          userId: client.userId,
          email: client.email,
          metadata: payload.metadata,
        },
        { excludeUserId: client.userId },
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Broadcast message error: ${error.message}`);
      throw new WsException(error.message);
    }
  }
}
