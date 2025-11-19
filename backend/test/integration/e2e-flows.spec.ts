import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { AppModule } from '../../src/app.module';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { Project } from '../../src/database/entities/project.entity';

/**
 * End-to-End Flow Integration Tests
 * Tests complete user journeys and multi-module integration flows
 */
describe('E2E Flows', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let tenantRepo: Repository<Tenant>;
  let projectRepo: Repository<Project>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: './test/.env.test',
        }),
        TypeOrmModule.forRoot(getTestDatabaseConfig()),
        AppModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));
    projectRepo = moduleFixture.get(getRepositoryToken(Project));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await projectRepo.query('DELETE FROM projects');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');
  });

  describe('Complete User Onboarding Journey', () => {
    it('should complete full onboarding flow: register -> verify -> subscribe -> create project', async () => {
      // Step 1: Register new user
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'SecurePass123!',
          firstName: 'John',
          lastName: 'Doe',
          tenantName: 'Acme Corp',
        })
        .expect(201);

      expect(registerResponse.body).toHaveProperty('accessToken');
      expect(registerResponse.body).toHaveProperty('user');
      expect(registerResponse.body).toHaveProperty('tenant');

      const { accessToken, user, tenant } = registerResponse.body;

      // Step 2: Verify email (simulated)
      await request(app.getHttpServer())
        .post('/auth/verify-email')
        .send({
          userId: user.id,
          token: 'verification_token',
        })
        .expect(200);

      // Step 3: Start trial subscription
      const subscriptionResponse = await request(app.getHttpServer())
        .post('/subscriptions/trial')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          planId: 'professional',
          trialDays: 14,
        })
        .expect(201);

      expect(subscriptionResponse.body.status).toBe('trial');

      // Step 4: Create first project
      const projectResponse = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'First Project',
          url: 'https://example.com',
          type: 'website',
        })
        .expect(201);

      expect(projectResponse.body).toHaveProperty('id');
      expect(projectResponse.body.name).toBe('First Project');

      // Step 5: Setup integrations
      const gscIntegrationResponse = await request(app.getHttpServer())
        .get('/integrations/gsc/oauth/authorize')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(gscIntegrationResponse.body).toHaveProperty('authUrl');

      // Verify all entities were created correctly
      const createdUser = await userRepo.findOne({ where: { id: user.id } });
      const createdTenant = await tenantRepo.findOne({ where: { id: tenant.id } });
      const createdProject = await projectRepo.findOne({ where: { name: 'First Project' } });

      expect(createdUser).toBeDefined();
      expect(createdTenant).toBeDefined();
      expect(createdProject).toBeDefined();
    });
  });

  describe('Multi-User Collaboration Flow', () => {
    it('should handle team collaboration: create team -> invite members -> assign permissions -> collaborate', async () => {
      // Setup: Create owner user
      const ownerRegister = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'owner@example.com',
          password: 'SecurePass123!',
          firstName: 'Owner',
          lastName: 'User',
          tenantName: 'Collaboration Corp',
        })
        .expect(201);

      const ownerToken = ownerRegister.body.accessToken;

      // Step 1: Create a team
      const teamResponse = await request(app.getHttpServer())
        .post('/collaboration/teams')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'SEO Team',
          description: 'Main SEO team',
        })
        .expect(201);

      const teamId = teamResponse.body.id;

      // Step 2: Invite team members
      const invitations = await Promise.all([
        request(app.getHttpServer())
          .post('/collaboration/invitations')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({
            email: 'member1@example.com',
            role: 'member',
            teamId,
          })
          .expect(201),
        request(app.getHttpServer())
          .post('/collaboration/invitations')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({
            email: 'member2@example.com',
            role: 'manager',
            teamId,
          })
          .expect(201),
      ]);

      expect(invitations).toHaveLength(2);

      // Step 3: Create a project
      const projectResponse = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Team Project',
          url: 'https://teamproject.com',
        })
        .expect(201);

      const projectId = projectResponse.body.id;

      // Step 4: Add comments to project
      const commentResponse = await request(app.getHttpServer())
        .post('/collaboration/comments')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          resourceType: 'project',
          resourceId: projectId,
          content: 'Let\'s get started on this project!',
        })
        .expect(201);

      expect(commentResponse.body).toHaveProperty('id');

      // Step 5: Check activity logs
      const activityResponse = await request(app.getHttpServer())
        .get('/collaboration/activity')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(activityResponse.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('Subscription Upgrade Flow', () => {
    it('should handle subscription lifecycle: trial -> upgrade -> usage -> billing', async () => {
      // Setup: Register user with trial
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'subscriber@example.com',
          password: 'SecurePass123!',
          firstName: 'Subscriber',
          lastName: 'User',
          tenantName: 'Subscription Test',
        })
        .expect(201);

      const token = registerResponse.body.accessToken;

      // Step 1: Start trial
      await request(app.getHttpServer())
        .post('/subscriptions/trial')
        .set('Authorization', `Bearer ${token}`)
        .send({
          planId: 'professional',
          trialDays: 14,
        })
        .expect(201);

      // Step 2: Add payment method
      const paymentMethodResponse = await request(app.getHttpServer())
        .post('/billing/payment-methods')
        .set('Authorization', `Bearer ${token}`)
        .send({
          stripePaymentMethodId: 'pm_test_card',
          type: 'card',
          last4: '4242',
          brand: 'visa',
        })
        .expect(201);

      expect(paymentMethodResponse.body).toHaveProperty('id');

      // Step 3: Convert trial to paid subscription
      const convertResponse = await request(app.getHttpServer())
        .post('/subscriptions/convert-trial')
        .set('Authorization', `Bearer ${token}`)
        .send({
          paymentMethodId: paymentMethodResponse.body.id,
        })
        .expect(200);

      expect(convertResponse.body.status).toBe('active');

      // Step 4: Record usage
      await request(app.getHttpServer())
        .post('/subscriptions/usage')
        .set('Authorization', `Bearer ${token}`)
        .send({
          metricName: 'api_calls',
          quantity: 500,
        })
        .expect(201);

      // Step 5: Check usage and predictions
      const usageResponse = await request(app.getHttpServer())
        .get('/subscriptions/usage/current')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(usageResponse.body).toHaveProperty('api_calls');

      // Step 6: Generate invoice
      const invoiceResponse = await request(app.getHttpServer())
        .post('/billing/invoices')
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: [
            {
              description: 'Professional Plan - Monthly',
              quantity: 1,
              unitPrice: 99.00,
            },
          ],
        })
        .expect(201);

      expect(invoiceResponse.body).toHaveProperty('invoiceNumber');
    });
  });

  describe('Admin Management Flow', () => {
    it('should handle admin operations: user management -> analytics -> audit', async () => {
      // Setup: Create admin user
      const tenantData = await tenantRepo.save({
        name: 'Admin Test Corp',
        slug: 'admin-test',
      });

      const adminUser = await userRepo.save({
        email: 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        passwordHash: 'hashed',
        tenantId: tenantData.id,
        role: 'admin',
        isSystemAdmin: true,
      });

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'AdminPass123!',
        })
        .expect(200);

      const adminToken = loginResponse.body.accessToken;

      // Step 1: List all users
      const usersResponse = await request(app.getHttpServer())
        .get('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(usersResponse.body).toHaveProperty('data');

      // Step 2: Suspend a user
      const regularUser = await userRepo.save({
        email: 'regular@example.com',
        firstName: 'Regular',
        lastName: 'User',
        passwordHash: 'hashed',
        tenantId: tenantData.id,
      });

      await request(app.getHttpServer())
        .post(`/admin/users/${regularUser.id}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Policy violation' })
        .expect(200);

      // Step 3: Get analytics overview
      const analyticsResponse = await request(app.getHttpServer())
        .get('/admin/analytics/overview')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(analyticsResponse.body).toHaveProperty('totalUsers');
      expect(analyticsResponse.body).toHaveProperty('totalTenants');

      // Step 4: Check audit logs
      const auditResponse = await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(auditResponse.body).toHaveProperty('data');
    });
  });

  describe('Integration Sync Flow', () => {
    it('should handle complete integration sync: connect -> sync -> analyze -> report', async () => {
      // Setup user
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'integration@example.com',
          password: 'SecurePass123!',
          firstName: 'Integration',
          lastName: 'User',
          tenantName: 'Integration Corp',
        })
        .expect(201);

      const token = registerResponse.body.accessToken;

      // Step 1: Connect GSC
      const gscConnectionResponse = await request(app.getHttpServer())
        .post('/integrations/gsc/connections')
        .set('Authorization', `Bearer ${token}`)
        .send({
          siteUrl: 'https://example.com',
          accessToken: 'gsc_token',
          refreshToken: 'gsc_refresh',
        })
        .expect(201);

      const gscConnectionId = gscConnectionResponse.body.id;

      // Step 2: Start sync job
      const syncResponse = await request(app.getHttpServer())
        .post('/integrations/gsc/sync')
        .set('Authorization', `Bearer ${token}`)
        .send({
          connectionId: gscConnectionId,
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          dimensions: ['query', 'page'],
        })
        .expect(201);

      expect(syncResponse.body).toHaveProperty('jobId');

      // Step 3: Check sync status
      const syncStatusResponse = await request(app.getHttpServer())
        .get(`/integrations/gsc/sync/${syncResponse.body.jobId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(syncStatusResponse.body).toHaveProperty('status');

      // Step 4: Fetch performance data
      const performanceResponse = await request(app.getHttpServer())
        .get(`/integrations/gsc/connections/${gscConnectionId}/performance`)
        .set('Authorization', `Bearer ${token}`)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
        })
        .expect(200);

      expect(performanceResponse.body).toHaveProperty('data');

      // Step 5: Connect GA4
      const ga4ConnectionResponse = await request(app.getHttpServer())
        .post('/integrations/ga4/connections')
        .set('Authorization', `Bearer ${token}`)
        .send({
          propertyId: 'properties/123456',
          accessToken: 'ga4_token',
          refreshToken: 'ga4_refresh',
        })
        .expect(201);

      expect(ga4ConnectionResponse.body).toHaveProperty('id');

      // Step 6: Generate combined report
      const reportResponse = await request(app.getHttpServer())
        .post(`/integrations/ga4/connections/${ga4ConnectionResponse.body.id}/reports`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          startDate: '2024-01-01',
          endDate: '2024-01-31',
          metrics: ['sessions', 'pageviews'],
          dimensions: ['date'],
        })
        .expect(201);

      expect(reportResponse.body).toHaveProperty('rows');
    });
  });

  describe('White-Label Customization Flow', () => {
    it('should handle white-label setup: branding -> domain -> email templates', async () => {
      // Setup enterprise user
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'enterprise@example.com',
          password: 'SecurePass123!',
          firstName: 'Enterprise',
          lastName: 'User',
          tenantName: 'Enterprise Corp',
        })
        .expect(201);

      const token = registerResponse.body.accessToken;
      const tenantId = registerResponse.body.tenant.id;

      // Upgrade to enterprise
      await tenantRepo.update(tenantId, { subscriptionTier: 'enterprise' });

      // Step 1: Configure branding
      const brandingResponse = await request(app.getHttpServer())
        .post('/white-label/branding')
        .set('Authorization', `Bearer ${token}`)
        .send({
          companyName: 'Custom SEO Platform',
          primaryColor: '#0066CC',
          logo: 'https://cdn.example.com/logo.png',
        })
        .expect(201);

      expect(brandingResponse.body.companyName).toBe('Custom SEO Platform');

      // Step 2: Add custom domain
      const domainResponse = await request(app.getHttpServer())
        .post('/white-label/domains')
        .set('Authorization', `Bearer ${token}`)
        .send({
          domain: 'seo.enterprise.com',
        })
        .expect(201);

      expect(domainResponse.body).toHaveProperty('verificationToken');

      // Step 3: Customize email template
      const emailTemplateResponse = await request(app.getHttpServer())
        .put('/white-label/email-templates/welcome_email')
        .set('Authorization', `Bearer ${token}`)
        .send({
          subject: 'Welcome to {{companyName}}',
          htmlContent: '<h1>Welcome to our platform!</h1>',
        })
        .expect(200);

      expect(emailTemplateResponse.body.subject).toContain('{{companyName}}');

      // Step 4: Preview branding
      const previewResponse = await request(app.getHttpServer())
        .post('/white-label/branding/preview')
        .set('Authorization', `Bearer ${token}`)
        .send({
          companyName: 'Custom SEO Platform',
          primaryColor: '#0066CC',
        })
        .expect(200);

      expect(previewResponse.body).toHaveProperty('previewUrl');
    });
  });

  describe('Webhook Integration Flow', () => {
    it('should handle webhook lifecycle: create -> trigger -> retry -> logs', async () => {
      // Setup
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'webhook@example.com',
          password: 'SecurePass123!',
          firstName: 'Webhook',
          lastName: 'User',
          tenantName: 'Webhook Corp',
        })
        .expect(201);

      const token = registerResponse.body.accessToken;

      // Step 1: Create webhook
      const webhookResponse = await request(app.getHttpServer())
        .post('/webhooks')
        .set('Authorization', `Bearer ${token}`)
        .send({
          url: 'https://example.com/webhook',
          events: ['project.created', 'keyword.rank_changed'],
        })
        .expect(201);

      const webhookId = webhookResponse.body.id;

      // Step 2: Trigger webhook
      const triggerResponse = await request(app.getHttpServer())
        .post('/webhooks/trigger')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'project.created',
          data: { projectId: 'proj-123', name: 'Test Project' },
        })
        .expect(202);

      expect(triggerResponse.body).toHaveProperty('deliveryIds');

      // Step 3: Check delivery logs
      const logsResponse = await request(app.getHttpServer())
        .get(`/webhooks/${webhookId}/deliveries`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(Array.isArray(logsResponse.body)).toBe(true);

      // Step 4: Get delivery statistics
      const statsResponse = await request(app.getHttpServer())
        .get(`/webhooks/${webhookId}/stats`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(statsResponse.body).toHaveProperty('totalDeliveries');
      expect(statsResponse.body).toHaveProperty('successRate');
    });
  });

  describe('Error Recovery Flow', () => {
    it('should handle errors gracefully and allow recovery', async () => {
      // Step 1: Attempt invalid registration
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          password: '123', // Too short
        })
        .expect(400);

      // Step 2: Register successfully
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'recovery@example.com',
          password: 'SecurePass123!',
          firstName: 'Recovery',
          lastName: 'User',
          tenantName: 'Recovery Corp',
        })
        .expect(201);

      const token = registerResponse.body.accessToken;

      // Step 3: Attempt invalid operation
      await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: '', // Invalid: empty name
          url: 'invalid-url',
        })
        .expect(400);

      // Step 4: Successful operation
      const projectResponse = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Valid Project',
          url: 'https://validproject.com',
        })
        .expect(201);

      expect(projectResponse.body).toHaveProperty('id');
    });
  });
});
