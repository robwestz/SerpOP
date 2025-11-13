import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import * as crypto from 'crypto';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { WebhooksModule } from '../../src/modules/integrations/webhooks/webhooks.module';
import { Webhook } from '../../src/modules/integrations/webhooks/entities/webhook.entity';
import { WebhookDelivery } from '../../src/modules/integrations/webhooks/entities/webhook-delivery.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken, waitFor } from '../helpers/test-helpers';

/**
 * Webhooks Integration Tests
 * Tests webhook creation, delivery, retry logic, signatures, and logs
 */
describe('Webhooks (E2E)', () => {
  let app: INestApplication;
  let webhookRepo: Repository<Webhook>;
  let deliveryRepo: Repository<WebhookDelivery>;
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
          Webhook,
          WebhookDelivery,
          User,
          Tenant,
        ]),
        WebhooksModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    webhookRepo = moduleFixture.get(getRepositoryToken(Webhook));
    deliveryRepo = moduleFixture.get(getRepositoryToken(WebhookDelivery));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await deliveryRepo.query('DELETE FROM webhook_deliveries');
    await webhookRepo.query('DELETE FROM webhooks');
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

  describe('Webhook Management', () => {
    it('should create a new webhook', async () => {
      const webhookDto = {
        url: 'https://example.com/webhook',
        events: ['project.created', 'keyword.rank_changed'],
        description: 'Test webhook',
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/webhooks')
        .set('Authorization', authToken)
        .send(webhookDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('secret');
      expect(response.body.url).toBe(webhookDto.url);
      expect(response.body.events).toEqual(webhookDto.events);
    });

    it('should list all webhooks', async () => {
      await webhookRepo.save([
        {
          tenantId: testTenant.id,
          url: 'https://example.com/webhook1',
          events: ['project.created'],
          secret: 'secret1',
          isActive: true,
        },
        {
          tenantId: testTenant.id,
          url: 'https://example.com/webhook2',
          events: ['keyword.rank_changed'],
          secret: 'secret2',
          isActive: true,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/webhooks')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).not.toHaveProperty('secret'); // Secret should be hidden
    });

    it('should get webhook by ID', async () => {
      const webhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['project.created'],
        secret: 'test_secret',
        isActive: true,
      });

      const response = await request(app.getHttpServer())
        .get(`/webhooks/${webhook.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(webhook.id);
      expect(response.body.url).toBe(webhook.url);
    });

    it('should update webhook', async () => {
      const webhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['project.created'],
        secret: 'test_secret',
        isActive: true,
      });

      const response = await request(app.getHttpServer())
        .patch(`/webhooks/${webhook.id}`)
        .set('Authorization', authToken)
        .send({
          events: ['project.created', 'project.updated'],
          isActive: false,
        })
        .expect(200);

      expect(response.body.events).toContain('project.updated');
      expect(response.body.isActive).toBe(false);
    });

    it('should delete webhook', async () => {
      const webhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['project.created'],
        secret: 'test_secret',
        isActive: true,
      });

      await request(app.getHttpServer())
        .delete(`/webhooks/${webhook.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await webhookRepo.findOne({
        where: { id: webhook.id },
      });
      expect(deleted).toBeNull();
    });

    it('should regenerate webhook secret', async () => {
      const webhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['project.created'],
        secret: 'old_secret',
        isActive: true,
      });

      const response = await request(app.getHttpServer())
        .post(`/webhooks/${webhook.id}/regenerate-secret`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.secret).toBeDefined();
      expect(response.body.secret).not.toBe('old_secret');
    });
  });

  describe('Webhook Delivery', () => {
    let testWebhook: Webhook;

    beforeEach(async () => {
      testWebhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['project.created', 'keyword.rank_changed'],
        secret: 'test_webhook_secret',
        isActive: true,
      });
    });

    it('should trigger webhook on event', async () => {
      const event = {
        type: 'project.created',
        data: {
          projectId: 'proj-123',
          name: 'New Project',
          createdAt: new Date().toISOString(),
        },
      };

      const response = await request(app.getHttpServer())
        .post('/webhooks/trigger')
        .set('Authorization', authToken)
        .send(event)
        .expect(202);

      expect(response.body).toHaveProperty('deliveryIds');
      expect(response.body.deliveryIds.length).toBeGreaterThan(0);

      // Wait for delivery
      await waitFor(async () => {
        const delivery = await deliveryRepo.findOne({
          where: { id: response.body.deliveryIds[0] },
        });
        return delivery?.status === 'delivered';
      }, 5000);
    });

    it('should include HMAC signature in webhook delivery', async () => {
      const event = {
        type: 'keyword.rank_changed',
        data: { keywordId: 'kw-456', rank: 5 },
      };

      const response = await request(app.getHttpServer())
        .post('/webhooks/trigger')
        .set('Authorization', authToken)
        .send(event)
        .expect(202);

      const delivery = await deliveryRepo.findOne({
        where: { id: response.body.deliveryIds[0] },
      });

      expect(delivery.signature).toBeDefined();

      // Verify signature
      const payload = JSON.stringify(event);
      const expectedSignature = crypto
        .createHmac('sha256', testWebhook.secret)
        .update(payload)
        .digest('hex');

      expect(delivery.signature).toBe(`sha256=${expectedSignature}`);
    });

    it('should not trigger inactive webhooks', async () => {
      await webhookRepo.update(testWebhook.id, { isActive: false });

      const event = {
        type: 'project.created',
        data: { projectId: 'proj-789' },
      };

      const response = await request(app.getHttpServer())
        .post('/webhooks/trigger')
        .set('Authorization', authToken)
        .send(event)
        .expect(202);

      expect(response.body.deliveryIds).toHaveLength(0);
    });

    it('should batch deliver multiple webhooks', async () => {
      // Create additional webhooks
      await webhookRepo.save([
        {
          tenantId: testTenant.id,
          url: 'https://example.com/webhook2',
          events: ['project.created'],
          secret: 'secret2',
          isActive: true,
        },
        {
          tenantId: testTenant.id,
          url: 'https://example.com/webhook3',
          events: ['project.created'],
          secret: 'secret3',
          isActive: true,
        },
      ]);

      const event = {
        type: 'project.created',
        data: { projectId: 'proj-batch' },
      };

      const response = await request(app.getHttpServer())
        .post('/webhooks/trigger')
        .set('Authorization', authToken)
        .send(event)
        .expect(202);

      expect(response.body.deliveryIds.length).toBe(3); // All 3 webhooks
    });
  });

  describe('Retry Logic', () => {
    let testWebhook: Webhook;

    beforeEach(async () => {
      testWebhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://failing-endpoint.example.com/webhook',
        events: ['test.event'],
        secret: 'test_secret',
        isActive: true,
        maxRetries: 3,
      });
    });

    it('should retry failed webhook deliveries', async () => {
      const delivery = await deliveryRepo.save({
        webhookId: testWebhook.id,
        tenantId: testTenant.id,
        eventType: 'test.event',
        payload: { test: 'data' },
        status: 'failed',
        attempts: 1,
        lastAttemptAt: new Date(),
      });

      await request(app.getHttpServer())
        .post(`/webhooks/deliveries/${delivery.id}/retry`)
        .set('Authorization', authToken)
        .expect(200);

      const retried = await deliveryRepo.findOne({
        where: { id: delivery.id },
      });
      expect(retried.attempts).toBe(2);
    });

    it('should respect max retry limit', async () => {
      const delivery = await deliveryRepo.save({
        webhookId: testWebhook.id,
        tenantId: testTenant.id,
        eventType: 'test.event',
        payload: { test: 'data' },
        status: 'failed',
        attempts: 3, // Already at max
        lastAttemptAt: new Date(),
      });

      await request(app.getHttpServer())
        .post(`/webhooks/deliveries/${delivery.id}/retry`)
        .set('Authorization', authToken)
        .expect(400);
    });

    it('should use exponential backoff for retries', async () => {
      const delivery = await deliveryRepo.save({
        webhookId: testWebhook.id,
        tenantId: testTenant.id,
        eventType: 'test.event',
        payload: { test: 'data' },
        status: 'pending',
        attempts: 0,
        nextRetryAt: new Date(Date.now() + 1000), // 1 second
      });

      const response = await request(app.getHttpServer())
        .get(`/webhooks/deliveries/${delivery.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.nextRetryAt).toBeDefined();
    });
  });

  describe('Delivery Logs', () => {
    let testWebhook: Webhook;

    beforeEach(async () => {
      testWebhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['test.event'],
        secret: 'test_secret',
        isActive: true,
      });

      // Create sample deliveries
      await deliveryRepo.save([
        {
          webhookId: testWebhook.id,
          tenantId: testTenant.id,
          eventType: 'test.event',
          payload: { test: 'data1' },
          status: 'delivered',
          attempts: 1,
          responseStatus: 200,
          responseBody: 'OK',
        },
        {
          webhookId: testWebhook.id,
          tenantId: testTenant.id,
          eventType: 'test.event',
          payload: { test: 'data2' },
          status: 'failed',
          attempts: 3,
          responseStatus: 500,
          responseBody: 'Internal Server Error',
        },
      ]);
    });

    it('should list delivery logs for webhook', async () => {
      const response = await request(app.getHttpServer())
        .get(`/webhooks/${testWebhook.id}/deliveries`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('status');
      expect(response.body[0]).toHaveProperty('attempts');
    });

    it('should filter deliveries by status', async () => {
      const response = await request(app.getHttpServer())
        .get(`/webhooks/${testWebhook.id}/deliveries`)
        .set('Authorization', authToken)
        .query({ status: 'delivered' })
        .expect(200);

      expect(response.body.every(d => d.status === 'delivered')).toBe(true);
    });

    it('should get delivery details', async () => {
      const delivery = await deliveryRepo.findOne({
        where: { status: 'delivered' },
      });

      const response = await request(app.getHttpServer())
        .get(`/webhooks/deliveries/${delivery.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(delivery.id);
      expect(response.body).toHaveProperty('payload');
      expect(response.body).toHaveProperty('responseBody');
    });

    it('should get delivery statistics', async () => {
      const response = await request(app.getHttpServer())
        .get(`/webhooks/${testWebhook.id}/stats`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('totalDeliveries');
      expect(response.body).toHaveProperty('successRate');
      expect(response.body).toHaveProperty('failureRate');
    });
  });

  describe('Webhook Validation', () => {
    it('should validate webhook URL', async () => {
      await request(app.getHttpServer())
        .post('/webhooks')
        .set('Authorization', authToken)
        .send({
          url: 'invalid-url',
          events: ['test.event'],
        })
        .expect(400);
    });

    it('should validate webhook events', async () => {
      await request(app.getHttpServer())
        .post('/webhooks')
        .set('Authorization', authToken)
        .send({
          url: 'https://example.com/webhook',
          events: ['invalid.event'],
        })
        .expect(400);
    });

    it('should test webhook endpoint', async () => {
      const webhook = await webhookRepo.save({
        tenantId: testTenant.id,
        url: 'https://example.com/webhook',
        events: ['test.event'],
        secret: 'test_secret',
        isActive: true,
      });

      const response = await request(app.getHttpServer())
        .post(`/webhooks/${webhook.id}/test`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('responseTime');
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid webhook ID', async () => {
      await request(app.getHttpServer())
        .get('/webhooks/invalid-uuid')
        .set('Authorization', authToken)
        .expect(400);
    });

    it('should handle missing authentication', async () => {
      await request(app.getHttpServer())
        .get('/webhooks')
        .expect(401);
    });

    it('should prevent access to webhooks from different tenant', async () => {
      const otherTenant = await tenantRepo.save({
        name: 'Other Company',
        slug: 'other-company',
      });

      const webhook = await webhookRepo.save({
        tenantId: otherTenant.id,
        url: 'https://example.com/webhook',
        events: ['test.event'],
        secret: 'secret',
        isActive: true,
      });

      await request(app.getHttpServer())
        .get(`/webhooks/${webhook.id}`)
        .set('Authorization', authToken)
        .expect(403);
    });
  });
});
