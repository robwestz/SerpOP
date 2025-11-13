import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { AdminModule } from '../../src/modules/admin/admin.module';
import { AuditLog } from '../../src/modules/admin/entities/audit-log.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken } from '../helpers/test-helpers';

/**
 * Admin Dashboard Integration Tests
 * Tests user management, tenant management, analytics, audit logs, and RBAC
 */
describe('Admin Dashboard (E2E)', () => {
  let app: INestApplication;
  let auditLogRepo: Repository<AuditLog>;
  let userRepo: Repository<User>;
  let tenantRepo: Repository<Tenant>;
  let adminUser: User;
  let testTenant: Tenant;
  let adminToken: string;
  let regularToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: './test/.env.test',
        }),
        TypeOrmModule.forRoot(getTestDatabaseConfig()),
        TypeOrmModule.forFeature([
          AuditLog,
          User,
          Tenant,
        ]),
        AdminModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    auditLogRepo = moduleFixture.get(getRepositoryToken(AuditLog));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await auditLogRepo.query('DELETE FROM audit_logs');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'enterprise',
    });

    // Create admin user
    adminUser = await userRepo.save({
      email: 'admin@example.com',
      firstName: 'Admin',
      lastName: 'User',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
      role: 'admin',
      isSystemAdmin: true,
    });

    // Create regular user for comparison
    const regularUser = await userRepo.save({
      email: 'user@example.com',
      firstName: 'Regular',
      lastName: 'User',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
      role: 'member',
    });

    adminToken = generateTestToken({
      sub: adminUser.id,
      email: adminUser.email,
      tenantId: testTenant.id,
      role: 'admin',
    });

    regularToken = generateTestToken({
      sub: regularUser.id,
      email: regularUser.email,
      tenantId: testTenant.id,
      role: 'member',
    });
  });

  describe('User Management', () => {
    it('should list all users with pagination', async () => {
      // Create additional users
      for (let i = 0; i < 15; i++) {
        await userRepo.save({
          email: `user${i}@example.com`,
          firstName: `User`,
          lastName: `${i}`,
          passwordHash: 'hashed_password',
          tenantId: testTenant.id,
        });
      }

      const response = await request(app.getHttpServer())
        .get('/admin/users')
        .set('Authorization', adminToken)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body.data.length).toBeLessThanOrEqual(10);
    });

    it('should search users by email or name', async () => {
      await userRepo.save({
        email: 'john.doe@example.com',
        firstName: 'John',
        lastName: 'Doe',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      const response = await request(app.getHttpServer())
        .get('/admin/users/search')
        .set('Authorization', adminToken)
        .query({ q: 'john' })
        .expect(200);

      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0].email).toContain('john');
    });

    it('should get user details with activity', async () => {
      const user = await userRepo.save({
        email: 'details@example.com',
        firstName: 'Details',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      const response = await request(app.getHttpServer())
        .get(`/admin/users/${user.id}`)
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body.id).toBe(user.id);
      expect(response.body).toHaveProperty('email');
      expect(response.body).toHaveProperty('activity');
    });

    it('should update user details', async () => {
      const user = await userRepo.save({
        email: 'update@example.com',
        firstName: 'Update',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      const response = await request(app.getHttpServer())
        .patch(`/admin/users/${user.id}`)
        .set('Authorization', adminToken)
        .send({
          firstName: 'Updated',
          role: 'manager',
        })
        .expect(200);

      expect(response.body.firstName).toBe('Updated');
      expect(response.body.role).toBe('manager');
    });

    it('should suspend user account', async () => {
      const user = await userRepo.save({
        email: 'suspend@example.com',
        firstName: 'Suspend',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      await request(app.getHttpServer())
        .post(`/admin/users/${user.id}/suspend`)
        .set('Authorization', adminToken)
        .send({ reason: 'Policy violation' })
        .expect(200);

      const suspended = await userRepo.findOne({
        where: { id: user.id },
      });
      expect(suspended.status).toBe('suspended');
    });

    it('should reactivate suspended user', async () => {
      const user = await userRepo.save({
        email: 'reactivate@example.com',
        firstName: 'Reactivate',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
        status: 'suspended',
      });

      await request(app.getHttpServer())
        .post(`/admin/users/${user.id}/reactivate`)
        .set('Authorization', adminToken)
        .expect(200);

      const reactivated = await userRepo.findOne({
        where: { id: user.id },
      });
      expect(reactivated.status).toBe('active');
    });

    it('should delete user account', async () => {
      const user = await userRepo.save({
        email: 'delete@example.com',
        firstName: 'Delete',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      await request(app.getHttpServer())
        .delete(`/admin/users/${user.id}`)
        .set('Authorization', adminToken)
        .expect(200);

      const deleted = await userRepo.findOne({
        where: { id: user.id },
      });
      expect(deleted).toBeNull();
    });

    it('should impersonate user', async () => {
      const user = await userRepo.save({
        email: 'impersonate@example.com',
        firstName: 'Impersonate',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      const response = await request(app.getHttpServer())
        .post(`/admin/users/${user.id}/impersonate`)
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body).toHaveProperty('impersonationToken');
      expect(response.body).toHaveProperty('userId', user.id);
    });

    it('should prevent regular users from accessing admin endpoints', async () => {
      await request(app.getHttpServer())
        .get('/admin/users')
        .set('Authorization', regularToken)
        .expect(403);
    });
  });

  describe('Tenant Management', () => {
    it('should list all tenants', async () => {
      // Create additional tenants
      for (let i = 0; i < 5; i++) {
        await tenantRepo.save({
          name: `Company ${i}`,
          slug: `company-${i}`,
          subscriptionTier: 'starter',
        });
      }

      const response = await request(app.getHttpServer())
        .get('/admin/tenants')
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body.length).toBeGreaterThan(5);
    });

    it('should get tenant details with stats', async () => {
      const response = await request(app.getHttpServer())
        .get(`/admin/tenants/${testTenant.id}`)
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body.id).toBe(testTenant.id);
      expect(response.body).toHaveProperty('stats');
      expect(response.body.stats).toHaveProperty('userCount');
      expect(response.body.stats).toHaveProperty('projectCount');
    });

    it('should update tenant settings', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/admin/tenants/${testTenant.id}`)
        .set('Authorization', adminToken)
        .send({
          subscriptionTier: 'enterprise',
          customLimits: {
            maxProjects: 100,
            maxUsers: 50,
          },
        })
        .expect(200);

      expect(response.body.subscriptionTier).toBe('enterprise');
      expect(response.body.customLimits.maxProjects).toBe(100);
    });

    it('should suspend tenant', async () => {
      const tenant = await tenantRepo.save({
        name: 'Suspend Tenant',
        slug: 'suspend-tenant',
        subscriptionTier: 'professional',
      });

      await request(app.getHttpServer())
        .post(`/admin/tenants/${tenant.id}/suspend`)
        .set('Authorization', adminToken)
        .send({ reason: 'Payment failed' })
        .expect(200);

      const suspended = await tenantRepo.findOne({
        where: { id: tenant.id },
      });
      expect(suspended.status).toBe('suspended');
    });

    it('should delete tenant', async () => {
      const tenant = await tenantRepo.save({
        name: 'Delete Tenant',
        slug: 'delete-tenant',
        subscriptionTier: 'starter',
      });

      await request(app.getHttpServer())
        .delete(`/admin/tenants/${tenant.id}`)
        .set('Authorization', adminToken)
        .send({ confirm: true })
        .expect(200);

      const deleted = await tenantRepo.findOne({
        where: { id: tenant.id },
      });
      expect(deleted).toBeNull();
    });
  });

  describe('Analytics & Reporting', () => {
    beforeEach(async () => {
      // Create sample data for analytics
      for (let i = 0; i < 10; i++) {
        const tenant = await tenantRepo.save({
          name: `Analytics Company ${i}`,
          slug: `analytics-company-${i}`,
          subscriptionTier: i % 3 === 0 ? 'starter' : i % 3 === 1 ? 'professional' : 'enterprise',
        });

        await userRepo.save({
          email: `analytics${i}@example.com`,
          firstName: `User`,
          lastName: `${i}`,
          passwordHash: 'hashed_password',
          tenantId: tenant.id,
        });
      }
    });

    it('should get platform overview stats', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/analytics/overview')
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body).toHaveProperty('totalUsers');
      expect(response.body).toHaveProperty('totalTenants');
      expect(response.body).toHaveProperty('activeSubscriptions');
      expect(response.body).toHaveProperty('totalRevenue');
    });

    it('should get user growth metrics', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/analytics/user-growth')
        .set('Authorization', adminToken)
        .query({ period: 'last_30_days' })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should get revenue analytics', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/analytics/revenue')
        .set('Authorization', adminToken)
        .query({ startDate: '2024-01-01', endDate: '2024-12-31' })
        .expect(200);

      expect(response.body).toHaveProperty('mrr');
      expect(response.body).toHaveProperty('arr');
      expect(response.body).toHaveProperty('growth');
    });

    it('should export analytics data as CSV', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/analytics/export')
        .set('Authorization', adminToken)
        .query({ format: 'csv', type: 'users' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
    });

    it('should export analytics data as Excel', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/analytics/export')
        .set('Authorization', adminToken)
        .query({ format: 'xlsx', type: 'revenue' })
        .expect(200);

      expect(response.headers['content-type']).toContain('spreadsheet');
    });
  });

  describe('Audit Logs', () => {
    beforeEach(async () => {
      // Create sample audit logs
      await auditLogRepo.save([
        {
          userId: adminUser.id,
          tenantId: testTenant.id,
          action: 'user.create',
          resourceType: 'user',
          resourceId: 'user-123',
          details: { email: 'newuser@example.com' },
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
        },
        {
          userId: adminUser.id,
          tenantId: testTenant.id,
          action: 'tenant.update',
          resourceType: 'tenant',
          resourceId: testTenant.id,
          details: { field: 'subscriptionTier', oldValue: 'starter', newValue: 'professional' },
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
        },
      ]);
    });

    it('should list all audit logs', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('action');
      expect(response.body.data[0]).toHaveProperty('timestamp');
    });

    it('should filter audit logs by action', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', adminToken)
        .query({ action: 'user.create' })
        .expect(200);

      expect(response.body.data.every(log => log.action === 'user.create')).toBe(true);
    });

    it('should filter audit logs by user', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', adminToken)
        .query({ userId: adminUser.id })
        .expect(200);

      expect(response.body.data.every(log => log.userId === adminUser.id)).toBe(true);
    });

    it('should filter audit logs by date range', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', adminToken)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-12-31',
        })
        .expect(200);

      expect(response.body).toHaveProperty('data');
    });

    it('should get audit log details', async () => {
      const log = await auditLogRepo.findOne({
        where: { action: 'user.create' },
      });

      const response = await request(app.getHttpServer())
        .get(`/admin/audit-logs/${log.id}`)
        .set('Authorization', adminToken)
        .expect(200);

      expect(response.body.id).toBe(log.id);
      expect(response.body).toHaveProperty('details');
      expect(response.body).toHaveProperty('ipAddress');
    });

    it('should export audit logs', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/audit-logs/export')
        .set('Authorization', adminToken)
        .query({ format: 'csv' })
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
    });
  });

  describe('RBAC Permissions', () => {
    it('should list all available permissions', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/permissions')
        .set('Authorization', adminToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(66); // As specified: 66 permissions
    });

    it('should assign permissions to user', async () => {
      const user = await userRepo.save({
        email: 'permissions@example.com',
        firstName: 'Permissions',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });

      const response = await request(app.getHttpServer())
        .post(`/admin/users/${user.id}/permissions`)
        .set('Authorization', adminToken)
        .send({
          permissions: ['users.read', 'users.create', 'projects.read'],
        })
        .expect(200);

      expect(response.body.permissions).toContain('users.read');
      expect(response.body.permissions).toContain('users.create');
    });

    it('should revoke permissions from user', async () => {
      const user = await userRepo.save({
        email: 'revoke@example.com',
        firstName: 'Revoke',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
        permissions: ['users.read', 'users.create', 'users.update'],
      });

      const response = await request(app.getHttpServer())
        .delete(`/admin/users/${user.id}/permissions`)
        .set('Authorization', adminToken)
        .send({
          permissions: ['users.update'],
        })
        .expect(200);

      expect(response.body.permissions).not.toContain('users.update');
      expect(response.body.permissions).toContain('users.read');
    });

    it('should check user permissions', async () => {
      const user = await userRepo.save({
        email: 'check@example.com',
        firstName: 'Check',
        lastName: 'User',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
        permissions: ['users.read', 'projects.read'],
      });

      const response = await request(app.getHttpServer())
        .post(`/admin/users/${user.id}/check-permission`)
        .set('Authorization', adminToken)
        .send({ permission: 'users.read' })
        .expect(200);

      expect(response.body.hasPermission).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid user ID', async () => {
      await request(app.getHttpServer())
        .get('/admin/users/invalid-uuid')
        .set('Authorization', adminToken)
        .expect(400);
    });

    it('should prevent non-admin access', async () => {
      await request(app.getHttpServer())
        .get('/admin/users')
        .set('Authorization', regularToken)
        .expect(403);
    });

    it('should handle missing authentication', async () => {
      await request(app.getHttpServer())
        .get('/admin/users')
        .expect(401);
    });
  });
});
