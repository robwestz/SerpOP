import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { SubscriptionModule } from '../../src/modules/subscription/subscription.module';
import { Subscription } from '../../src/modules/subscription/entities/subscription.entity';
import { UsageRecord } from '../../src/modules/subscription/entities/usage-record.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken } from '../helpers/test-helpers';

/**
 * Subscription System Integration Tests
 * Tests subscription lifecycle, usage tracking, analytics, and predictions
 */
describe('Subscription System (E2E)', () => {
  let app: INestApplication;
  let subscriptionRepo: Repository<Subscription>;
  let usageRecordRepo: Repository<UsageRecord>;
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
          Subscription,
          UsageRecord,
          User,
          Tenant,
        ]),
        SubscriptionModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    subscriptionRepo = moduleFixture.get(getRepositoryToken(Subscription));
    usageRecordRepo = moduleFixture.get(getRepositoryToken(UsageRecord));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await usageRecordRepo.query('DELETE FROM usage_records');
    await subscriptionRepo.query('DELETE FROM subscriptions');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'starter',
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

  describe('Subscription Lifecycle', () => {
    it('should create a new subscription', async () => {
      const subscriptionDto = {
        planId: 'professional',
        billingInterval: 'monthly',
        paymentMethodId: 'pm_test_card',
      };

      const response = await request(app.getHttpServer())
        .post('/subscriptions')
        .set('Authorization', authToken)
        .send(subscriptionDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.planId).toBe('professional');
      expect(response.body.status).toBe('active');
      expect(response.body).toHaveProperty('currentPeriodStart');
      expect(response.body).toHaveProperty('currentPeriodEnd');
    });

    it('should get current subscription', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'active',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app.getHttpServer())
        .get('/subscriptions/current')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(subscription.id);
      expect(response.body.planId).toBe('professional');
      expect(response.body.status).toBe('active');
    });

    it('should upgrade subscription with prorations', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'starter',
        status: 'active',
        billingInterval: 'monthly',
        amount: 49.00,
        currentPeriodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
        currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      });

      const response = await request(app.getHttpServer())
        .post('/subscriptions/upgrade')
        .set('Authorization', authToken)
        .send({ planId: 'professional' })
        .expect(200);

      expect(response.body.planId).toBe('professional');
      expect(response.body).toHaveProperty('proratedAmount');
      expect(response.body.proratedAmount).toBeGreaterThan(0);
      expect(response.body.proratedAmount).toBeLessThan(99.00); // Not full amount
    });

    it('should downgrade subscription', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'active',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app.getHttpServer())
        .post('/subscriptions/downgrade')
        .set('Authorization', authToken)
        .send({ planId: 'starter' })
        .expect(200);

      expect(response.body.planId).toBe('starter');
      expect(response.body.status).toBe('active');
      expect(response.body).toHaveProperty('downgradeEffectiveDate');
    });

    it('should cancel subscription', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'active',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app.getHttpServer())
        .post('/subscriptions/cancel')
        .set('Authorization', authToken)
        .send({ reason: 'Too expensive' })
        .expect(200);

      expect(response.body.status).toBe('cancelled');
      expect(response.body.cancelledAt).toBeDefined();
      expect(response.body.cancellationReason).toBe('Too expensive');
    });

    it('should reactivate cancelled subscription', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'cancelled',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        cancelledAt: new Date(),
      });

      const response = await request(app.getHttpServer())
        .post('/subscriptions/reactivate')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.status).toBe('active');
      expect(response.body.cancelledAt).toBeNull();
    });
  });

  describe('Trial Management', () => {
    it('should start a trial subscription', async () => {
      const response = await request(app.getHttpServer())
        .post('/subscriptions/trial')
        .set('Authorization', authToken)
        .send({ planId: 'professional', trialDays: 14 })
        .expect(201);

      expect(response.body.status).toBe('trial');
      expect(response.body.trialEndsAt).toBeDefined();
      expect(new Date(response.body.trialEndsAt).getTime()).toBeGreaterThan(Date.now());
    });

    it('should convert trial to paid subscription', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'trial',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app.getHttpServer())
        .post('/subscriptions/convert-trial')
        .set('Authorization', authToken)
        .send({ paymentMethodId: 'pm_test_card' })
        .expect(200);

      expect(response.body.status).toBe('active');
      expect(response.body.trialEndsAt).toBeNull();
    });

    it('should cancel trial before it ends', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'trial',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      });

      await request(app.getHttpServer())
        .post('/subscriptions/cancel')
        .set('Authorization', authToken)
        .expect(200);

      const cancelled = await subscriptionRepo.findOne({
        where: { id: subscription.id },
      });
      expect(cancelled.status).toBe('cancelled');
    });
  });

  describe('Usage Tracking', () => {
    let testSubscription: Subscription;

    beforeEach(async () => {
      testSubscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'active',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });
    });

    it('should record usage metrics', async () => {
      const usageDto = {
        metricName: 'api_calls',
        quantity: 150,
        timestamp: new Date().toISOString(),
      };

      const response = await request(app.getHttpServer())
        .post('/subscriptions/usage')
        .set('Authorization', authToken)
        .send(usageDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.metricName).toBe('api_calls');
      expect(response.body.quantity).toBe(150);
    });

    it('should get current usage for period', async () => {
      await usageRecordRepo.save([
        {
          subscriptionId: testSubscription.id,
          tenantId: testTenant.id,
          metricName: 'api_calls',
          quantity: 100,
          timestamp: new Date(),
        },
        {
          subscriptionId: testSubscription.id,
          tenantId: testTenant.id,
          metricName: 'api_calls',
          quantity: 200,
          timestamp: new Date(),
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/subscriptions/usage/current')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('api_calls');
      expect(response.body.api_calls.total).toBe(300);
      expect(response.body.api_calls).toHaveProperty('limit');
    });

    it('should calculate overage charges', async () => {
      // Exceed plan limits
      await usageRecordRepo.save(
        Array(150).fill(null).map(() => ({
          subscriptionId: testSubscription.id,
          tenantId: testTenant.id,
          metricName: 'api_calls',
          quantity: 100,
          timestamp: new Date(),
        }))
      );

      const response = await request(app.getHttpServer())
        .get('/subscriptions/usage/overage')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('hasOverage', true);
      expect(response.body).toHaveProperty('overageAmount');
      expect(response.body.overageAmount).toBeGreaterThan(0);
    });

    it('should get usage history', async () => {
      await usageRecordRepo.save([
        {
          subscriptionId: testSubscription.id,
          tenantId: testTenant.id,
          metricName: 'api_calls',
          quantity: 100,
          timestamp: new Date('2024-01-15'),
        },
        {
          subscriptionId: testSubscription.id,
          tenantId: testTenant.id,
          metricName: 'storage_gb',
          quantity: 25,
          timestamp: new Date('2024-01-15'),
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/subscriptions/usage/history')
        .set('Authorization', authToken)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });
  });

  describe('Usage Prediction', () => {
    let testSubscription: Subscription;

    beforeEach(async () => {
      testSubscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'active',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
        currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      });

      // Create usage trend (increasing over time)
      for (let i = 0; i < 15; i++) {
        await usageRecordRepo.save({
          subscriptionId: testSubscription.id,
          tenantId: testTenant.id,
          metricName: 'api_calls',
          quantity: 100 + i * 10, // Increasing usage
          timestamp: new Date(Date.now() - (15 - i) * 24 * 60 * 60 * 1000),
        });
      }
    });

    it('should predict end-of-period usage', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/usage/prediction')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('predictedUsage');
      expect(response.body.predictedUsage).toHaveProperty('api_calls');
      expect(response.body.predictedUsage.api_calls).toBeGreaterThan(0);
    });

    it('should warn about potential overages', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/usage/alerts')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('alerts');
      expect(Array.isArray(response.body.alerts)).toBe(true);
    });

    it('should recommend plan upgrade based on usage', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/recommendations')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('recommendedPlan');
      expect(response.body).toHaveProperty('reason');
    });
  });

  describe('Subscription Analytics', () => {
    beforeEach(async () => {
      // Create multiple subscriptions for analytics
      await subscriptionRepo.save([
        {
          tenantId: testTenant.id,
          planId: 'starter',
          status: 'active',
          billingInterval: 'monthly',
          amount: 49.00,
          currentPeriodStart: new Date('2024-01-01'),
          currentPeriodEnd: new Date('2024-01-31'),
        },
        {
          tenantId: testTenant.id,
          planId: 'professional',
          status: 'active',
          billingInterval: 'monthly',
          amount: 99.00,
          currentPeriodStart: new Date('2024-02-01'),
          currentPeriodEnd: new Date('2024-02-29'),
        },
        {
          tenantId: testTenant.id,
          planId: 'enterprise',
          status: 'cancelled',
          billingInterval: 'monthly',
          amount: 299.00,
          currentPeriodStart: new Date('2024-03-01'),
          currentPeriodEnd: new Date('2024-03-31'),
          cancelledAt: new Date('2024-03-15'),
        },
      ]);
    });

    it('should calculate MRR (Monthly Recurring Revenue)', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/analytics/mrr')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('currentMRR');
      expect(response.body.currentMRR).toBeGreaterThan(0);
    });

    it('should calculate churn rate', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/analytics/churn')
        .set('Authorization', authToken)
        .query({ period: 'monthly' })
        .expect(200);

      expect(response.body).toHaveProperty('churnRate');
      expect(response.body).toHaveProperty('cancelledSubscriptions');
    });

    it('should calculate LTV (Lifetime Value)', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/analytics/ltv')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('averageLTV');
      expect(response.body.averageLTV).toBeGreaterThan(0);
    });

    it('should get subscription distribution by plan', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/analytics/distribution')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('starter');
      expect(response.body).toHaveProperty('professional');
      expect(response.body).toHaveProperty('enterprise');
    });

    it('should get subscription history', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/history')
        .set('Authorization', authToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('planId');
      expect(response.body[0]).toHaveProperty('status');
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid plan upgrade', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'enterprise',
        status: 'active',
        billingInterval: 'monthly',
        amount: 299.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      await request(app.getHttpServer())
        .post('/subscriptions/upgrade')
        .set('Authorization', authToken)
        .send({ planId: 'enterprise' }) // Already on enterprise
        .expect(400);
    });

    it('should prevent cancellation of already cancelled subscription', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'professional',
        status: 'cancelled',
        billingInterval: 'monthly',
        amount: 99.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        cancelledAt: new Date(),
      });

      await request(app.getHttpServer())
        .post('/subscriptions/cancel')
        .set('Authorization', authToken)
        .expect(400);
    });

    it('should handle missing payment method on upgrade', async () => {
      const subscription = await subscriptionRepo.save({
        tenantId: testTenant.id,
        planId: 'starter',
        status: 'active',
        billingInterval: 'monthly',
        amount: 49.00,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      await request(app.getHttpServer())
        .post('/subscriptions/upgrade')
        .set('Authorization', authToken)
        .send({ planId: 'professional' }) // No payment method
        .expect(402);
    });
  });
});
