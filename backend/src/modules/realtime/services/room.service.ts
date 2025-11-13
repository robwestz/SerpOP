import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import { Room, RoomType, RoomPermissions, AuthenticatedSocket } from '../types/websocket.types';
import { CreateRoomDto, UpdateRoomDto } from '../dto/room.dto';

/**
 * Room Service
 * Manages room creation, deletion, and membership
 */
@Injectable()
export class RoomService {
  private readonly logger = new Logger(RoomService.name);
  private readonly redis: Redis;
  private readonly pubRedis: Redis;
  private readonly rooms: Map<string, Room>;
  private readonly roomMembers: Map<string, Set<string>>; // roomId -> Set of userIds

  constructor() {
    const redisConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0', 10),
      retryStrategy: (times) => Math.min(times * 50, 2000),
    };

    this.redis = new Redis(redisConfig);
    this.pubRedis = new Redis(redisConfig);
    this.rooms = new Map();
    this.roomMembers = new Map();

    this.setupRedisListeners();
  }

  /**
   * Setup Redis event listeners
   */
  private setupRedisListeners() {
    this.redis.on('connect', () => {
      this.logger.log('Room Service connected to Redis');
    });

    this.redis.on('error', (error) => {
      this.logger.error(`Redis error: ${error.message}`);
    });
  }

  /**
   * Create a new room
   */
  async createRoom(
    socket: AuthenticatedSocket,
    createRoomDto: CreateRoomDto,
  ): Promise<Room> {
    const room: Room = {
      id: uuidv4(),
      name: createRoomDto.name,
      type: createRoomDto.type,
      tenantId: socket.tenantId,
      createdBy: socket.userId,
      createdAt: new Date(),
      metadata: createRoomDto.metadata,
      permissions: {
        canJoin: createRoomDto.allowedUsers || [],
        canWrite: createRoomDto.allowedUsers || [],
        canManage: [socket.userId],
        isPublic: createRoomDto.isPublic || false,
      },
    };

    // Store room in memory and Redis
    this.rooms.set(room.id, room);
    await this.saveRoomToRedis(room);

    // Initialize room members
    this.roomMembers.set(room.id, new Set());

    // Publish room creation event
    await this.publishRoomEvent('room:created', room);

    this.logger.log(`Room created: ${room.id} (${room.name})`);

    return room;
  }

  /**
   * Get room by ID
   */
  async getRoom(roomId: string): Promise<Room | null> {
    // Try memory first
    let room = this.rooms.get(roomId);

    if (!room) {
      // Try Redis
      room = await this.loadRoomFromRedis(roomId);
      if (room) {
        this.rooms.set(roomId, room);
      }
    }

    return room || null;
  }

  /**
   * Update room
   */
  async updateRoom(
    socket: AuthenticatedSocket,
    roomId: string,
    updateRoomDto: UpdateRoomDto,
  ): Promise<Room> {
    const room = await this.getRoom(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Check permissions
    if (!this.canManageRoom(socket, room)) {
      throw new ForbiddenException('You do not have permission to manage this room');
    }

    // Update room properties
    if (updateRoomDto.name) room.name = updateRoomDto.name;
    if (updateRoomDto.metadata) room.metadata = { ...room.metadata, ...updateRoomDto.metadata };

    if (updateRoomDto.isPublic !== undefined) {
      room.permissions.isPublic = updateRoomDto.isPublic;
    }

    if (updateRoomDto.allowedUsers) {
      room.permissions.canJoin = updateRoomDto.allowedUsers;
      room.permissions.canWrite = updateRoomDto.allowedUsers;
    }

    // Save updated room
    this.rooms.set(roomId, room);
    await this.saveRoomToRedis(room);

    // Publish room update event
    await this.publishRoomEvent('room:updated', room);

    this.logger.log(`Room updated: ${roomId}`);

    return room;
  }

  /**
   * Delete room
   */
  async deleteRoom(socket: AuthenticatedSocket, roomId: string): Promise<void> {
    const room = await this.getRoom(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Check permissions
    if (!this.canManageRoom(socket, room)) {
      throw new ForbiddenException('You do not have permission to delete this room');
    }

    // Remove from memory and Redis
    this.rooms.delete(roomId);
    this.roomMembers.delete(roomId);
    await this.deleteRoomFromRedis(roomId);

    // Publish room deletion event
    await this.publishRoomEvent('room:deleted', { id: roomId });

    this.logger.log(`Room deleted: ${roomId}`);
  }

  /**
   * Join room
   */
  async joinRoom(socket: AuthenticatedSocket, roomId: string): Promise<void> {
    const room = await this.getRoom(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Check permissions
    if (!this.canJoinRoom(socket, room)) {
      throw new ForbiddenException('You do not have permission to join this room');
    }

    // Add user to room members
    let members = this.roomMembers.get(roomId);
    if (!members) {
      members = new Set();
      this.roomMembers.set(roomId, members);
    }
    members.add(socket.userId);

    // Join Socket.IO room
    socket.join(roomId);

    // Save room membership to Redis
    await this.saveRoomMembershipToRedis(roomId, socket.userId);

    // Publish join event
    await this.publishRoomEvent('room:joined', {
      roomId,
      userId: socket.userId,
      tenantId: socket.tenantId,
    });

    this.logger.log(`User ${socket.userId} joined room ${roomId}`);
  }

  /**
   * Leave room
   */
  async leaveRoom(socket: AuthenticatedSocket, roomId: string): Promise<void> {
    // Remove user from room members
    const members = this.roomMembers.get(roomId);
    if (members) {
      members.delete(socket.userId);
    }

    // Leave Socket.IO room
    socket.leave(roomId);

    // Remove room membership from Redis
    await this.removeRoomMembershipFromRedis(roomId, socket.userId);

    // Publish leave event
    await this.publishRoomEvent('room:left', {
      roomId,
      userId: socket.userId,
      tenantId: socket.tenantId,
    });

    this.logger.log(`User ${socket.userId} left room ${roomId}`);
  }

  /**
   * Get room members
   */
  async getRoomMembers(roomId: string): Promise<string[]> {
    const members = this.roomMembers.get(roomId);
    if (members) {
      return Array.from(members);
    }

    // Load from Redis
    const redisMembers = await this.loadRoomMembersFromRedis(roomId);
    if (redisMembers.length > 0) {
      this.roomMembers.set(roomId, new Set(redisMembers));
    }

    return redisMembers;
  }

  /**
   * Get user rooms
   */
  async getUserRooms(userId: string, tenantId: string): Promise<Room[]> {
    const userRooms: Room[] = [];

    // Check all rooms
    for (const [roomId, members] of this.roomMembers.entries()) {
      if (members.has(userId)) {
        const room = await this.getRoom(roomId);
        if (room && room.tenantId === tenantId) {
          userRooms.push(room);
        }
      }
    }

    return userRooms;
  }

  /**
   * Check if user can join room
   */
  private canJoinRoom(socket: AuthenticatedSocket, room: Room): boolean {
    // Room must be in same tenant
    if (room.tenantId !== socket.tenantId) {
      return false;
    }

    // Public rooms are open to all
    if (room.permissions.isPublic) {
      return true;
    }

    // Check if user is in allowed list
    if (room.permissions.canJoin.includes(socket.userId)) {
      return true;
    }

    // Check if user has allowed role
    const hasAllowedRole = socket.roles.some((role) =>
      room.permissions.canJoin.includes(role),
    );

    return hasAllowedRole;
  }

  /**
   * Check if user can manage room
   */
  private canManageRoom(socket: AuthenticatedSocket, room: Room): boolean {
    // Creator can always manage
    if (room.createdBy === socket.userId) {
      return true;
    }

    // Check if user is in manage list
    if (room.permissions.canManage.includes(socket.userId)) {
      return true;
    }

    // Check if user has admin role
    return socket.roles.includes('admin') || socket.roles.includes('owner');
  }

  /**
   * Save room to Redis
   */
  private async saveRoomToRedis(room: Room): Promise<void> {
    const key = this.getRoomKey(room.id);
    await this.redis.setex(key, 86400, JSON.stringify(room)); // 24 hours TTL
  }

  /**
   * Load room from Redis
   */
  private async loadRoomFromRedis(roomId: string): Promise<Room | null> {
    const key = this.getRoomKey(roomId);
    const data = await this.redis.get(key);

    if (!data) {
      return null;
    }

    return JSON.parse(data);
  }

  /**
   * Delete room from Redis
   */
  private async deleteRoomFromRedis(roomId: string): Promise<void> {
    const key = this.getRoomKey(roomId);
    await this.redis.del(key);
  }

  /**
   * Save room membership to Redis
   */
  private async saveRoomMembershipToRedis(roomId: string, userId: string): Promise<void> {
    const key = this.getRoomMembersKey(roomId);
    await this.redis.sadd(key, userId);
    await this.redis.expire(key, 86400); // 24 hours TTL
  }

  /**
   * Remove room membership from Redis
   */
  private async removeRoomMembershipFromRedis(roomId: string, userId: string): Promise<void> {
    const key = this.getRoomMembersKey(roomId);
    await this.redis.srem(key, userId);
  }

  /**
   * Load room members from Redis
   */
  private async loadRoomMembersFromRedis(roomId: string): Promise<string[]> {
    const key = this.getRoomMembersKey(roomId);
    return await this.redis.smembers(key);
  }

  /**
   * Publish room event
   */
  private async publishRoomEvent(event: string, data: any): Promise<void> {
    await this.pubRedis.publish(
      'room:events',
      JSON.stringify({
        event,
        data,
        timestamp: new Date(),
      }),
    );
  }

  /**
   * Get room key for Redis
   */
  private getRoomKey(roomId: string): string {
    return `room:${roomId}`;
  }

  /**
   * Get room members key for Redis
   */
  private getRoomMembersKey(roomId: string): string {
    return `room:${roomId}:members`;
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy() {
    await this.redis.quit();
    await this.pubRedis.quit();
  }
}
