import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { WhiteLabelModule } from '../../src/modules/white-label/white-label.module';
import { WhiteLabelConfig } from '../../src/modules/white-label/entities/white-label-config.entity';
import { CustomDomain } from '../../src/modules/white-label/entities/custom-domain.entity';
import { EmailTemplate } from '../../src/modules/white-label/entities/email-template.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken } from '../helpers/test-helpers';

/**
 * White-Label Integration Tests
 * Tests branding, custom domains, DNS verification, and email templates
 */
describe('White-Label (E2E)', () => {
  let app: INestApplication;
  let whiteLabelRepo: Repository<WhiteLabelConfig>;
  let domainRepo: Repository<CustomDomain>;
  let emailTemplateRepo: Repository<EmailTemplate>;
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
          WhiteLabelConfig,
          CustomDomain,
          EmailTemplate,
          User,
          Tenant,
        ]),
        WhiteLabelModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    whiteLabelRepo = moduleFixture.get(getRepositoryToken(WhiteLabelConfig));
    domainRepo = moduleFixture.get(getRepositoryToken(CustomDomain));
    emailTemplateRepo = moduleFixture.get(getRepositoryToken(EmailTemplate));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await emailTemplateRepo.query('DELETE FROM email_templates');
    await domainRepo.query('DELETE FROM custom_domains');
    await whiteLabelRepo.query('DELETE FROM white_label_configs');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'enterprise', // White-label usually requires enterprise
    });

    // Create test user
    testUser = await userRepo.save({
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
      role: 'owner',
    });

    authToken = generateTestToken({
      sub: testUser.id,
      email: testUser.email,
      tenantId: testTenant.id,
      role: 'owner',
    });
  });

  describe('Branding Customization', () => {
    it('should create white-label configuration', async () => {
      const brandingDto = {
        companyName: 'Acme SEO',
        logo: 'https://cdn.example.com/logo.png',
        favicon: 'https://cdn.example.com/favicon.ico',
        primaryColor: '#0066CC',
        secondaryColor: '#FF6600',
        accentColor: '#00CC66',
        customCss: '.header { background: #0066CC; }',
      };

      const response = await request(app.getHttpServer())
        .post('/white-label/branding')
        .set('Authorization', authToken)
        .send(brandingDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.companyName).toBe('Acme SEO');
      expect(response.body.primaryColor).toBe('#0066CC');
    });

    it('should get current branding configuration', async () => {
      await whiteLabelRepo.save({
        tenantId: testTenant.id,
        companyName: 'Test SEO',
        logo: 'https://cdn.example.com/logo.png',
        primaryColor: '#0066CC',
      });

      const response = await request(app.getHttpServer())
        .get('/white-label/branding')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.companyName).toBe('Test SEO');
      expect(response.body.primaryColor).toBe('#0066CC');
    });

    it('should update branding configuration', async () => {
      const config = await whiteLabelRepo.save({
        tenantId: testTenant.id,
        companyName: 'Old Name',
        primaryColor: '#000000',
      });

      const response = await request(app.getHttpServer())
        .patch('/white-label/branding')
        .set('Authorization', authToken)
        .send({
          companyName: 'New Name',
          primaryColor: '#FFFFFF',
        })
        .expect(200);

      expect(response.body.companyName).toBe('New Name');
      expect(response.body.primaryColor).toBe('#FFFFFF');
    });

    it('should upload and set logo', async () => {
      const response = await request(app.getHttpServer())
        .post('/white-label/branding/logo')
        .set('Authorization', authToken)
        .attach('file', Buffer.from('fake-image-data'), 'logo.png')
        .expect(200);

      expect(response.body).toHaveProperty('logoUrl');
      expect(response.body.logoUrl).toContain('logo.png');
    });

    it('should upload and set favicon', async () => {
      const response = await request(app.getHttpServer())
        .post('/white-label/branding/favicon')
        .set('Authorization', authToken)
        .attach('file', Buffer.from('fake-favicon-data'), 'favicon.ico')
        .expect(200);

      expect(response.body).toHaveProperty('faviconUrl');
      expect(response.body.faviconUrl).toContain('favicon.ico');
    });

    it('should preview branding changes', async () => {
      const response = await request(app.getHttpServer())
        .post('/white-label/branding/preview')
        .set('Authorization', authToken)
        .send({
          companyName: 'Preview Company',
          primaryColor: '#FF0000',
        })
        .expect(200);

      expect(response.body).toHaveProperty('previewUrl');
    });
  });

  describe('Custom Domain Management', () => {
    it('should add custom domain', async () => {
      const domainDto = {
        domain: 'seo.acme.com',
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/white-label/domains')
        .set('Authorization', authToken)
        .send(domainDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.domain).toBe('seo.acme.com');
      expect(response.body.status).toBe('pending_verification');
      expect(response.body).toHaveProperty('verificationToken');
    });

    it('should list custom domains', async () => {
      await domainRepo.save([
        {
          tenantId: testTenant.id,
          domain: 'seo1.acme.com',
          status: 'verified',
          isActive: true,
        },
        {
          tenantId: testTenant.id,
          domain: 'seo2.acme.com',
          status: 'pending_verification',
          isActive: false,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/white-label/domains')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('domain');
      expect(response.body[0]).toHaveProperty('status');
    });

    it('should verify domain ownership via DNS', async () => {
      const domain = await domainRepo.save({
        tenantId: testTenant.id,
        domain: 'verify.acme.com',
        status: 'pending_verification',
        verificationToken: 'test-verification-token',
        isActive: false,
      });

      const response = await request(app.getHttpServer())
        .post(`/white-label/domains/${domain.id}/verify`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.status).toBe('verified');
      expect(response.body.verifiedAt).toBeDefined();
    });

    it('should get DNS configuration instructions', async () => {
      const domain = await domainRepo.save({
        tenantId: testTenant.id,
        domain: 'setup.acme.com',
        status: 'pending_verification',
        verificationToken: 'test-token',
        isActive: false,
      });

      const response = await request(app.getHttpServer())
        .get(`/white-label/domains/${domain.id}/dns-instructions`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('records');
      expect(Array.isArray(response.body.records)).toBe(true);
      expect(response.body.records[0]).toHaveProperty('type');
      expect(response.body.records[0]).toHaveProperty('name');
      expect(response.body.records[0]).toHaveProperty('value');
    });

    it('should set primary domain', async () => {
      const domain = await domainRepo.save({
        tenantId: testTenant.id,
        domain: 'primary.acme.com',
        status: 'verified',
        isActive: true,
        isPrimary: false,
      });

      await request(app.getHttpServer())
        .post(`/white-label/domains/${domain.id}/set-primary`)
        .set('Authorization', authToken)
        .expect(200);

      const updated = await domainRepo.findOne({
        where: { id: domain.id },
      });
      expect(updated.isPrimary).toBe(true);
    });

    it('should delete custom domain', async () => {
      const domain = await domainRepo.save({
        tenantId: testTenant.id,
        domain: 'delete.acme.com',
        status: 'verified',
        isActive: true,
      });

      await request(app.getHttpServer())
        .delete(`/white-label/domains/${domain.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await domainRepo.findOne({
        where: { id: domain.id },
      });
      expect(deleted).toBeNull();
    });
  });

  describe('Email Template Management', () => {
    it('should list available email templates', async () => {
      const response = await request(app.getHttpServer())
        .get('/white-label/email-templates')
        .set('Authorization', authToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should get email template by type', async () => {
      await emailTemplateRepo.save({
        tenantId: testTenant.id,
        type: 'welcome_email',
        subject: 'Welcome to {{companyName}}',
        htmlContent: '<h1>Welcome!</h1>',
        textContent: 'Welcome!',
      });

      const response = await request(app.getHttpServer())
        .get('/white-label/email-templates/welcome_email')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.type).toBe('welcome_email');
      expect(response.body.subject).toContain('{{companyName}}');
    });

    it('should customize email template', async () => {
      const templateDto = {
        type: 'password_reset',
        subject: 'Reset Your Password - {{companyName}}',
        htmlContent: '<h1>Password Reset</h1><p>Click here: {{resetLink}}</p>',
        textContent: 'Reset your password: {{resetLink}}',
      };

      const response = await request(app.getHttpServer())
        .put('/white-label/email-templates/password_reset')
        .set('Authorization', authToken)
        .send(templateDto)
        .expect(200);

      expect(response.body.type).toBe('password_reset');
      expect(response.body.subject).toContain('{{companyName}}');
    });

    it('should preview email template with variables', async () => {
      await emailTemplateRepo.save({
        tenantId: testTenant.id,
        type: 'welcome_email',
        subject: 'Welcome to {{companyName}}',
        htmlContent: '<h1>Welcome {{firstName}}!</h1>',
        textContent: 'Welcome {{firstName}}!',
      });

      const response = await request(app.getHttpServer())
        .post('/white-label/email-templates/welcome_email/preview')
        .set('Authorization', authToken)
        .send({
          variables: {
            companyName: 'Acme SEO',
            firstName: 'John',
          },
        })
        .expect(200);

      expect(response.body.subject).toBe('Welcome to Acme SEO');
      expect(response.body.htmlContent).toContain('Welcome John!');
    });

    it('should send test email', async () => {
      await emailTemplateRepo.save({
        tenantId: testTenant.id,
        type: 'welcome_email',
        subject: 'Welcome',
        htmlContent: '<h1>Welcome!</h1>',
        textContent: 'Welcome!',
      });

      const response = await request(app.getHttpServer())
        .post('/white-label/email-templates/welcome_email/send-test')
        .set('Authorization', authToken)
        .send({ recipientEmail: 'test@example.com' })
        .expect(200);

      expect(response.body).toHaveProperty('sent', true);
    });

    it('should reset template to default', async () => {
      const template = await emailTemplateRepo.save({
        tenantId: testTenant.id,
        type: 'welcome_email',
        subject: 'Custom Subject',
        htmlContent: '<h1>Custom</h1>',
        textContent: 'Custom',
      });

      await request(app.getHttpServer())
        .post(`/white-label/email-templates/${template.type}/reset`)
        .set('Authorization', authToken)
        .expect(200);

      const reset = await emailTemplateRepo.findOne({
        where: { id: template.id },
      });
      expect(reset.subject).not.toBe('Custom Subject');
    });
  });

  describe('Landing Page Management', () => {
    it('should customize landing page content', async () => {
      const landingPageDto = {
        heroTitle: 'Welcome to Acme SEO',
        heroSubtitle: 'The best SEO platform',
        ctaText: 'Get Started',
        features: [
          { title: 'Feature 1', description: 'Description 1' },
          { title: 'Feature 2', description: 'Description 2' },
        ],
      };

      const response = await request(app.getHttpServer())
        .put('/white-label/landing-page')
        .set('Authorization', authToken)
        .send(landingPageDto)
        .expect(200);

      expect(response.body.heroTitle).toBe('Welcome to Acme SEO');
      expect(response.body.features).toHaveLength(2);
    });

    it('should get landing page configuration', async () => {
      const config = await whiteLabelRepo.save({
        tenantId: testTenant.id,
        companyName: 'Test SEO',
        landingPageConfig: {
          heroTitle: 'Test Title',
          features: [],
        },
      });

      const response = await request(app.getHttpServer())
        .get('/white-label/landing-page')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('heroTitle', 'Test Title');
    });

    it('should preview landing page', async () => {
      const response = await request(app.getHttpServer())
        .post('/white-label/landing-page/preview')
        .set('Authorization', authToken)
        .send({
          heroTitle: 'Preview Title',
          features: [],
        })
        .expect(200);

      expect(response.body).toHaveProperty('previewUrl');
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid domain format', async () => {
      await request(app.getHttpServer())
        .post('/white-label/domains')
        .set('Authorization', authToken)
        .send({ domain: 'invalid domain with spaces' })
        .expect(400);
    });

    it('should prevent non-enterprise tenants from white-labeling', async () => {
      await tenantRepo.update(testTenant.id, { subscriptionTier: 'starter' });

      await request(app.getHttpServer())
        .post('/white-label/branding')
        .set('Authorization', authToken)
        .send({ companyName: 'Test' })
        .expect(403);
    });

    it('should handle missing authentication', async () => {
      await request(app.getHttpServer())
        .get('/white-label/branding')
        .expect(401);
    });
  });
});
