import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { io, Socket } from 'socket.io-client';
import { getTestDatabaseConfig } from '../setup';
import { GoogleAnalyticsModule } from '../../src/modules/integrations/google-analytics/google-analytics.module';
import { GA4Connection } from '../../src/modules/integrations/google-analytics/entities/ga4-connection.entity';
import { GAData } from '../../src/modules/integrations/google-analytics/entities/ga-data.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken, waitFor } from '../helpers/test-helpers';

/**
 * Google Analytics 4 Integration Tests
 * Tests OAuth, analytics reports, real-time data, and WebSocket events
 */
describe('GA4 Integration (E2E)', () => {
  let app: INestApplication;
  let ga4ConnectionRepo: Repository<GA4Connection>;
  let gaDataRepo: Repository<GAData>;
  let userRepo: Repository<User>;
  let tenantRepo: Repository<Tenant>;
  let testUser: User;
  let testTenant: Tenant;
  let authToken: string;
  let wsClient: Socket;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: './test/.env.test',
        }),
        TypeOrmModule.forRoot(getTestDatabaseConfig()),
        TypeOrmModule.forFeature([
          GA4Connection,
          GAData,
          User,
          Tenant,
        ]),
        GoogleAnalyticsModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    ga4ConnectionRepo = moduleFixture.get(getRepositoryToken(GA4Connection));
    gaDataRepo = moduleFixture.get(getRepositoryToken(GAData));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
    await app.listen(0); // Random available port for WebSocket tests
  });

  afterAll(async () => {
    if (wsClient) {
      wsClient.disconnect();
    }
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await gaDataRepo.query('DELETE FROM ga_data');
    await ga4ConnectionRepo.query('DELETE FROM ga4_connections');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'enterprise',
    });

    // Create test user
    testUser = await userRepo.save({
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
    });

    authToken = generateTestToken({
      sub: testUser.id,
      email: testUser.email,
      tenantId: testTenant.id,
    });
  });

  describe('OAuth Flow', () => {
    it('should initiate GA4 OAuth flow', async () => {
      const response = await request(app.getHttpServer())
        .get('/integrations/ga4/oauth/authorize')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('authUrl');
      expect(response.body.authUrl).toContain('accounts.google.com');
      expect(response.body.authUrl).toContain('scope=https://www.googleapis.com/auth/analytics');
    });

    it('should complete OAuth callback and create connection', async () => {
      const mockAuthCode = 'ga4_auth_code_123';

      const response = await request(app.getHttpServer())
        .post('/integrations/ga4/oauth/callback')
        .set('Authorization', authToken)
        .send({
          code: mockAuthCode,
          propertyId: 'properties/123456789',
        })
        .expect(201);

      expect(response.body).toHaveProperty('connectionId');
      expect(response.body).toHaveProperty('propertyId');
      expect(response.body.status).toBe('connected');

      // Verify connection was saved
      const connection = await ga4ConnectionRepo.findOne({
        where: { id: response.body.connectionId },
      });
      expect(connection).toBeDefined();
      expect(connection.propertyId).toBe('properties/123456789');
    });

    it('should list available GA4 properties', async () => {
      const response = await request(app.getHttpServer())
        .get('/integrations/ga4/properties')
        .set('Authorization', authToken)
        .query({ accessToken: 'temp_access_token' })
        .expect(200);

      expect(response.body).toHaveProperty('properties');
      expect(Array.isArray(response.body.properties)).toBe(true);
    });

    it('should refresh expired GA4 tokens', async () => {
      const connection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123456789',
        accessToken: 'expired_token',
        refreshToken: 'valid_refresh_token',
        expiresAt: new Date(Date.now() - 3600000),
        status: 'connected',
      });

      const response = await request(app.getHttpServer())
        .post(`/integrations/ga4/connections/${connection.id}/refresh`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.status).toBe('connected');

      const updated = await ga4ConnectionRepo.findOne({
        where: { id: connection.id },
      });
      expect(updated.accessToken).not.toBe('expired_token');
    });
  });

  describe('Connection Management', () => {
    it('should create GA4 connection', async () => {
      const connectionDto = {
        propertyId: 'properties/987654321',
        accessToken: 'ga4_access_token',
        refreshToken: 'ga4_refresh_token',
      };

      const response = await request(app.getHttpServer())
        .post('/integrations/ga4/connections')
        .set('Authorization', authToken)
        .send(connectionDto)
        .expect(201);

      expect(response.body.propertyId).toBe(connectionDto.propertyId);
      expect(response.body.status).toBe('connected');
    });

    it('should list all GA4 connections', async () => {
      await ga4ConnectionRepo.save([
        {
          tenantId: testTenant.id,
          userId: testUser.id,
          propertyId: 'properties/111',
          accessToken: 'token1',
          refreshToken: 'refresh1',
          status: 'connected',
        },
        {
          tenantId: testTenant.id,
          userId: testUser.id,
          propertyId: 'properties/222',
          accessToken: 'token2',
          refreshToken: 'refresh2',
          status: 'connected',
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/integrations/ga4/connections')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).not.toHaveProperty('accessToken');
    });

    it('should update connection settings', async () => {
      const connection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      const response = await request(app.getHttpServer())
        .patch(`/integrations/ga4/connections/${connection.id}`)
        .set('Authorization', authToken)
        .send({ autoSync: true, syncInterval: 3600 })
        .expect(200);

      expect(response.body.autoSync).toBe(true);
      expect(response.body.syncInterval).toBe(3600);
    });

    it('should disconnect GA4 connection', async () => {
      const connection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      await request(app.getHttpServer())
        .delete(`/integrations/ga4/connections/${connection.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await ga4ConnectionRepo.findOne({
        where: { id: connection.id },
      });
      expect(deleted?.status).toBe('disconnected');
    });
  });

  describe('Analytics Reports', () => {
    let testConnection: GA4Connection;

    beforeEach(async () => {
      testConnection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123456789',
        accessToken: 'valid_token',
        refreshToken: 'refresh_token',
        status: 'connected',
      });

      // Insert test analytics data
      await gaDataRepo.save([
        {
          connectionId: testConnection.id,
          tenantId: testTenant.id,
          date: new Date('2024-01-15'),
          metric: 'sessions',
          dimension: 'country',
          dimensionValue: 'United States',
          value: 1500,
        },
        {
          connectionId: testConnection.id,
          tenantId: testTenant.id,
          date: new Date('2024-01-15'),
          metric: 'pageviews',
          dimension: 'page',
          dimensionValue: '/home',
          value: 3200,
        },
      ]);
    });

    it('should generate standard analytics report', async () => {
      const response = await request(app.getHttpServer())
        .post(`/integrations/ga4/connections/${testConnection.id}/reports`)
        .set('Authorization', authToken)
        .send({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          metrics: ['sessions', 'pageviews', 'bounceRate'],
          dimensions: ['date', 'country'],
        })
        .expect(201);

      expect(response.body).toHaveProperty('rows');
      expect(Array.isArray(response.body.rows)).toBe(true);
      expect(response.body).toHaveProperty('totals');
    });

    it('should generate traffic source report', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/reports/traffic-sources`)
        .set('Authorization', authToken)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
        })
        .expect(200);

      expect(response.body).toHaveProperty('sources');
      expect(response.body.sources).toHaveProperty('organic');
      expect(response.body.sources).toHaveProperty('direct');
    });

    it('should generate user behavior report', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/reports/user-behavior`)
        .set('Authorization', authToken)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
        })
        .expect(200);

      expect(response.body).toHaveProperty('averageSessionDuration');
      expect(response.body).toHaveProperty('pagesPerSession');
      expect(response.body).toHaveProperty('bounceRate');
    });

    it('should generate conversion report', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/reports/conversions`)
        .set('Authorization', authToken)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
        })
        .expect(200);

      expect(response.body).toHaveProperty('conversions');
      expect(response.body).toHaveProperty('conversionRate');
    });

    it('should apply filters to reports', async () => {
      const response = await request(app.getHttpServer())
        .post(`/integrations/ga4/connections/${testConnection.id}/reports`)
        .set('Authorization', authToken)
        .send({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          metrics: ['sessions'],
          dimensions: ['country'],
          filters: [
            {
              field: 'country',
              operator: 'EXACT',
              value: 'United States',
            },
          ],
        })
        .expect(201);

      expect(response.body.rows.length).toBeGreaterThanOrEqual(0);
    });

    it('should support report pagination', async () => {
      const response = await request(app.getHttpServer())
        .post(`/integrations/ga4/connections/${testConnection.id}/reports`)
        .set('Authorization', authToken)
        .send({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          metrics: ['sessions'],
          dimensions: ['page'],
          limit: 10,
          offset: 0,
        })
        .expect(201);

      expect(response.body).toHaveProperty('rows');
      expect(response.body).toHaveProperty('totalRows');
      expect(response.body.rows.length).toBeLessThanOrEqual(10);
    });
  });

  describe('Real-time Data', () => {
    let testConnection: GA4Connection;

    beforeEach(async () => {
      testConnection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123456789',
        accessToken: 'valid_token',
        refreshToken: 'refresh_token',
        status: 'connected',
      });
    });

    it('should fetch real-time active users', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/realtime/active-users`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('activeUsers');
      expect(typeof response.body.activeUsers).toBe('number');
    });

    it('should fetch real-time events', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/realtime/events`)
        .set('Authorization', authToken)
        .query({ limit: 50 })
        .expect(200);

      expect(response.body).toHaveProperty('events');
      expect(Array.isArray(response.body.events)).toBe(true);
    });

    it('should fetch real-time conversions', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/realtime/conversions`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('conversions');
      expect(typeof response.body.conversions).toBe('number');
    });

    it('should fetch real-time traffic by source', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/ga4/connections/${testConnection.id}/realtime/traffic-sources`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('sources');
      expect(Array.isArray(response.body.sources)).toBe(true);
    });
  });

  describe('WebSocket Real-time Updates', () => {
    let testConnection: GA4Connection;
    const wsUrl = () => `http://localhost:${(app.getHttpServer().address() as any).port}`;

    beforeEach(async () => {
      testConnection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123456789',
        accessToken: 'valid_token',
        refreshToken: 'refresh_token',
        status: 'connected',
      });
    });

    afterEach(() => {
      if (wsClient?.connected) {
        wsClient.disconnect();
      }
    });

    it('should establish WebSocket connection for real-time updates', async () => {
      wsClient = io(wsUrl(), {
        auth: { token: authToken.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient.connected);

      expect(wsClient.connected).toBe(true);
    });

    it('should subscribe to GA4 real-time updates', (done) => {
      wsClient = io(wsUrl(), {
        auth: { token: authToken.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient.on('connect', () => {
        wsClient.emit('ga4:subscribe', {
          connectionId: testConnection.id,
          metrics: ['activeUsers', 'sessions'],
        });

        wsClient.on('ga4:update', (data) => {
          expect(data).toHaveProperty('connectionId', testConnection.id);
          expect(data).toHaveProperty('metrics');
          done();
        });

        // Simulate update
        setTimeout(() => {
          wsClient.emit('ga4:trigger-update', {
            connectionId: testConnection.id,
          });
        }, 100);
      });
    });

    it('should receive real-time event notifications', (done) => {
      wsClient = io(wsUrl(), {
        auth: { token: authToken.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      wsClient.on('connect', () => {
        wsClient.emit('ga4:subscribe:events', {
          connectionId: testConnection.id,
        });

        wsClient.on('ga4:event', (event) => {
          expect(event).toHaveProperty('eventName');
          expect(event).toHaveProperty('timestamp');
          done();
        });
      });
    });

    it('should handle WebSocket disconnection gracefully', async () => {
      wsClient = io(wsUrl(), {
        auth: { token: authToken.replace('Bearer ', '') },
        transports: ['websocket'],
      });

      await waitFor(() => wsClient.connected);

      wsClient.disconnect();

      await waitFor(() => !wsClient.connected);

      expect(wsClient.connected).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid property ID', async () => {
      await request(app.getHttpServer())
        .get('/integrations/ga4/connections/invalid-id')
        .set('Authorization', authToken)
        .expect(400);
    });

    it('should handle missing authentication', async () => {
      await request(app.getHttpServer())
        .get('/integrations/ga4/connections')
        .expect(401);
    });

    it('should handle GA4 API quota exceeded', async () => {
      const connection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      // Simulate quota exceeded
      const requests = Array(20).fill(null).map(() =>
        request(app.getHttpServer())
          .post(`/integrations/ga4/connections/${connection.id}/reports`)
          .set('Authorization', authToken)
          .send({
            startDate: '2024-01-01',
            endDate: '2024-01-31',
            metrics: ['sessions'],
            dimensions: ['date'],
          })
      );

      const responses = await Promise.all(requests);
      const quotaExceeded = responses.some(r => r.status === 429);
      expect(quotaExceeded).toBe(true);
    });

    it('should handle invalid date range', async () => {
      const connection = await ga4ConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        propertyId: 'properties/123',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      await request(app.getHttpServer())
        .post(`/integrations/ga4/connections/${connection.id}/reports`)
        .set('Authorization', authToken)
        .send({
          startDate: '2024-12-31',
          endDate: '2024-01-01', // End before start
          metrics: ['sessions'],
          dimensions: ['date'],
        })
        .expect(400);
    });
  });
});
