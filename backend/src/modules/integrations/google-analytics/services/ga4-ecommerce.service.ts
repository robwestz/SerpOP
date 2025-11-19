import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GA4Connection } from '../entities/ga4-connection.entity';
import { GA4AnalyticsService } from './ga4-analytics.service';
import {
  GetEcommerceMetricsDto,
  GetTopProductsDto,
  GetTransactionsDto,
  GetProductPerformanceDto,
  GetShoppingBehaviorDto,
} from '../dto/ga4-ecommerce.dto';
import { RunReportDto } from '../dto/ga4-analytics.dto';

/**
 * GA4 E-commerce Service
 * Handles e-commerce analytics and tracking
 *
 * Features:
 * - E-commerce metrics and KPIs
 * - Product performance analysis
 * - Transaction tracking
 * - Shopping behavior analysis
 * - Revenue tracking and attribution
 */
@Injectable()
export class GA4EcommerceService {
  private readonly logger = new Logger(GA4EcommerceService.name);

  constructor(
    @InjectRepository(GA4Connection)
    private ga4ConnectionRepository: Repository<GA4Connection>,
    private ga4AnalyticsService: GA4AnalyticsService,
  ) {}

  /**
   * Get e-commerce metrics overview
   */
  async getEcommerceMetrics(
    connectionId: string,
    tenantId: string,
    dto: GetEcommerceMetricsDto,
  ): Promise<any> {
    this.logger.log(`Fetching e-commerce metrics for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      comparisonDateRange: dto.comparisonDateRange,
      dimensions: [],
      metrics: [
        'totalRevenue',
        'transactions',
        'averagePurchaseRevenue',
        'ecommercePurchases',
        'itemsViewed',
        'addToCarts',
        'checkouts',
        'itemRevenue',
        'itemsPurchased',
        'cartToViewRate',
        'purchaseToViewRate',
      ],
      limit: 1,
    };

    const report = await this.ga4AnalyticsService.runReport(connectionId, tenantId, reportDto);

    const row = report.rows[0];
    if (!row) {
      return this.getEmptyEcommerceMetrics();
    }

    const revenue = parseFloat(row.metricValues[0]?.value || '0');
    const transactions = parseInt(row.metricValues[1]?.value || '0');
    const avgOrderValue = parseFloat(row.metricValues[2]?.value || '0');
    const purchases = parseInt(row.metricValues[3]?.value || '0');
    const itemsViewed = parseInt(row.metricValues[4]?.value || '0');
    const addToCarts = parseInt(row.metricValues[5]?.value || '0');
    const checkouts = parseInt(row.metricValues[6]?.value || '0');
    const itemRevenue = parseFloat(row.metricValues[7]?.value || '0');
    const itemsPurchased = parseInt(row.metricValues[8]?.value || '0');

    return {
      revenue,
      transactions,
      averageOrderValue: avgOrderValue,
      purchases,
      itemsViewed,
      addToCarts,
      checkouts,
      itemRevenue,
      itemsPurchased,
      cartToViewRate: itemsViewed > 0 ? (addToCarts / itemsViewed) * 100 : 0,
      checkoutToCartRate: addToCarts > 0 ? (checkouts / addToCarts) * 100 : 0,
      purchaseToCheckoutRate: checkouts > 0 ? (transactions / checkouts) * 100 : 0,
      conversionRate: itemsViewed > 0 ? (transactions / itemsViewed) * 100 : 0,
    };
  }

  /**
   * Get top performing products
   */
  async getTopProducts(
    connectionId: string,
    tenantId: string,
    dto: GetTopProductsDto,
  ): Promise<any[]> {
    this.logger.log(`Fetching top products for connection: ${connectionId}`);

    const orderByMetric = dto.orderBy === 'revenue' ? 'itemRevenue' :
                          dto.orderBy === 'quantity' ? 'itemsPurchased' :
                          'itemsViewed';

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['itemId', 'itemName', 'itemCategory'],
      metrics: [
        'itemRevenue',
        'itemsPurchased',
        'itemsViewed',
        'addToCarts',
        'cartToViewRate',
      ],
      limit: dto.limit || 50,
      orderBy: [{ metric: { metricName: orderByMetric }, desc: true }],
    };

    const report = await this.ga4AnalyticsService.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      productId: row.dimensionValues[0]?.value || '',
      productName: row.dimensionValues[1]?.value || 'Unknown',
      category: row.dimensionValues[2]?.value || 'Uncategorized',
      revenue: parseFloat(row.metricValues[0]?.value || '0'),
      quantitySold: parseInt(row.metricValues[1]?.value || '0'),
      views: parseInt(row.metricValues[2]?.value || '0'),
      addToCarts: parseInt(row.metricValues[3]?.value || '0'),
      conversionRate: parseFloat(row.metricValues[4]?.value || '0'),
    }));
  }

  /**
   * Get recent transactions
   */
  async getTransactions(
    connectionId: string,
    tenantId: string,
    dto: GetTransactionsDto,
  ): Promise<any[]> {
    this.logger.log(`Fetching transactions for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: [
        'transactionId',
        'date',
        'sessionSource',
        'sessionMedium',
      ],
      metrics: [
        'purchaseRevenue',
        'itemsPurchased',
        'shipping',
        'tax',
      ],
      limit: dto.limit || 100,
      orderBy: [{ dimension: { dimensionName: 'date' }, desc: true }],
    };

    const report = await this.ga4AnalyticsService.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      transactionId: row.dimensionValues[0]?.value || '',
      date: row.dimensionValues[1]?.value || '',
      source: row.dimensionValues[2]?.value || '(direct)',
      medium: row.dimensionValues[3]?.value || '(none)',
      revenue: parseFloat(row.metricValues[0]?.value || '0'),
      itemCount: parseInt(row.metricValues[1]?.value || '0'),
      shipping: parseFloat(row.metricValues[2]?.value || '0'),
      tax: parseFloat(row.metricValues[3]?.value || '0'),
    }));
  }

  /**
   * Get product performance analysis
   */
  async getProductPerformance(
    connectionId: string,
    tenantId: string,
    dto: GetProductPerformanceDto,
  ): Promise<any> {
    this.logger.log(`Analyzing product performance for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['itemId', 'itemName'],
      metrics: [
        'itemRevenue',
        'itemsPurchased',
        'itemsViewed',
        'addToCarts',
        'itemsClickedInList',
        'itemsClickedInPromotion',
      ],
      limit: 1000,
    };

    // Add filters if specified
    if (dto.productId) {
      reportDto.filters = [
        {
          fieldName: 'itemId',
          operator: 'equals',
          value: dto.productId,
        },
      ];
    } else if (dto.productCategory) {
      reportDto.filters = [
        {
          fieldName: 'itemCategory',
          operator: 'equals',
          value: dto.productCategory,
        },
      ];
    }

    const report = await this.ga4AnalyticsService.runReport(connectionId, tenantId, reportDto);

    return {
      products: report.rows.map((row: any) => {
        const views = parseInt(row.metricValues[2]?.value || '0');
        const addToCarts = parseInt(row.metricValues[3]?.value || '0');
        const purchased = parseInt(row.metricValues[1]?.value || '0');

        return {
          productId: row.dimensionValues[0]?.value || '',
          productName: row.dimensionValues[1]?.value || '',
          revenue: parseFloat(row.metricValues[0]?.value || '0'),
          quantitySold: purchased,
          views,
          addToCarts,
          listClicks: parseInt(row.metricValues[4]?.value || '0'),
          promoClicks: parseInt(row.metricValues[5]?.value || '0'),
          viewToCartRate: views > 0 ? (addToCarts / views) * 100 : 0,
          cartToPurchaseRate: addToCarts > 0 ? (purchased / addToCarts) * 100 : 0,
        };
      }),
      summary: this.calculateProductPerformanceSummary(report.rows),
    };
  }

  /**
   * Get shopping behavior funnel
   */
  async getShoppingBehavior(
    connectionId: string,
    tenantId: string,
    dto: GetShoppingBehaviorDto,
  ): Promise<any> {
    this.logger.log(`Analyzing shopping behavior for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: [],
      metrics: [
        'sessions',
        'itemsViewed',
        'addToCarts',
        'checkouts',
        'ecommercePurchases',
      ],
      limit: 1,
    };

    const report = await this.ga4AnalyticsService.runReport(connectionId, tenantId, reportDto);

    const row = report.rows[0];
    if (!row) {
      return this.getEmptyShoppingBehavior();
    }

    const sessions = parseInt(row.metricValues[0]?.value || '0');
    const itemsViewed = parseInt(row.metricValues[1]?.value || '0');
    const addToCarts = parseInt(row.metricValues[2]?.value || '0');
    const checkouts = parseInt(row.metricValues[3]?.value || '0');
    const purchases = parseInt(row.metricValues[4]?.value || '0');

    const funnel = [
      {
        step: 'Sessions',
        count: sessions,
        percentage: 100,
        dropoff: 0,
      },
      {
        step: 'Product Views',
        count: itemsViewed,
        percentage: sessions > 0 ? (itemsViewed / sessions) * 100 : 0,
        dropoff: sessions > 0 ? ((sessions - itemsViewed) / sessions) * 100 : 0,
      },
      {
        step: 'Add to Cart',
        count: addToCarts,
        percentage: sessions > 0 ? (addToCarts / sessions) * 100 : 0,
        dropoff: itemsViewed > 0 ? ((itemsViewed - addToCarts) / itemsViewed) * 100 : 0,
      },
      {
        step: 'Checkout',
        count: checkouts,
        percentage: sessions > 0 ? (checkouts / sessions) * 100 : 0,
        dropoff: addToCarts > 0 ? ((addToCarts - checkouts) / addToCarts) * 100 : 0,
      },
      {
        step: 'Purchase',
        count: purchases,
        percentage: sessions > 0 ? (purchases / sessions) * 100 : 0,
        dropoff: checkouts > 0 ? ((checkouts - purchases) / checkouts) * 100 : 0,
      },
    ];

    const result: any = { funnel };

    // Include cart abandonment if requested
    if (dto.includeCartAbandonment) {
      result.cartAbandonment = {
        cartsCreated: addToCarts,
        cartsAbandoned: addToCarts - purchases,
        abandonmentRate: addToCarts > 0 ? ((addToCarts - purchases) / addToCarts) * 100 : 0,
      };
    }

    return result;
  }

  /**
   * Get revenue by product category
   */
  async getRevenueByCategory(
    connectionId: string,
    tenantId: string,
    dateRange: any,
  ): Promise<any[]> {
    this.logger.log(`Fetching revenue by category for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange,
      dimensions: ['itemCategory'],
      metrics: ['itemRevenue', 'itemsPurchased', 'itemsViewed'],
      limit: 100,
      orderBy: [{ metric: { metricName: 'itemRevenue' }, desc: true }],
    };

    const report = await this.ga4AnalyticsService.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      category: row.dimensionValues[0]?.value || 'Uncategorized',
      revenue: parseFloat(row.metricValues[0]?.value || '0'),
      itemsSold: parseInt(row.metricValues[1]?.value || '0'),
      views: parseInt(row.metricValues[2]?.value || '0'),
    }));
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Get empty e-commerce metrics
   */
  private getEmptyEcommerceMetrics(): any {
    return {
      revenue: 0,
      transactions: 0,
      averageOrderValue: 0,
      purchases: 0,
      itemsViewed: 0,
      addToCarts: 0,
      checkouts: 0,
      itemRevenue: 0,
      itemsPurchased: 0,
      cartToViewRate: 0,
      checkoutToCartRate: 0,
      purchaseToCheckoutRate: 0,
      conversionRate: 0,
    };
  }

  /**
   * Get empty shopping behavior
   */
  private getEmptyShoppingBehavior(): any {
    return {
      funnel: [
        { step: 'Sessions', count: 0, percentage: 0, dropoff: 0 },
        { step: 'Product Views', count: 0, percentage: 0, dropoff: 0 },
        { step: 'Add to Cart', count: 0, percentage: 0, dropoff: 0 },
        { step: 'Checkout', count: 0, percentage: 0, dropoff: 0 },
        { step: 'Purchase', count: 0, percentage: 0, dropoff: 0 },
      ],
    };
  }

  /**
   * Calculate product performance summary
   */
  private calculateProductPerformanceSummary(rows: any[]): any {
    const totalRevenue = rows.reduce(
      (sum, row) => sum + parseFloat(row.metricValues[0]?.value || '0'),
      0,
    );
    const totalSold = rows.reduce(
      (sum, row) => sum + parseInt(row.metricValues[1]?.value || '0'),
      0,
    );
    const totalViews = rows.reduce(
      (sum, row) => sum + parseInt(row.metricValues[2]?.value || '0'),
      0,
    );
    const totalAddToCarts = rows.reduce(
      (sum, row) => sum + parseInt(row.metricValues[3]?.value || '0'),
      0,
    );

    return {
      totalRevenue,
      totalProductsSold: totalSold,
      totalViews,
      totalAddToCarts,
      avgViewToCartRate: totalViews > 0 ? (totalAddToCarts / totalViews) * 100 : 0,
      avgConversionRate: totalViews > 0 ? (totalSold / totalViews) * 100 : 0,
    };
  }
}
