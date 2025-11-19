import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { io, Socket } from 'socket.io-client';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { RealtimeModule } from '../../src/modules/realtime/realtime.module';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken, waitFor } from '../helpers/test-helpers';

/**
 * Real-time WebSocket Integration Tests
 * Tests collaboration gateway, notifications gateway, analytics gateway, presence, and room management
 */
describe('Real-time WebSocket (E2E)', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let tenantRepo: Repository<Tenant>;
  let testUser1: User;
  let testUser2: User;
  let testTenant: Tenant;
  let authToken1: string;
  let authToken2: string;
  let wsClient1: Socket;
  let wsClient2: Socket;
  let httpServer: any;

  const getWsUrl = () => `http://localhost:${httpServer.address().port}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: './test/.env.test',
        }),
        TypeOrmModule.forRoot(getTestDatabaseConfig()),
        TypeOrmModule.forFeature([User, Tenant]),
        RealtimeModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
    httpServer = app.getHttpServer();
    await app.listen(0); // Random available port
  });

  afterAll(async () => {
    if (wsClient1?.connected) wsClient1.disconnect();
    if (wsClient2?.connected) wsClient2.disconnect();
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'enterprise',
    });

    // Create test users
    testUser1 = await userRepo.save({
      email: 'user1@example.com',
      firstName: 'User',
      lastName: 'One',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
    });

    testUser2 = await userRepo.save({
      email: 'user2@example.com',
      firstName: 'User',
      lastName: 'Two',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
    });

    authToken1 = generateTestToken({
      sub: testUser1.id,
      email: testUser1.email,
      tenantId: testTenant.id,
    });

    authToken2 = generateTestToken({
      sub: testUser2.id,
      email: testUser2.email,
      tenantId: testTenant.id,
    });

    // Disconnect any existing clients
    if (wsClient1?.connected) wsClient1.disconnect();
    if (wsClient2?.connected) wsClient2.disconnect();
  });

  describe('WebSocket Connection', () => {
    it('should establish WebSocket connection with authentication', async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient1.connected, 5000);

      expect(wsClient1.connected).toBe(true);
    });

    it('should reject connection without authentication', async () => {
      wsClient1 = io(getWsUrl(), {
        transports: ['websocket'],
      });

      await waitFor(() => wsClient1.disconnected, 3000);

      expect(wsClient1.connected).toBe(false);
    });

    it('should handle multiple simultaneous connections', async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient2 = io(getWsUrl(), {
        auth: { token: authToken2.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await Promise.all([
        waitFor(() => wsClient1.connected, 5000),
        waitFor(() => wsClient2.connected, 5000),
      ]);

      expect(wsClient1.connected).toBe(true);
      expect(wsClient2.connected).toBe(true);
    });

    it('should handle reconnection', async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
        reconnection: true,
      });

      await waitFor(() => wsClient1.connected, 5000);

      wsClient1.disconnect();
      await waitFor(() => !wsClient1.connected, 3000);

      wsClient1.connect();
      await waitFor(() => wsClient1.connected, 5000);

      expect(wsClient1.connected).toBe(true);
    });
  });

  describe('Collaboration Gateway', () => {
    beforeEach(async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient2 = io(getWsUrl(), {
        auth: { token: authToken2.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await Promise.all([
        waitFor(() => wsClient1.connected, 5000),
        waitFor(() => wsClient2.connected, 5000),
      ]);
    });

    it('should join collaboration room', (done) => {
      wsClient1.emit('collaboration:join', { roomId: 'project-123' });

      wsClient1.on('collaboration:joined', (data) => {
        expect(data).toHaveProperty('roomId', 'project-123');
        expect(data).toHaveProperty('userId', testUser1.id);
        done();
      });
    });

    it('should broadcast edits to all users in room', (done) => {
      const roomId = 'project-123';

      // Both users join the room
      wsClient1.emit('collaboration:join', { roomId });
      wsClient2.emit('collaboration:join', { roomId });

      // User 2 listens for edits
      wsClient2.on('collaboration:edit', (data) => {
        expect(data.userId).toBe(testUser1.id);
        expect(data.field).toBe('title');
        expect(data.value).toBe('New Title');
        done();
      });

      // User 1 makes an edit
      setTimeout(() => {
        wsClient1.emit('collaboration:edit', {
          roomId,
          field: 'title',
          value: 'New Title',
        });
      }, 100);
    });

    it('should handle cursor position updates', (done) => {
      const roomId = 'project-123';

      wsClient1.emit('collaboration:join', { roomId });
      wsClient2.emit('collaboration:join', { roomId });

      wsClient2.on('collaboration:cursor', (data) => {
        expect(data.userId).toBe(testUser1.id);
        expect(data.position).toEqual({ x: 100, y: 200 });
        done();
      });

      setTimeout(() => {
        wsClient1.emit('collaboration:cursor', {
          roomId,
          position: { x: 100, y: 200 },
        });
      }, 100);
    });

    it('should leave collaboration room', (done) => {
      const roomId = 'project-123';

      wsClient1.emit('collaboration:join', { roomId });
      wsClient2.emit('collaboration:join', { roomId });

      wsClient2.on('collaboration:user-left', (data) => {
        expect(data.userId).toBe(testUser1.id);
        done();
      });

      setTimeout(() => {
        wsClient1.emit('collaboration:leave', { roomId });
      }, 100);
    });

    it('should sync document state to new joiners', (done) => {
      const roomId = 'project-123';
      const documentState = { title: 'Test', content: 'Content' };

      // User 1 joins and sets state
      wsClient1.emit('collaboration:join', { roomId });
      setTimeout(() => {
        wsClient1.emit('collaboration:state', { roomId, state: documentState });
      }, 100);

      // User 2 joins later and should receive current state
      setTimeout(() => {
        wsClient2.emit('collaboration:join', { roomId });

        wsClient2.on('collaboration:state', (data) => {
          expect(data.state).toEqual(documentState);
          done();
        });
      }, 200);
    });
  });

  describe('Notifications Gateway', () => {
    beforeEach(async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient1.connected, 5000);
    });

    it('should subscribe to notifications', (done) => {
      wsClient1.emit('notifications:subscribe');

      wsClient1.on('notifications:subscribed', () => {
        done();
      });
    });

    it('should receive real-time notifications', (done) => {
      wsClient1.emit('notifications:subscribe');

      wsClient1.on('notification', (notification) => {
        expect(notification).toHaveProperty('type');
        expect(notification).toHaveProperty('title');
        expect(notification).toHaveProperty('message');
        done();
      });

      // Trigger notification via HTTP endpoint
      setTimeout(() => {
        request(httpServer)
          .post('/realtime/notifications/send')
          .set('Authorization', authToken1)
          .send({
            userId: testUser1.id,
            type: 'info',
            title: 'Test Notification',
            message: 'This is a test',
          })
          .end();
      }, 100);
    });

    it('should mark notifications as read', (done) => {
      wsClient1.emit('notifications:mark-read', {
        notificationIds: ['notif-1', 'notif-2'],
      });

      wsClient1.on('notifications:marked-read', (data) => {
        expect(data.count).toBe(2);
        done();
      });
    });

    it('should get notification count', (done) => {
      wsClient1.emit('notifications:get-count');

      wsClient1.on('notifications:count', (data) => {
        expect(data).toHaveProperty('unread');
        expect(data).toHaveProperty('total');
        done();
      });
    });
  });

  describe('Analytics Gateway', () => {
    beforeEach(async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient1.connected, 5000);
    });

    it('should subscribe to real-time analytics', (done) => {
      wsClient1.emit('analytics:subscribe', {
        metrics: ['pageviews', 'sessions', 'conversions'],
      });

      wsClient1.on('analytics:subscribed', (data) => {
        expect(data.metrics).toEqual(['pageviews', 'sessions', 'conversions']);
        done();
      });
    });

    it('should receive analytics updates', (done) => {
      wsClient1.emit('analytics:subscribe', { metrics: ['pageviews'] });

      wsClient1.on('analytics:update', (data) => {
        expect(data).toHaveProperty('metric');
        expect(data).toHaveProperty('value');
        expect(data).toHaveProperty('timestamp');
        done();
      });

      // Trigger analytics update
      setTimeout(() => {
        request(httpServer)
          .post('/realtime/analytics/update')
          .set('Authorization', authToken1)
          .send({
            tenantId: testTenant.id,
            metric: 'pageviews',
            value: 1250,
          })
          .end();
      }, 100);
    });

    it('should unsubscribe from analytics', (done) => {
      wsClient1.emit('analytics:subscribe', { metrics: ['pageviews'] });

      setTimeout(() => {
        wsClient1.emit('analytics:unsubscribe');

        wsClient1.on('analytics:unsubscribed', () => {
          done();
        });
      }, 100);
    });

    it('should handle multiple metric subscriptions', (done) => {
      const metrics = ['pageviews', 'sessions', 'conversions', 'revenue'];

      wsClient1.emit('analytics:subscribe', { metrics });

      wsClient1.on('analytics:subscribed', (data) => {
        expect(data.metrics).toEqual(metrics);
        done();
      });
    });
  });

  describe('Presence Tracking', () => {
    beforeEach(async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient2 = io(getWsUrl(), {
        auth: { token: authToken2.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await Promise.all([
        waitFor(() => wsClient1.connected, 5000),
        waitFor(() => wsClient2.connected, 5000),
      ]);
    });

    it('should track user online status', (done) => {
      wsClient1.emit('presence:online');

      wsClient1.on('presence:status', (data) => {
        expect(data.status).toBe('online');
        done();
      });
    });

    it('should notify others when user comes online', (done) => {
      wsClient2.on('presence:user-online', (data) => {
        expect(data.userId).toBe(testUser1.id);
        done();
      });

      setTimeout(() => {
        wsClient1.emit('presence:online');
      }, 100);
    });

    it('should track user offline status', (done) => {
      wsClient1.emit('presence:online');

      wsClient2.on('presence:user-offline', (data) => {
        expect(data.userId).toBe(testUser1.id);
        done();
      });

      setTimeout(() => {
        wsClient1.emit('presence:offline');
      }, 100);
    });

    it('should get list of online users', (done) => {
      wsClient1.emit('presence:online');
      wsClient2.emit('presence:online');

      setTimeout(() => {
        wsClient1.emit('presence:get-online');

        wsClient1.on('presence:online-list', (data) => {
          expect(data.users.length).toBeGreaterThanOrEqual(2);
          done();
        });
      }, 100);
    });

    it('should track user activity status', (done) => {
      wsClient1.emit('presence:activity', { status: 'active', activity: 'Editing project' });

      wsClient2.on('presence:user-activity', (data) => {
        expect(data.userId).toBe(testUser1.id);
        expect(data.activity).toBe('Editing project');
        done();
      });
    });
  });

  describe('Room Management', () => {
    beforeEach(async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient2 = io(getWsUrl(), {
        auth: { token: authToken2.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await Promise.all([
        waitFor(() => wsClient1.connected, 5000),
        waitFor(() => wsClient2.connected, 5000),
      ]);
    });

    it('should create a private room', (done) => {
      wsClient1.emit('room:create', {
        name: 'Private Room',
        type: 'private',
      });

      wsClient1.on('room:created', (data) => {
        expect(data).toHaveProperty('roomId');
        expect(data.name).toBe('Private Room');
        expect(data.type).toBe('private');
        done();
      });
    });

    it('should join an existing room', (done) => {
      const roomId = 'room-123';

      wsClient1.emit('room:join', { roomId });

      wsClient1.on('room:joined', (data) => {
        expect(data.roomId).toBe(roomId);
        done();
      });
    });

    it('should get list of users in room', (done) => {
      const roomId = 'room-123';

      wsClient1.emit('room:join', { roomId });
      wsClient2.emit('room:join', { roomId });

      setTimeout(() => {
        wsClient1.emit('room:get-users', { roomId });

        wsClient1.on('room:users', (data) => {
          expect(data.users.length).toBeGreaterThanOrEqual(2);
          done();
        });
      }, 100);
    });

    it('should broadcast message to room', (done) => {
      const roomId = 'room-123';

      wsClient1.emit('room:join', { roomId });
      wsClient2.emit('room:join', { roomId });

      wsClient2.on('room:message', (data) => {
        expect(data.userId).toBe(testUser1.id);
        expect(data.message).toBe('Hello room!');
        done();
      });

      setTimeout(() => {
        wsClient1.emit('room:broadcast', {
          roomId,
          message: 'Hello room!',
        });
      }, 100);
    });

    it('should leave a room', (done) => {
      const roomId = 'room-123';

      wsClient1.emit('room:join', { roomId });
      wsClient2.emit('room:join', { roomId });

      wsClient2.on('room:user-left', (data) => {
        expect(data.userId).toBe(testUser1.id);
        done();
      });

      setTimeout(() => {
        wsClient1.emit('room:leave', { roomId });
      }, 100);
    });
  });

  describe('Event Broadcasting', () => {
    beforeEach(async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient2 = io(getWsUrl(), {
        auth: { token: authToken2.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await Promise.all([
        waitFor(() => wsClient1.connected, 5000),
        waitFor(() => wsClient2.connected, 5000),
      ]);
    });

    it('should broadcast to all tenant users', (done) => {
      wsClient2.on('tenant:broadcast', (data) => {
        expect(data.event).toBe('project.created');
        expect(data.data).toHaveProperty('projectId');
        done();
      });

      setTimeout(() => {
        request(httpServer)
          .post('/realtime/broadcast/tenant')
          .set('Authorization', authToken1)
          .send({
            tenantId: testTenant.id,
            event: 'project.created',
            data: { projectId: 'proj-123' },
          })
          .end();
      }, 100);
    });

    it('should broadcast to specific users', (done) => {
      wsClient2.on('direct:message', (data) => {
        expect(data.from).toBe(testUser1.id);
        expect(data.message).toBe('Hello!');
        done();
      });

      setTimeout(() => {
        request(httpServer)
          .post('/realtime/broadcast/users')
          .set('Authorization', authToken1)
          .send({
            userIds: [testUser2.id],
            event: 'direct:message',
            data: { from: testUser1.id, message: 'Hello!' },
          })
          .end();
      }, 100);
    });

    it('should broadcast system notifications', (done) => {
      wsClient1.on('system:notification', (data) => {
        expect(data.type).toBe('maintenance');
        expect(data.message).toBeDefined();
        done();
      });

      setTimeout(() => {
        request(httpServer)
          .post('/realtime/broadcast/system')
          .set('Authorization', authToken1)
          .send({
            type: 'maintenance',
            message: 'System maintenance scheduled',
          })
          .end();
      }, 100);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid room ID', async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient1.connected, 5000);

      wsClient1.emit('room:join', { roomId: null });

      await new Promise((resolve) => {
        wsClient1.on('error', (error) => {
          expect(error).toHaveProperty('message');
          resolve(null);
        });
      });
    });

    it('should handle connection timeout', async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: 'invalid_token' },
        transports: ['websocket'],
        timeout: 1000,
      });

      await waitFor(() => !wsClient1.connected, 2000);

      expect(wsClient1.connected).toBe(false);
    });
  });

  describe('Performance', () => {
    it('should handle high volume of messages', async () => {
      wsClient1 = io(getWsUrl(), {
        auth: { token: authToken1.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient1.connected, 5000);

      const roomId = 'perf-test-room';
      wsClient1.emit('room:join', { roomId });

      const messageCount = 100;
      let receivedCount = 0;

      wsClient1.on('room:message', () => {
        receivedCount++;
      });

      // Send multiple messages
      for (let i = 0; i < messageCount; i++) {
        wsClient1.emit('room:broadcast', {
          roomId,
          message: `Message ${i}`,
        });
      }

      await waitFor(() => receivedCount >= messageCount, 5000);

      expect(receivedCount).toBeGreaterThanOrEqual(messageCount);
    });
  });
});
