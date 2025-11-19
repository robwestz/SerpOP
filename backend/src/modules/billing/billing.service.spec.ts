import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BillingService } from './billing.service';
import { StripeIntegrationService } from './stripe-integration.service';
import { Invoice } from './entities/invoice.entity';
import { PaymentMethod } from './entities/payment-method.entity';
import { Subscription } from '../subscription/entities/subscription.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('BillingService', () => {
  let service: BillingService;
  let invoiceRepository: jest.Mocked<Repository<Invoice>>;
  let paymentMethodRepository: jest.Mocked<Repository<PaymentMethod>>;
  let subscriptionRepository: jest.Mocked<Repository<Subscription>>;
  let stripeIntegrationService: jest.Mocked<StripeIntegrationService>;
  let eventEmitter: jest.Mocked<EventEmitter2>;

  const mockInvoiceRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockPaymentMethodRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockSubscriptionRepository = {
    findOne: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  };

  const mockStripeIntegrationService = {
    createCustomer: jest.fn(),
    attachPaymentMethod: jest.fn(),
    setDefaultPaymentMethod: jest.fn(),
    detachPaymentMethod: jest.fn(),
    getInvoice: jest.fn(),
    payInvoice: jest.fn(),
    constructWebhookEvent: jest.fn(),
  };

  const mockEventEmitter = {
    emit: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: string) => {
      if (key === 'STRIPE_SECRET_KEY') return 'sk_test_mock';
      if (key === 'STRIPE_WEBHOOK_SECRET') return 'whsec_test_mock';
      return defaultValue;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        {
          provide: getRepositoryToken(Invoice),
          useValue: mockInvoiceRepository,
        },
        {
          provide: getRepositoryToken(PaymentMethod),
          useValue: mockPaymentMethodRepository,
        },
        {
          provide: getRepositoryToken(Subscription),
          useValue: mockSubscriptionRepository,
        },
        {
          provide: StripeIntegrationService,
          useValue: mockStripeIntegrationService,
        },
        {
          provide: EventEmitter2,
          useValue: mockEventEmitter,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<BillingService>(BillingService);
    invoiceRepository = module.get(getRepositoryToken(Invoice));
    paymentMethodRepository = module.get(getRepositoryToken(PaymentMethod));
    subscriptionRepository = module.get(getRepositoryToken(Subscription));
    stripeIntegrationService = module.get(StripeIntegrationService);
    eventEmitter = module.get(EventEmitter2);

    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCustomer', () => {
    it('should create a Stripe customer and update subscription', async () => {
      const tenantId = 'tenant-123';
      const email = 'test@example.com';
      const name = 'Test Company';

      const mockStripeCustomer = {
        id: 'cus_123',
        email,
        name,
      };

      mockStripeIntegrationService.createCustomer.mockResolvedValue(mockStripeCustomer as any);
      mockSubscriptionRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.createCustomer(tenantId, email, name);

      expect(mockStripeIntegrationService.createCustomer).toHaveBeenCalledWith({
        email,
        name,
        tenantId,
        metadata: {
          platform: 'seo-intelligence',
        },
      });

      expect(mockSubscriptionRepository.update).toHaveBeenCalledWith(
        { tenantId },
        { stripeCustomerId: 'cus_123' }
      );
    });

    it('should throw error if customer creation fails', async () => {
      mockStripeIntegrationService.createCustomer.mockRejectedValue(
        new Error('Stripe API error')
      );

      await expect(
        service.createCustomer('tenant-123', 'test@example.com', 'Test')
      ).rejects.toThrow('Customer creation failed: Stripe API error');
    });
  });

  describe('addPaymentMethod', () => {
    it('should add payment method with real Stripe data', async () => {
      const tenantId = 'tenant-123';
      const createDto = {
        stripePaymentMethodId: 'pm_123',
        isDefault: true,
      };

      const mockSubscription = {
        tenantId,
        stripeCustomerId: 'cus_123',
      };

      const mockStripePaymentMethod = {
        id: 'pm_123',
        type: 'card',
        card: {
          brand: 'visa',
          last4: '4242',
          exp_month: 12,
          exp_year: 2025,
        },
      };

      const mockSavedPaymentMethod = {
        id: 'pm-uuid',
        tenantId,
        stripePaymentMethodId: 'pm_123',
        type: 'card',
        isDefault: true,
        cardBrand: 'visa',
        cardLast4: '4242',
        cardExpMonth: 12,
        cardExpYear: 2025,
      };

      mockSubscriptionRepository.findOne.mockResolvedValue(mockSubscription as any);
      mockStripeIntegrationService.attachPaymentMethod.mockResolvedValue(mockStripePaymentMethod as any);
      mockPaymentMethodRepository.update.mockResolvedValue({ affected: 1 } as any);
      mockPaymentMethodRepository.create.mockReturnValue(mockSavedPaymentMethod as any);
      mockPaymentMethodRepository.save.mockResolvedValue(mockSavedPaymentMethod as any);

      const result = await service.addPaymentMethod(tenantId, createDto);

      expect(mockStripeIntegrationService.attachPaymentMethod).toHaveBeenCalledWith(
        'pm_123',
        'cus_123'
      );
      expect(mockStripeIntegrationService.setDefaultPaymentMethod).toHaveBeenCalledWith(
        'cus_123',
        'pm_123'
      );
      expect(result.cardBrand).toBe('visa');
      expect(result.cardLast4).toBe('4242');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('payment_method.added', {
        paymentMethod: mockSavedPaymentMethod,
        tenantId,
      });
    });

    it('should throw error if subscription not found', async () => {
      mockSubscriptionRepository.findOne.mockResolvedValue(null);

      await expect(
        service.addPaymentMethod('tenant-123', { stripePaymentMethodId: 'pm_123' })
      ).rejects.toThrow('Stripe customer not found for tenant');
    });
  });

  describe('deletePaymentMethod', () => {
    it('should delete payment method from Stripe and mark as deleted', async () => {
      const tenantId = 'tenant-123';
      const paymentMethodId = 'pm-uuid';

      const mockPaymentMethod = {
        id: paymentMethodId,
        tenantId,
        stripePaymentMethodId: 'pm_123',
        deletedAt: null,
      };

      mockPaymentMethodRepository.findOne.mockResolvedValue(mockPaymentMethod as any);
      mockStripeIntegrationService.detachPaymentMethod.mockResolvedValue({} as any);
      mockPaymentMethodRepository.save.mockResolvedValue({
        ...mockPaymentMethod,
        deletedAt: new Date(),
      } as any);

      await service.deletePaymentMethod(tenantId, paymentMethodId);

      expect(mockStripeIntegrationService.detachPaymentMethod).toHaveBeenCalledWith('pm_123');
      expect(mockPaymentMethodRepository.save).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('payment_method.deleted', {
        paymentMethodId,
        tenantId,
      });
    });

    it('should throw NotFoundException if payment method not found', async () => {
      mockPaymentMethodRepository.findOne.mockResolvedValue(null);

      await expect(
        service.deletePaymentMethod('tenant-123', 'pm-uuid')
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('retryFailedPayment', () => {
    it('should successfully retry payment on first attempt', async () => {
      const invoiceId = 'inv_123';
      const mockInvoice = {
        id: invoiceId,
        status: 'open',
      };

      mockStripeIntegrationService.getInvoice.mockResolvedValue(mockInvoice as any);
      mockStripeIntegrationService.payInvoice.mockResolvedValue({} as any);

      await service.retryFailedPayment(invoiceId);

      expect(mockStripeIntegrationService.getInvoice).toHaveBeenCalledWith(invoiceId);
      expect(mockStripeIntegrationService.payInvoice).toHaveBeenCalledWith(invoiceId);
      expect(mockStripeIntegrationService.payInvoice).toHaveBeenCalledTimes(1);
    });

    it('should retry payment up to 3 times before failing', async () => {
      const invoiceId = 'inv_123';
      const mockInvoice = {
        id: invoiceId,
        status: 'open',
      };

      mockStripeIntegrationService.getInvoice.mockResolvedValue(mockInvoice as any);
      mockStripeIntegrationService.payInvoice.mockRejectedValue(
        new Error('Payment failed')
      );

      await expect(service.retryFailedPayment(invoiceId)).rejects.toThrow(
        'Payment failed after 3 retries'
      );

      expect(mockStripeIntegrationService.payInvoice).toHaveBeenCalledTimes(3);
    }, 10000);

    it('should succeed on second retry attempt', async () => {
      const invoiceId = 'inv_123';
      const mockInvoice = {
        id: invoiceId,
        status: 'open',
      };

      mockStripeIntegrationService.getInvoice.mockResolvedValue(mockInvoice as any);
      mockStripeIntegrationService.payInvoice
        .mockRejectedValueOnce(new Error('Payment failed'))
        .mockResolvedValueOnce({} as any);

      await service.retryFailedPayment(invoiceId);

      expect(mockStripeIntegrationService.payInvoice).toHaveBeenCalledTimes(2);
    }, 10000);

    it('should throw error if invoice is not in open state', async () => {
      const invoiceId = 'inv_123';
      const mockInvoice = {
        id: invoiceId,
        status: 'paid',
      };

      mockStripeIntegrationService.getInvoice.mockResolvedValue(mockInvoice as any);

      await expect(service.retryFailedPayment(invoiceId)).rejects.toThrow(
        `Invoice ${invoiceId} is not in open state`
      );
    });
  });

  describe('getPaymentMethods', () => {
    it('should return payment methods for tenant', async () => {
      const tenantId = 'tenant-123';
      const mockPaymentMethods = [
        {
          id: 'pm-1',
          tenantId,
          isDefault: true,
          cardBrand: 'visa',
          cardLast4: '4242',
        },
        {
          id: 'pm-2',
          tenantId,
          isDefault: false,
          cardBrand: 'mastercard',
          cardLast4: '5555',
        },
      ];

      mockPaymentMethodRepository.find.mockResolvedValue(mockPaymentMethods as any);

      const result = await service.getPaymentMethods(tenantId);

      expect(result).toEqual(mockPaymentMethods);
      expect(mockPaymentMethodRepository.find).toHaveBeenCalledWith({
        where: { tenantId, deletedAt: null },
        order: { isDefault: 'DESC', createdAt: 'DESC' },
      });
    });
  });

  describe('createInvoice', () => {
    it('should create invoice with generated invoice number', async () => {
      const tenantId = 'tenant-123';
      const subscriptionId = 'sub_123';
      const amount = 99.99;
      const description = 'Monthly subscription';

      const mockInvoice = {
        id: 'inv-uuid',
        tenantId,
        subscriptionId,
        invoiceNumber: expect.stringMatching(/^INV-\d{6}-\d{4}$/),
        amountDue: amount,
        description,
      };

      mockInvoiceRepository.create.mockReturnValue(mockInvoice as any);
      mockInvoiceRepository.save.mockResolvedValue(mockInvoice as any);

      const result = await service.createInvoice(tenantId, subscriptionId, amount, description);

      expect(result.invoiceNumber).toMatch(/^INV-\d{6}-\d{4}$/);
      expect(result.amountDue).toBe(amount);
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('invoice.created', {
        invoice: mockInvoice,
        tenantId,
      });
    });
  });

  describe('calculateProration', () => {
    it('should calculate prorated amount correctly', async () => {
      const tenantId = 'tenant-123';
      const newPlanPrice = 100;
      const currentPeriodEnd = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000); // 15 days

      const result = await service.calculateProration(tenantId, newPlanPrice, currentPeriodEnd);

      // Should be approximately 50 (half of the month remaining)
      expect(result).toBeGreaterThan(45);
      expect(result).toBeLessThan(55);
    });

    it('should return 0 if period has ended', async () => {
      const tenantId = 'tenant-123';
      const newPlanPrice = 100;
      const currentPeriodEnd = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000); // Yesterday

      const result = await service.calculateProration(tenantId, newPlanPrice, currentPeriodEnd);

      expect(result).toBe(0);
    });
  });
});
