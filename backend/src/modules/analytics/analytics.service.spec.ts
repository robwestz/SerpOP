import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AnalyticsService } from './analytics.service';
import { Tenant } from '../tenant/entities/tenant.entity';
import { User } from '../user/entities/user.entity';
import { Subscription } from '../subscription/entities/subscription.entity';
import { UsageEvent } from '../usage/entities/usage-event.entity';
import { Invoice } from '../billing/entities/invoice.entity';
import { UsageTrackingService } from '../usage/usage-tracking.service';
import { subDays, subMonths } from 'date-fns';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let tenantRepository: jest.Mocked<Repository<Tenant>>;
  let userRepository: any;
  let subscriptionRepository: any;
  let usageEventRepository: any;
  let invoiceRepository: any;
  let usageTrackingService: jest.Mocked<UsageTrackingService>;

  const mockTenantRepository = {
    count: jest.fn(),
  };

  const createMockQueryBuilder = () => {
    const queryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      getCount: jest.fn(),
      getRawOne: jest.fn(),
      getRawMany: jest.fn(),
      getOne: jest.fn(),
      getMany: jest.fn(),
    };
    return queryBuilder;
  };

  const mockUserRepository = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
  };

  const mockSubscriptionRepository = {
    count: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
  };

  const mockUsageEventRepository = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
  };

  const mockInvoiceRepository = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
  };

  const mockUsageTrackingService = {
    getCurrentUsage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getRepositoryToken(Tenant),
          useValue: mockTenantRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Subscription),
          useValue: mockSubscriptionRepository,
        },
        {
          provide: getRepositoryToken(UsageEvent),
          useValue: mockUsageEventRepository,
        },
        {
          provide: getRepositoryToken(Invoice),
          useValue: mockInvoiceRepository,
        },
        {
          provide: UsageTrackingService,
          useValue: mockUsageTrackingService,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
    tenantRepository = module.get(getRepositoryToken(Tenant));
    userRepository = module.get(getRepositoryToken(User));
    subscriptionRepository = module.get(getRepositoryToken(Subscription));
    usageEventRepository = module.get(getRepositoryToken(UsageEvent));
    invoiceRepository = module.get(getRepositoryToken(Invoice));
    usageTrackingService = module.get(UsageTrackingService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateCAC', () => {
    it('should calculate CAC with real data', async () => {
      const tenantId = 'tenant-123';
      const months = 12;

      // Mock marketing spend query
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawOne.mockResolvedValue({ total: '1000' });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      // Mock new customers count
      mockSubscriptionRepository.count.mockResolvedValue(10);

      const result = await service.calculateCAC(tenantId, months);

      expect(result).toBe(100); // 1000 / 10 = 100
      expect(mockInvoiceRepository.createQueryBuilder).toHaveBeenCalledWith('invoice');
      expect(mockSubscriptionRepository.count).toHaveBeenCalled();
    });

    it('should return 0 if no new customers', async () => {
      const tenantId = 'tenant-123';
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawOne.mockResolvedValue({ total: '1000' });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(queryBuilder);
      mockSubscriptionRepository.count.mockResolvedValue(0);

      const result = await service.calculateCAC(tenantId, 12);

      expect(result).toBe(0);
    });

    it('should return 0 if no marketing spend', async () => {
      const tenantId = 'tenant-123';
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawOne.mockResolvedValue({ total: null });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(queryBuilder);
      mockSubscriptionRepository.count.mockResolvedValue(10);

      const result = await service.calculateCAC(tenantId, 12);

      expect(result).toBe(0);
    });

    it('should handle errors gracefully', async () => {
      const tenantId = 'tenant-123';
      mockInvoiceRepository.createQueryBuilder.mockImplementation(() => {
        throw new Error('Database error');
      });

      const result = await service.calculateCAC(tenantId, 12);

      expect(result).toBe(0);
    });

    it('should round to 2 decimal places', async () => {
      const tenantId = 'tenant-123';
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawOne.mockResolvedValue({ total: '1000' });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(queryBuilder);
      mockSubscriptionRepository.count.mockResolvedValue(3);

      const result = await service.calculateCAC(tenantId, 12);

      expect(result).toBe(333.33); // 1000 / 3 = 333.333...
    });
  });

  describe('getTenantAnalytics', () => {
    it('should calculate comprehensive tenant analytics', async () => {
      const tenantId = 'tenant-123';
      const startDate = subMonths(new Date(), 1);
      const endDate = new Date();

      // Mock metrics
      mockUserRepository.count.mockResolvedValue(10);
      mockUsageTrackingService.getCurrentUsage.mockResolvedValue({
        api_call: 1000,
        crawl_page: 500,
      });

      const invoiceQueryBuilder = createMockQueryBuilder();
      invoiceQueryBuilder.getRawOne.mockResolvedValue({ total: '500' });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(invoiceQueryBuilder);

      mockSubscriptionRepository.findOne.mockResolvedValue({
        priceAmount: 99.99,
      });

      // Mock growth calculations
      const userQueryBuilder = createMockQueryBuilder();
      userQueryBuilder.getCount.mockResolvedValue(2);
      mockUserRepository.createQueryBuilder.mockReturnValue(userQueryBuilder);

      // Mock engagement
      mockUsageEventRepository.createQueryBuilder.mockReturnValue(createMockQueryBuilder());

      const result = await service.getTenantAnalytics(tenantId, startDate, endDate);

      expect(result).toHaveProperty('tenantId', tenantId);
      expect(result).toHaveProperty('metrics');
      expect(result).toHaveProperty('growth');
      expect(result).toHaveProperty('engagement');
      expect(result).toHaveProperty('health');
      expect(result.period.start).toEqual(startDate);
      expect(result.period.end).toEqual(endDate);
    });
  });

  describe('calculateChurnRisk', () => {
    it('should calculate churn risk with multiple factors', async () => {
      const tenantId = 'tenant-123';

      // Mock usage decline
      mockUsageEventRepository.count
        .mockResolvedValueOnce(50) // this month
        .mockResolvedValueOnce(100); // last month

      // Mock engagement drop
      mockUserRepository.count.mockResolvedValue(0);

      // Mock payment issues
      mockInvoiceRepository.count.mockResolvedValue(0);

      const result = await service.calculateChurnRisk(tenantId);

      expect(result).toHaveProperty('tenantId', tenantId);
      expect(result).toHaveProperty('riskScore');
      expect(result).toHaveProperty('riskLevel');
      expect(result).toHaveProperty('factors');
      expect(result).toHaveProperty('predictions');
      expect(result).toHaveProperty('recommendations');
      expect(result.riskScore).toBeGreaterThanOrEqual(0);
      expect(result.riskScore).toBeLessThanOrEqual(100);
    });

    it('should classify risk levels correctly', async () => {
      const tenantId = 'tenant-123';

      mockUsageEventRepository.count
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(100);
      mockInvoiceRepository.count.mockResolvedValue(5);
      mockUserRepository.count.mockResolvedValue(0);

      const result = await service.calculateChurnRisk(tenantId);

      expect(['low', 'medium', 'high', 'critical']).toContain(result.riskLevel);
    });

    it('should provide relevant recommendations for high risk', async () => {
      const tenantId = 'tenant-123';

      // Set up high risk scenario
      mockUsageEventRepository.count
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(100);
      mockInvoiceRepository.count.mockResolvedValue(5);
      mockUserRepository.count.mockResolvedValue(0);

      const result = await service.calculateChurnRisk(tenantId);

      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.predictions.churnProbability).toBeGreaterThanOrEqual(0);
      expect(result.predictions.churnProbability).toBeLessThanOrEqual(1);
    });
  });

  describe('calculateLTV', () => {
    it('should calculate lifetime value from paid invoices', async () => {
      const tenantId = 'tenant-123';
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawOne.mockResolvedValue({ total: '1500.50' });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      const result = await service.calculateLTV(tenantId);

      expect(result).toBe(1500.5);
    });

    it('should return 0 if no paid invoices', async () => {
      const tenantId = 'tenant-123';
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawOne.mockResolvedValue({ total: null });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      const result = await service.calculateLTV(tenantId);

      expect(result).toBe(0);
    });
  });

  describe('getProductUsageAnalytics', () => {
    it('should return feature usage analytics', async () => {
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawMany.mockResolvedValue([
        { feature: 'keyword_research', users: '10', usage: '100' },
        { feature: 'rank_tracking', users: '8', usage: '80' },
      ]);
      mockUsageEventRepository.createQueryBuilder.mockReturnValue(queryBuilder);
      mockTenantRepository.count.mockResolvedValue(20);

      const result = await service.getProductUsageAnalytics(30);

      expect(result).toHaveProperty('features');
      expect(result.features.length).toBe(2);
      expect(result.features[0].name).toBe('keyword_research');
      expect(result.features[0].users).toBe(10);
      expect(result.features[0].adoptionRate).toBe(50); // 10/20 * 100
    });

    it('should handle no usage data', async () => {
      const queryBuilder = createMockQueryBuilder();
      queryBuilder.getRawMany.mockResolvedValue([]);
      mockUsageEventRepository.createQueryBuilder.mockReturnValue(queryBuilder);
      mockTenantRepository.count.mockResolvedValue(0);

      const result = await service.getProductUsageAnalytics(30);

      expect(result.features).toEqual([]);
    });
  });

  describe('Growth Metrics', () => {
    it('should calculate positive growth', async () => {
      const tenantId = 'tenant-123';
      const startDate = subMonths(new Date(), 1);
      const endDate = new Date();

      // Setup mocks for current month
      const currentUserQB = createMockQueryBuilder();
      currentUserQB.getCount.mockResolvedValue(20);

      const currentRevenueQB = createMockQueryBuilder();
      currentRevenueQB.getRawOne.mockResolvedValue({ total: '2000' });

      // Setup mocks for previous month (return lower values)
      const prevUserQB = createMockQueryBuilder();
      prevUserQB.getCount.mockResolvedValue(10);

      const prevRevenueQB = createMockQueryBuilder();
      prevRevenueQB.getRawOne.mockResolvedValue({ total: '1000' });

      mockUserRepository.createQueryBuilder
        .mockReturnValueOnce(currentUserQB)
        .mockReturnValueOnce(prevUserQB);

      mockInvoiceRepository.createQueryBuilder
        .mockReturnValueOnce(currentRevenueQB)
        .mockReturnValueOnce(prevRevenueQB);

      mockUsageEventRepository.count
        .mockResolvedValueOnce(200) // current
        .mockResolvedValueOnce(100); // previous

      mockUsageTrackingService.getCurrentUsage.mockResolvedValue({
        api_call: 1000,
      });

      mockSubscriptionRepository.findOne.mockResolvedValue({
        priceAmount: 99,
      });

      // Mock engagement
      const engagementQB = createMockQueryBuilder();
      engagementQB.getCount.mockResolvedValue(5);
      engagementQB.getRawMany.mockResolvedValue([]);
      mockUserRepository.createQueryBuilder.mockReturnValue(engagementQB);
      mockUsageEventRepository.createQueryBuilder.mockReturnValue(engagementQB);

      const result = await service.getTenantAnalytics(tenantId, startDate, endDate);

      expect(result.growth).toBeDefined();
      expect(result.growth.userGrowth).toBeGreaterThan(0);
      expect(result.growth.revenueGrowth).toBeGreaterThan(0);
      expect(result.growth.usageGrowth).toBeGreaterThan(0);
    });

    it('should calculate negative growth', async () => {
      const tenantId = 'tenant-123';
      const startDate = subMonths(new Date(), 1);
      const endDate = new Date();

      // Current month has fewer users/revenue
      const currentUserQB = createMockQueryBuilder();
      currentUserQB.getCount.mockResolvedValue(5);

      const currentRevenueQB = createMockQueryBuilder();
      currentRevenueQB.getRawOne.mockResolvedValue({ total: '500' });

      // Previous month had more
      const prevUserQB = createMockQueryBuilder();
      prevUserQB.getCount.mockResolvedValue(10);

      const prevRevenueQB = createMockQueryBuilder();
      prevRevenueQB.getRawOne.mockResolvedValue({ total: '1000' });

      mockUserRepository.createQueryBuilder
        .mockReturnValueOnce(currentUserQB)
        .mockReturnValueOnce(prevUserQB);

      mockInvoiceRepository.createQueryBuilder
        .mockReturnValueOnce(currentRevenueQB)
        .mockReturnValueOnce(prevRevenueQB);

      mockUsageEventRepository.count
        .mockResolvedValueOnce(50)
        .mockResolvedValueOnce(100);

      mockUsageTrackingService.getCurrentUsage.mockResolvedValue({
        api_call: 500,
      });

      mockSubscriptionRepository.findOne.mockResolvedValue({
        priceAmount: 99,
      });

      // Mock engagement
      const engagementQB = createMockQueryBuilder();
      engagementQB.getCount.mockResolvedValue(3);
      engagementQB.getRawMany.mockResolvedValue([]);
      mockUserRepository.createQueryBuilder.mockReturnValue(engagementQB);
      mockUsageEventRepository.createQueryBuilder.mockReturnValue(engagementQB);

      const result = await service.getTenantAnalytics(tenantId, startDate, endDate);

      expect(result.growth.userGrowth).toBeLessThan(0);
      expect(result.growth.revenueGrowth).toBeLessThan(0);
    });
  });

  describe('Engagement Metrics', () => {
    it('should calculate DAU, WAU, and MAU correctly', async () => {
      const tenantId = 'tenant-123';
      const startDate = subMonths(new Date(), 1);
      const endDate = new Date();

      const dauQB = createMockQueryBuilder();
      dauQB.getCount.mockResolvedValue(5);

      const wauQB = createMockQueryBuilder();
      wauQB.getCount.mockResolvedValue(15);

      const mauQB = createMockQueryBuilder();
      mauQB.getCount.mockResolvedValue(25);

      const totalUsersQB = createMockQueryBuilder();
      totalUsersQB.getCount.mockResolvedValue(30);

      const featureQB = createMockQueryBuilder();
      featureQB.getRawMany.mockResolvedValue([
        { feature: 'keyword_research', users: '20' },
      ]);

      mockUserRepository.createQueryBuilder
        .mockReturnValueOnce(dauQB)
        .mockReturnValueOnce(wauQB)
        .mockReturnValueOnce(mauQB)
        .mockReturnValueOnce(totalUsersQB);

      mockUsageEventRepository.createQueryBuilder.mockReturnValue(featureQB);

      mockUserRepository.count.mockResolvedValue(30);
      mockUsageTrackingService.getCurrentUsage.mockResolvedValue({ api_call: 100 });
      mockSubscriptionRepository.findOne.mockResolvedValue({ priceAmount: 99 });

      const invoiceQB = createMockQueryBuilder();
      invoiceQB.getRawOne.mockResolvedValue({ total: '100' });
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(invoiceQB);

      mockUsageEventRepository.count.mockResolvedValue(100);

      const result = await service.getTenantAnalytics(tenantId, startDate, endDate);

      expect(result.engagement.dailyActiveUsers).toBe(5);
      expect(result.engagement.weeklyActiveUsers).toBe(15);
      expect(result.engagement.monthlyActiveUsers).toBe(25);
      expect(result.engagement.featureAdoption).toBeDefined();
    });

    it('should handle zero active users', async () => {
      const tenantId = 'tenant-123';
      const startDate = subMonths(new Date(), 1);
      const endDate = new Date();

      const zeroQB = createMockQueryBuilder();
      zeroQB.getCount.mockResolvedValue(0);
      zeroQB.getRawMany.mockResolvedValue([]);
      zeroQB.getRawOne.mockResolvedValue({ total: '0' });

      mockUserRepository.createQueryBuilder.mockReturnValue(zeroQB);
      mockUsageEventRepository.createQueryBuilder.mockReturnValue(zeroQB);
      mockInvoiceRepository.createQueryBuilder.mockReturnValue(zeroQB);

      mockUserRepository.count.mockResolvedValue(0);
      mockUsageTrackingService.getCurrentUsage.mockResolvedValue({});
      mockSubscriptionRepository.findOne.mockResolvedValue(null);
      mockUsageEventRepository.count.mockResolvedValue(0);

      const result = await service.getTenantAnalytics(tenantId, startDate, endDate);

      expect(result.engagement.dailyActiveUsers).toBe(0);
      expect(result.engagement.weeklyActiveUsers).toBe(0);
      expect(result.engagement.monthlyActiveUsers).toBe(0);
    });
  });
});
