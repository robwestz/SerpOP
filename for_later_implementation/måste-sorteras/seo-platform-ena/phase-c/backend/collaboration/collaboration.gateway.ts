/**
 * @fileoverview Real-time Collaboration Service
 * 
 * WebSocket-based collaboration for:
 * - Multi-user content editing
 * - Pipeline co-editing
 * - Live cursors and presence
 * - Conflict resolution
 * - Activity streams
 */

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface UserPresence {
  odId: string;
  name: string;
  avatar?: string;
  color: string;
  cursor?: CursorPosition;
  selection?: SelectionRange;
  lastActiveAt: Date;
}

export interface CursorPosition {
  x: number;
  y: number;
  elementId?: string;
  nodeId?: string;
}

export interface SelectionRange {
  start: number;
  end: number;
  elementId: string;
}

export interface CollaborationRoom {
  id: string;
  type: 'content' | 'pipeline' | 'keyword-cluster' | 'link-plan';
  resourceId: string;
  tenantId: string;
  participants: Map<string, UserPresence>;
  version: number;
  lockedBy?: string;
  lockedAt?: Date;
}

export interface Operation {
  type: 'insert' | 'delete' | 'replace' | 'move' | 'style';
  path: string;
  value?: any;
  previousValue?: any;
  position?: number;
  length?: number;
  userId: string;
  timestamp: number;
}

export interface DocumentState {
  version: number;
  content: any;
  operations: Operation[];
  checkpoints: Array<{
    version: number;
    content: any;
    timestamp: number;
  }>;
}

// ═══════════════════════════════════════════════════════════════════════════
// GATEWAY
// ═══════════════════════════════════════════════════════════════════════════

@WebSocketGateway({
  namespace: '/collaboration',
  cors: {
    origin: '*',
    credentials: true,
  },
})
@Injectable()
export class CollaborationGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(CollaborationGateway.name);
  private rooms: Map<string, CollaborationRoom> = new Map();
  private userSockets: Map<string, Set<string>> = new Map();
  private socketUsers: Map<string, { odId: string; tenantId: string }> = new Map();
  private redis: Redis;
  private redisSub: Redis;

  // Predefined colors for user cursors
  private readonly cursorColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  ];

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    // Initialize Redis for cross-instance communication
    const redisUrl = this.config.get<string>('REDIS_URL', 'redis://localhost:6379');
    this.redis = new Redis(redisUrl);
    this.redisSub = new Redis(redisUrl);

    // Subscribe to cross-instance events
    await this.redisSub.subscribe('collaboration:broadcast');
    this.redisSub.on('message', (channel, message) => {
      if (channel === 'collaboration:broadcast') {
        this.handleCrossInstanceMessage(JSON.parse(message));
      }
    });

    this.logger.log('Collaboration gateway initialized');
  }

  async handleConnection(client: Socket) {
    try {
      // Authenticate
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const { odId, tenantId } = payload;

      // Track socket
      this.socketUsers.set(client.id, { odId, tenantId });
      
      if (!this.userSockets.has(odId)) {
        this.userSockets.set(odId, new Set());
      }
      this.userSockets.get(odId)!.add(client.id);

      this.logger.log(`User ${odId} connected (socket: ${client.id})`);

      // Send connection acknowledgment
      client.emit('connected', { odId, socketId: client.id });

    } catch (error) {
      this.logger.warn(`Connection failed: ${error.message}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const { odId } = userInfo;

    // Remove socket tracking
    this.userSockets.get(odId)?.delete(client.id);
    if (this.userSockets.get(odId)?.size === 0) {
      this.userSockets.delete(odId);
    }
    this.socketUsers.delete(client.id);

    // Leave all rooms
    for (const [roomId, room] of this.rooms) {
      if (room.participants.has(odId)) {
        await this.leaveRoom(client, roomId, odId);
      }
    }

    this.logger.log(`User ${odId} disconnected (socket: ${client.id})`);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MESSAGE HANDLERS
  // ═══════════════════════════════════════════════════════════════════════════

  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; resourceType: string; resourceId: string },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const { odId, tenantId } = userInfo;
    const { roomId, resourceType, resourceId } = data;

    // Get or create room
    let room = this.rooms.get(roomId);
    if (!room) {
      room = {
        id: roomId,
        type: resourceType as any,
        resourceId,
        tenantId,
        participants: new Map(),
        version: 0,
      };
      this.rooms.set(roomId, room);

      // Load state from Redis
      const state = await this.loadRoomState(roomId);
      if (state) {
        room.version = state.version;
      }
    }

    // Verify tenant access
    if (room.tenantId !== tenantId) {
      client.emit('error', { message: 'Access denied' });
      return;
    }

    // Add participant
    const presence: UserPresence = {
      odId,
      name: `User ${odId.slice(0, 8)}`, // Would fetch from user service
      color: this.assignColor(room.participants.size),
      lastActiveAt: new Date(),
    };
    room.participants.set(odId, presence);

    // Join socket room
    await client.join(roomId);

    // Notify others
    this.server.to(roomId).emit('user-joined', {
      user: presence,
      participants: Array.from(room.participants.values()),
    });

    // Send current state
    const state = await this.loadRoomState(roomId);
    client.emit('room-state', {
      roomId,
      version: room.version,
      state: state?.content,
      participants: Array.from(room.participants.values()),
    });

    this.logger.log(`User ${odId} joined room ${roomId}`);
  }

  @SubscribeMessage('leave-room')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    await this.leaveRoom(client, data.roomId, userInfo.odId);
  }

  @SubscribeMessage('cursor-move')
  async handleCursorMove(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; cursor: CursorPosition },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const room = this.rooms.get(data.roomId);
    if (!room) return;

    const presence = room.participants.get(userInfo.odId);
    if (presence) {
      presence.cursor = data.cursor;
      presence.lastActiveAt = new Date();

      // Broadcast to others
      client.to(data.roomId).emit('cursor-update', {
        odId: userInfo.odId,
        cursor: data.cursor,
      });
    }
  }

  @SubscribeMessage('selection-change')
  async handleSelectionChange(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; selection: SelectionRange | null },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const room = this.rooms.get(data.roomId);
    if (!room) return;

    const presence = room.participants.get(userInfo.odId);
    if (presence) {
      presence.selection = data.selection || undefined;

      client.to(data.roomId).emit('selection-update', {
        odId: userInfo.odId,
        selection: data.selection,
      });
    }
  }

  @SubscribeMessage('operation')
  async handleOperation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; operation: Operation; baseVersion: number },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const room = this.rooms.get(data.roomId);
    if (!room) return;

    // Check for conflicts
    if (data.baseVersion !== room.version) {
      // Need to transform operation
      const transformed = await this.transformOperation(
        data.operation,
        room,
        data.baseVersion,
      );
      
      if (!transformed) {
        client.emit('operation-rejected', {
          reason: 'conflict',
          currentVersion: room.version,
        });
        return;
      }
      
      data.operation = transformed;
    }

    // Apply operation
    room.version++;
    data.operation.timestamp = Date.now();
    data.operation.userId = userInfo.odId;

    // Persist to Redis
    await this.saveOperation(data.roomId, data.operation, room.version);

    // Broadcast to all (including sender for confirmation)
    this.server.to(data.roomId).emit('operation', {
      operation: data.operation,
      version: room.version,
      userId: userInfo.odId,
    });

    // Cross-instance broadcast
    await this.broadcastCrossInstance({
      type: 'operation',
      roomId: data.roomId,
      operation: data.operation,
      version: room.version,
    });
  }

  @SubscribeMessage('lock-resource')
  async handleLockResource(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const room = this.rooms.get(data.roomId);
    if (!room) return;

    if (room.lockedBy && room.lockedBy !== userInfo.odId) {
      client.emit('lock-denied', {
        lockedBy: room.lockedBy,
        lockedAt: room.lockedAt,
      });
      return;
    }

    room.lockedBy = userInfo.odId;
    room.lockedAt = new Date();

    this.server.to(data.roomId).emit('resource-locked', {
      lockedBy: userInfo.odId,
      lockedAt: room.lockedAt,
    });
  }

  @SubscribeMessage('unlock-resource')
  async handleUnlockResource(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    if (!userInfo) return;

    const room = this.rooms.get(data.roomId);
    if (!room) return;

    if (room.lockedBy === userInfo.odId) {
      room.lockedBy = undefined;
      room.lockedAt = undefined;

      this.server.to(data.roomId).emit('resource-unlocked', {
        unlockedBy: userInfo.odId,
      });
    }
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    client.emit('pong', { timestamp: Date.now() });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async leaveRoom(client: Socket, roomId: string, odId: string) {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.participants.delete(odId);

    // Release lock if held
    if (room.lockedBy === odId) {
      room.lockedBy = undefined;
      room.lockedAt = undefined;
      this.server.to(roomId).emit('resource-unlocked', { unlockedBy: odId });
    }

    await client.leave(roomId);

    // Notify others
    this.server.to(roomId).emit('user-left', {
      odId,
      participants: Array.from(room.participants.values()),
    });

    // Clean up empty room
    if (room.participants.size === 0) {
      // Save final state
      await this.saveRoomState(roomId, room);
      this.rooms.delete(roomId);
    }

    this.logger.log(`User ${odId} left room ${roomId}`);
  }

  private assignColor(index: number): string {
    return this.cursorColors[index % this.cursorColors.length];
  }

  private async loadRoomState(roomId: string): Promise<DocumentState | null> {
    const data = await this.redis.get(`collab:state:${roomId}`);
    return data ? JSON.parse(data) : null;
  }

  private async saveRoomState(roomId: string, room: CollaborationRoom) {
    const state: DocumentState = {
      version: room.version,
      content: null, // Would store actual content
      operations: [],
      checkpoints: [],
    };

    await this.redis.setex(
      `collab:state:${roomId}`,
      86400, // 24 hours
      JSON.stringify(state),
    );
  }

  private async saveOperation(roomId: string, operation: Operation, version: number) {
    const key = `collab:ops:${roomId}`;
    await this.redis.rpush(key, JSON.stringify({ operation, version }));
    await this.redis.expire(key, 86400);
  }

  private async transformOperation(
    operation: Operation,
    room: CollaborationRoom,
    baseVersion: number,
  ): Promise<Operation | null> {
    // Simple OT - would be more complex in production
    // For now, just adjust position for insert/delete operations
    
    const key = `collab:ops:${room.id}`;
    const ops = await this.redis.lrange(key, baseVersion, -1);
    
    let transformed = { ...operation };
    
    for (const opStr of ops) {
      const { operation: concurrentOp } = JSON.parse(opStr);
      
      if (concurrentOp.type === 'insert' && transformed.type === 'insert') {
        if (transformed.position && concurrentOp.position <= transformed.position) {
          transformed.position += (concurrentOp.value?.length || 0);
        }
      }
      
      if (concurrentOp.type === 'delete' && transformed.type === 'insert') {
        if (transformed.position && concurrentOp.position < transformed.position) {
          transformed.position -= (concurrentOp.length || 0);
        }
      }
    }
    
    return transformed;
  }

  private async broadcastCrossInstance(message: any) {
    await this.redis.publish('collaboration:broadcast', JSON.stringify(message));
  }

  private handleCrossInstanceMessage(message: any) {
    // Handle messages from other instances
    if (message.type === 'operation') {
      const room = this.rooms.get(message.roomId);
      if (room) {
        room.version = message.version;
        // Local sockets already received via direct emit
      }
    }
  }
}
