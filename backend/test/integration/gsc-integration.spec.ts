import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { GoogleSearchConsoleModule } from '../../src/modules/integrations/google-search-console/google-search-console.module';
import { GscConnection } from '../../src/modules/integrations/google-search-console/entities/gsc-connection.entity';
import { GscSyncJob } from '../../src/modules/integrations/google-search-console/entities/gsc-sync-job.entity';
import { GscData } from '../../src/modules/integrations/google-search-console/entities/gsc-data.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken } from '../helpers/test-helpers';

/**
 * Google Search Console Integration Tests
 * Tests OAuth flow, connection management, sync jobs, and performance data
 */
describe('GSC Integration (E2E)', () => {
  let app: INestApplication;
  let gscConnectionRepo: Repository<GscConnection>;
  let gscSyncJobRepo: Repository<GscSyncJob>;
  let gscDataRepo: Repository<GscData>;
  let userRepo: Repository<User>;
  let tenantRepo: Repository<Tenant>;
  let testUser: User;
  let testTenant: Tenant;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: './test/.env.test',
        }),
        TypeOrmModule.forRoot(getTestDatabaseConfig()),
        TypeOrmModule.forFeature([
          GscConnection,
          GscSyncJob,
          GscData,
          User,
          Tenant,
        ]),
        GoogleSearchConsoleModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    gscConnectionRepo = moduleFixture.get(getRepositoryToken(GscConnection));
    gscSyncJobRepo = moduleFixture.get(getRepositoryToken(GscSyncJob));
    gscDataRepo = moduleFixture.get(getRepositoryToken(GscData));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await gscDataRepo.query('DELETE FROM gsc_data');
    await gscSyncJobRepo.query('DELETE FROM gsc_sync_jobs');
    await gscConnectionRepo.query('DELETE FROM gsc_connections');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'professional',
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
    it('should initiate OAuth flow and return authorization URL', async () => {
      const response = await request(app.getHttpServer())
        .get('/integrations/gsc/oauth/authorize')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('authUrl');
      expect(response.body.authUrl).toContain('accounts.google.com');
      expect(response.body.authUrl).toContain('scope=https://www.googleapis.com/auth/webmasters');
    });

    it('should exchange authorization code for tokens', async () => {
      const mockAuthCode = 'test_auth_code_123';

      const response = await request(app.getHttpServer())
        .post('/integrations/gsc/oauth/callback')
        .set('Authorization', authToken)
        .send({ code: mockAuthCode })
        .expect(201);

      expect(response.body).toHaveProperty('connectionId');
      expect(response.body).toHaveProperty('status', 'connected');

      // Verify connection was saved
      const connection = await gscConnectionRepo.findOne({
        where: { id: response.body.connectionId },
      });
      expect(connection).toBeDefined();
      expect(connection.tenantId).toBe(testTenant.id);
    });

    it('should handle OAuth errors gracefully', async () => {
      const response = await request(app.getHttpServer())
        .post('/integrations/gsc/oauth/callback')
        .set('Authorization', authToken)
        .send({ code: 'invalid_code' })
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('OAuth');
    });

    it('should refresh expired access tokens', async () => {
      // Create connection with expired token
      const connection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'expired_token',
        refreshToken: 'valid_refresh_token',
        expiresAt: new Date(Date.now() - 3600000), // Expired 1 hour ago
        status: 'connected',
      });

      const response = await request(app.getHttpServer())
        .post(`/integrations/gsc/connections/${connection.id}/refresh`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('status', 'connected');

      // Verify token was refreshed
      const updated = await gscConnectionRepo.findOne({
        where: { id: connection.id },
      });
      expect(updated.accessToken).not.toBe('expired_token');
      expect(updated.expiresAt.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('Connection Management', () => {
    it('should create a new GSC connection', async () => {
      const connectionDto = {
        siteUrl: 'https://example.com',
        accessToken: 'gsc_access_token_123',
        refreshToken: 'gsc_refresh_token_456',
      };

      const response = await request(app.getHttpServer())
        .post('/integrations/gsc/connections')
        .set('Authorization', authToken)
        .send(connectionDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.siteUrl).toBe(connectionDto.siteUrl);
      expect(response.body.status).toBe('connected');
      expect(response.body.tenantId).toBe(testTenant.id);
    });

    it('should list all GSC connections for tenant', async () => {
      // Create multiple connections
      await gscConnectionRepo.save([
        {
          tenantId: testTenant.id,
          userId: testUser.id,
          siteUrl: 'https://site1.com',
          accessToken: 'token1',
          refreshToken: 'refresh1',
          status: 'connected',
        },
        {
          tenantId: testTenant.id,
          userId: testUser.id,
          siteUrl: 'https://site2.com',
          accessToken: 'token2',
          refreshToken: 'refresh2',
          status: 'connected',
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/integrations/gsc/connections')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('siteUrl');
      expect(response.body[0]).not.toHaveProperty('accessToken'); // Sensitive data hidden
    });

    it('should get connection by ID', async () => {
      const connection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${connection.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(connection.id);
      expect(response.body.siteUrl).toBe('https://example.com');
    });

    it('should update connection configuration', async () => {
      const connection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      const response = await request(app.getHttpServer())
        .patch(`/integrations/gsc/connections/${connection.id}`)
        .set('Authorization', authToken)
        .send({ syncFrequency: 'daily' })
        .expect(200);

      expect(response.body.syncFrequency).toBe('daily');
    });

    it('should delete/disconnect GSC connection', async () => {
      const connection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      await request(app.getHttpServer())
        .delete(`/integrations/gsc/connections/${connection.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await gscConnectionRepo.findOne({
        where: { id: connection.id },
      });
      expect(deleted?.status).toBe('disconnected');
    });

    it('should prevent access to connections from different tenant', async () => {
      // Create another tenant
      const otherTenant = await tenantRepo.save({
        name: 'Other Company',
        slug: 'other-company',
      });

      const connection = await gscConnectionRepo.save({
        tenantId: otherTenant.id,
        userId: testUser.id,
        siteUrl: 'https://other.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${connection.id}`)
        .set('Authorization', authToken)
        .expect(403);
    });
  });

  describe('Sync Jobs', () => {
    let testConnection: GscConnection;

    beforeEach(async () => {
      testConnection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });
    });

    it('should create a sync job', async () => {
      const syncDto = {
        connectionId: testConnection.id,
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        dimensions: ['query', 'page'],
      };

      const response = await request(app.getHttpServer())
        .post('/integrations/gsc/sync')
        .set('Authorization', authToken)
        .send(syncDto)
        .expect(201);

      expect(response.body).toHaveProperty('jobId');
      expect(response.body.status).toBe('pending');

      // Verify job was created
      const job = await gscSyncJobRepo.findOne({
        where: { id: response.body.jobId },
      });
      expect(job).toBeDefined();
      expect(job.status).toBe('pending');
    });

    it('should track sync job progress', async () => {
      const job = await gscSyncJobRepo.save({
        connectionId: testConnection.id,
        tenantId: testTenant.id,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        status: 'running',
        progress: 0,
      });

      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/sync/${job.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(job.id);
      expect(response.body).toHaveProperty('progress');
      expect(response.body).toHaveProperty('status');
    });

    it('should list sync jobs for connection', async () => {
      await gscSyncJobRepo.save([
        {
          connectionId: testConnection.id,
          tenantId: testTenant.id,
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31'),
          status: 'completed',
          progress: 100,
        },
        {
          connectionId: testConnection.id,
          tenantId: testTenant.id,
          startDate: new Date('2024-02-01'),
          endDate: new Date('2024-02-28'),
          status: 'running',
          progress: 50,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${testConnection.id}/sync-jobs`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('status');
    });

    it('should cancel a running sync job', async () => {
      const job = await gscSyncJobRepo.save({
        connectionId: testConnection.id,
        tenantId: testTenant.id,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        status: 'running',
        progress: 25,
      });

      await request(app.getHttpServer())
        .post(`/integrations/gsc/sync/${job.id}/cancel`)
        .set('Authorization', authToken)
        .expect(200);

      const cancelled = await gscSyncJobRepo.findOne({
        where: { id: job.id },
      });
      expect(cancelled.status).toBe('cancelled');
    });
  });

  describe('Performance Data', () => {
    let testConnection: GscConnection;

    beforeEach(async () => {
      testConnection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      // Insert test data
      await gscDataRepo.save([
        {
          connectionId: testConnection.id,
          tenantId: testTenant.id,
          date: new Date('2024-01-15'),
          query: 'seo tools',
          page: 'https://example.com/tools',
          clicks: 150,
          impressions: 5000,
          ctr: 0.03,
          position: 5.2,
        },
        {
          connectionId: testConnection.id,
          tenantId: testTenant.id,
          date: new Date('2024-01-15'),
          query: 'seo platform',
          page: 'https://example.com/platform',
          clicks: 200,
          impressions: 8000,
          ctr: 0.025,
          position: 3.8,
        },
      ]);
    });

    it('should fetch performance metrics', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${testConnection.id}/performance`)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
        })
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('clicks');
      expect(response.body.data[0]).toHaveProperty('impressions');
    });

    it('should aggregate performance by query', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${testConnection.id}/performance/by-query`)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          limit: 10,
        })
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('query');
      expect(response.body[0]).toHaveProperty('totalClicks');
      expect(response.body[0]).toHaveProperty('totalImpressions');
    });

    it('should aggregate performance by page', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${testConnection.id}/performance/by-page`)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          limit: 10,
        })
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('page');
      expect(response.body[0]).toHaveProperty('totalClicks');
    });

    it('should filter by search appearance', async () => {
      const response = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${testConnection.id}/performance`)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          searchAppearance: 'featured_snippet',
        })
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('data');
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid connection ID', async () => {
      await request(app.getHttpServer())
        .get('/integrations/gsc/connections/invalid-uuid')
        .set('Authorization', authToken)
        .expect(400);
    });

    it('should handle missing authentication', async () => {
      await request(app.getHttpServer())
        .get('/integrations/gsc/connections')
        .expect(401);
    });

    it('should handle GSC API rate limits', async () => {
      const connection = await gscConnectionRepo.save({
        tenantId: testTenant.id,
        userId: testUser.id,
        siteUrl: 'https://example.com',
        accessToken: 'token',
        refreshToken: 'refresh',
        status: 'connected',
      });

      // Simulate rate limit by making many requests
      const requests = Array(10).fill(null).map(() =>
        request(app.getHttpServer())
          .post('/integrations/gsc/sync')
          .set('Authorization', authToken)
          .send({
            connectionId: connection.id,
            startDate: '2024-01-01',
            endDate: '2024-01-31',
          })
      );

      const responses = await Promise.all(requests);
      const rateLimited = responses.some(r => r.status === 429);
      expect(rateLimited).toBe(true);
    });
  });
});
