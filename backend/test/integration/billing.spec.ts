import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { BillingModule } from '../../src/modules/billing/billing.module';
import { Invoice } from '../../src/modules/billing/entities/invoice.entity';
import { Payment } from '../../src/modules/billing/entities/payment.entity';
import { PaymentMethod } from '../../src/modules/billing/entities/payment-method.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken } from '../helpers/test-helpers';

/**
 * Billing System Integration Tests
 * Tests invoicing, payments, Stripe integration, and refunds
 */
describe('Billing System (E2E)', () => {
  let app: INestApplication;
  let invoiceRepo: Repository<Invoice>;
  let paymentRepo: Repository<Payment>;
  let paymentMethodRepo: Repository<PaymentMethod>;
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
          Invoice,
          Payment,
          PaymentMethod,
          User,
          Tenant,
        ]),
        BillingModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    invoiceRepo = moduleFixture.get(getRepositoryToken(Invoice));
    paymentRepo = moduleFixture.get(getRepositoryToken(Payment));
    paymentMethodRepo = moduleFixture.get(getRepositoryToken(PaymentMethod));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await paymentRepo.query('DELETE FROM payments');
    await invoiceRepo.query('DELETE FROM invoices');
    await paymentMethodRepo.query('DELETE FROM payment_methods');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'professional',
      stripeCustomerId: 'cus_test123',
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

  describe('Invoice Management', () => {
    it('should generate a new invoice', async () => {
      const invoiceDto = {
        items: [
          {
            description: 'Professional Plan - Monthly',
            quantity: 1,
            unitPrice: 99.00,
          },
          {
            description: 'Additional User Seats',
            quantity: 5,
            unitPrice: 10.00,
          },
        ],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };

      const response = await request(app.getHttpServer())
        .post('/billing/invoices')
        .set('Authorization', authToken)
        .send(invoiceDto)
        .expect(201);

      expect(response.body).toHaveProperty('invoiceNumber');
      expect(response.body.total).toBe(149.00);
      expect(response.body.status).toBe('pending');
      expect(response.body.items).toHaveLength(2);
    });

    it('should list all invoices for tenant', async () => {
      await invoiceRepo.save([
        {
          tenantId: testTenant.id,
          invoiceNumber: 'INV-001',
          status: 'paid',
          subtotal: 99.00,
          tax: 9.90,
          total: 108.90,
          items: [],
        },
        {
          tenantId: testTenant.id,
          invoiceNumber: 'INV-002',
          status: 'pending',
          subtotal: 199.00,
          tax: 19.90,
          total: 218.90,
          items: [],
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/billing/invoices')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('invoiceNumber');
      expect(response.body[0]).toHaveProperty('status');
    });

    it('should get invoice by ID', async () => {
      const invoice = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-003',
        status: 'pending',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [
          {
            description: 'Test Item',
            quantity: 1,
            unitPrice: 99.00,
            total: 99.00,
          },
        ],
      });

      const response = await request(app.getHttpServer())
        .get(`/billing/invoices/${invoice.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(invoice.id);
      expect(response.body.invoiceNumber).toBe('INV-003');
    });

    it('should download invoice as PDF', async () => {
      const invoice = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-004',
        status: 'paid',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
      });

      const response = await request(app.getHttpServer())
        .get(`/billing/invoices/${invoice.id}/pdf`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.headers['content-type']).toBe('application/pdf');
      expect(response.body).toBeDefined();
    });

    it('should send invoice via email', async () => {
      const invoice = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-005',
        status: 'pending',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
      });

      const response = await request(app.getHttpServer())
        .post(`/billing/invoices/${invoice.id}/send`)
        .set('Authorization', authToken)
        .send({ email: 'customer@example.com' })
        .expect(200);

      expect(response.body).toHaveProperty('sent', true);
    });

    it('should void an invoice', async () => {
      const invoice = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-006',
        status: 'pending',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
      });

      await request(app.getHttpServer())
        .post(`/billing/invoices/${invoice.id}/void`)
        .set('Authorization', authToken)
        .expect(200);

      const voided = await invoiceRepo.findOne({
        where: { id: invoice.id },
      });
      expect(voided.status).toBe('voided');
    });
  });

  describe('Payment Processing', () => {
    let testInvoice: Invoice;

    beforeEach(async () => {
      testInvoice = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-PAY-001',
        status: 'pending',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
      });
    });

    it('should process payment with Stripe', async () => {
      const paymentDto = {
        invoiceId: testInvoice.id,
        amount: 108.90,
        paymentMethodId: 'pm_test_card',
      };

      const response = await request(app.getHttpServer())
        .post('/billing/payments')
        .set('Authorization', authToken)
        .send(paymentDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('succeeded');
      expect(response.body.amount).toBe(108.90);

      // Verify invoice is marked as paid
      const invoice = await invoiceRepo.findOne({
        where: { id: testInvoice.id },
      });
      expect(invoice.status).toBe('paid');
    });

    it('should handle payment failure', async () => {
      const paymentDto = {
        invoiceId: testInvoice.id,
        amount: 108.90,
        paymentMethodId: 'pm_card_declined',
      };

      const response = await request(app.getHttpServer())
        .post('/billing/payments')
        .set('Authorization', authToken)
        .send(paymentDto)
        .expect(402);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('declined');
    });

    it('should list payment history', async () => {
      await paymentRepo.save([
        {
          tenantId: testTenant.id,
          invoiceId: testInvoice.id,
          amount: 108.90,
          status: 'succeeded',
          stripePaymentIntentId: 'pi_test_1',
        },
        {
          tenantId: testTenant.id,
          invoiceId: testInvoice.id,
          amount: 50.00,
          status: 'succeeded',
          stripePaymentIntentId: 'pi_test_2',
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/billing/payments')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('amount');
      expect(response.body[0]).toHaveProperty('status');
    });

    it('should get payment by ID', async () => {
      const payment = await paymentRepo.save({
        tenantId: testTenant.id,
        invoiceId: testInvoice.id,
        amount: 108.90,
        status: 'succeeded',
        stripePaymentIntentId: 'pi_test_3',
      });

      const response = await request(app.getHttpServer())
        .get(`/billing/payments/${payment.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(payment.id);
      expect(response.body.amount).toBe(108.90);
    });
  });

  describe('Payment Methods', () => {
    it('should add a new payment method', async () => {
      const paymentMethodDto = {
        stripePaymentMethodId: 'pm_test_visa',
        type: 'card',
        last4: '4242',
        brand: 'visa',
        expiryMonth: 12,
        expiryYear: 2025,
      };

      const response = await request(app.getHttpServer())
        .post('/billing/payment-methods')
        .set('Authorization', authToken)
        .send(paymentMethodDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.last4).toBe('4242');
      expect(response.body.brand).toBe('visa');
    });

    it('should list all payment methods', async () => {
      await paymentMethodRepo.save([
        {
          tenantId: testTenant.id,
          stripePaymentMethodId: 'pm_1',
          type: 'card',
          last4: '4242',
          brand: 'visa',
          isDefault: true,
        },
        {
          tenantId: testTenant.id,
          stripePaymentMethodId: 'pm_2',
          type: 'card',
          last4: '5555',
          brand: 'mastercard',
          isDefault: false,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/billing/payment-methods')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].isDefault).toBe(true);
    });

    it('should set default payment method', async () => {
      const paymentMethod = await paymentMethodRepo.save({
        tenantId: testTenant.id,
        stripePaymentMethodId: 'pm_test',
        type: 'card',
        last4: '4242',
        brand: 'visa',
        isDefault: false,
      });

      await request(app.getHttpServer())
        .post(`/billing/payment-methods/${paymentMethod.id}/set-default`)
        .set('Authorization', authToken)
        .expect(200);

      const updated = await paymentMethodRepo.findOne({
        where: { id: paymentMethod.id },
      });
      expect(updated.isDefault).toBe(true);
    });

    it('should delete payment method', async () => {
      const paymentMethod = await paymentMethodRepo.save({
        tenantId: testTenant.id,
        stripePaymentMethodId: 'pm_test',
        type: 'card',
        last4: '4242',
        brand: 'visa',
        isDefault: false,
      });

      await request(app.getHttpServer())
        .delete(`/billing/payment-methods/${paymentMethod.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await paymentMethodRepo.findOne({
        where: { id: paymentMethod.id },
      });
      expect(deleted).toBeNull();
    });
  });

  describe('Refunds', () => {
    let testPayment: Payment;

    beforeEach(async () => {
      const invoice = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-REF-001',
        status: 'paid',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
      });

      testPayment = await paymentRepo.save({
        tenantId: testTenant.id,
        invoiceId: invoice.id,
        amount: 108.90,
        status: 'succeeded',
        stripePaymentIntentId: 'pi_test_refund',
      });
    });

    it('should process full refund', async () => {
      const response = await request(app.getHttpServer())
        .post(`/billing/payments/${testPayment.id}/refund`)
        .set('Authorization', authToken)
        .send({ amount: 108.90, reason: 'requested_by_customer' })
        .expect(200);

      expect(response.body).toHaveProperty('refundId');
      expect(response.body.status).toBe('refunded');

      const refunded = await paymentRepo.findOne({
        where: { id: testPayment.id },
      });
      expect(refunded.status).toBe('refunded');
    });

    it('should process partial refund', async () => {
      const response = await request(app.getHttpServer())
        .post(`/billing/payments/${testPayment.id}/refund`)
        .set('Authorization', authToken)
        .send({ amount: 50.00, reason: 'duplicate' })
        .expect(200);

      expect(response.body.status).toBe('partially_refunded');
      expect(response.body.refundedAmount).toBe(50.00);
    });

    it('should list refunds', async () => {
      await request(app.getHttpServer())
        .post(`/billing/payments/${testPayment.id}/refund`)
        .set('Authorization', authToken)
        .send({ amount: 108.90, reason: 'requested_by_customer' });

      const response = await request(app.getHttpServer())
        .get('/billing/refunds')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('amount');
      expect(response.body[0]).toHaveProperty('reason');
    });
  });

  describe('Cost Analytics', () => {
    beforeEach(async () => {
      const invoice1 = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-ANALYTICS-001',
        status: 'paid',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
        createdAt: new Date('2024-01-15'),
      });

      const invoice2 = await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-ANALYTICS-002',
        status: 'paid',
        subtotal: 199.00,
        tax: 19.90,
        total: 218.90,
        items: [],
        createdAt: new Date('2024-02-15'),
      });

      await paymentRepo.save([
        {
          tenantId: testTenant.id,
          invoiceId: invoice1.id,
          amount: 108.90,
          status: 'succeeded',
          stripePaymentIntentId: 'pi_analytics_1',
        },
        {
          tenantId: testTenant.id,
          invoiceId: invoice2.id,
          amount: 218.90,
          status: 'succeeded',
          stripePaymentIntentId: 'pi_analytics_2',
        },
      ]);
    });

    it('should get billing summary', async () => {
      const response = await request(app.getHttpServer())
        .get('/billing/analytics/summary')
        .set('Authorization', authToken)
        .query({
          startDate: '2024-01-01',
          endDate: '2024-12-31',
        })
        .expect(200);

      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('totalInvoices');
      expect(response.body).toHaveProperty('paidInvoices');
      expect(response.body.totalRevenue).toBeGreaterThan(0);
    });

    it('should get monthly revenue trends', async () => {
      const response = await request(app.getHttpServer())
        .get('/billing/analytics/revenue-trends')
        .set('Authorization', authToken)
        .query({ year: 2024 })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('month');
      expect(response.body[0]).toHaveProperty('revenue');
    });

    it('should get outstanding invoices', async () => {
      await invoiceRepo.save({
        tenantId: testTenant.id,
        invoiceNumber: 'INV-OUTSTANDING',
        status: 'pending',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: [],
      });

      const response = await request(app.getHttpServer())
        .get('/billing/analytics/outstanding')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('totalOutstanding');
      expect(response.body).toHaveProperty('invoices');
      expect(response.body.totalOutstanding).toBeGreaterThan(0);
    });
  });
});
