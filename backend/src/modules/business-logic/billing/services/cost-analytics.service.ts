import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Invoice, InvoiceStatus } from '../entities/invoice.entity';
import { Transaction, TransactionType, TransactionStatus } from '../entities/transaction.entity';
import {
  GetCostBreakdownRequestDto,
  GetCostBreakdownResponseDto,
  CostBreakdownDto,
  CostBreakdownItemDto,
  MonthlyCostDataDto,
  CostProjectionDto,
  CostOptimizationTipDto,
  MonthlyCostSummaryResponseDto,
  CostProjectionsResponseDto,
} from '../dto';

/**
 * Cost Analytics Service
 * Handles cost breakdown, trends, forecasting, and optimization recommendations
 */
@Injectable()
export class CostAnalyticsService {
  private readonly logger = new Logger(CostAnalyticsService.name);

  constructor(
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
  ) {}

  /**
   * Get comprehensive cost breakdown
   */
  async getCostBreakdown(
    request: GetCostBreakdownRequestDto,
    userId: string,
    tenantId: string,
  ): Promise<GetCostBreakdownResponseDto> {
    this.logger.log(`Getting cost breakdown for user ${userId}`);

    const { startDate, endDate, groupBy = 'category' } = request;

    // Set default date range (last 30 days if not provided)
    const end = endDate || new Date();
    const start =
      startDate || new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get invoices in date range
    const invoices = await this.invoiceRepository.find({
      where: {
        userId,
        tenantId,
        createdAt: Between(start, end),
        status: InvoiceStatus.PAID,
        deletedAt: null,
      },
    });

    // Calculate breakdown
    const breakdown = await this.calculateCostBreakdown(invoices, groupBy);

    // Get monthly data (last 12 months)
    const monthlyData = await this.getMonthlyData(userId, tenantId);

    // Get cost projection
    const projection = await this.calculateCostProjection(monthlyData);

    // Get optimization tips
    const optimizationTips = await this.getOptimizationTips(
      userId,
      tenantId,
      breakdown,
      monthlyData,
    );

    return {
      breakdown: {
        period: { start, end },
        totalAmount: breakdown.totalAmount,
        currency: 'USD',
        items: breakdown.items,
        breakdown: breakdown.categoryBreakdown,
      },
      monthlyData,
      projection,
      optimizationTips,
    };
  }

  /**
   * Get monthly cost summary
   */
  async getMonthlyCostSummary(
    year: number,
    month: number,
    userId: string,
    tenantId: string,
  ): Promise<MonthlyCostSummaryResponseDto> {
    this.logger.log(`Getting monthly cost summary for ${year}-${month}`);

    const currentYear = year || new Date().getFullYear();
    const currentMonth = month || new Date().getMonth() + 1;

    const startDate = new Date(currentYear, currentMonth - 1, 1);
    const endDate = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    const invoices = await this.invoiceRepository.find({
      where: {
        userId,
        tenantId,
        createdAt: Between(startDate, endDate),
        status: InvoiceStatus.PAID,
        deletedAt: null,
      },
    });

    const totalCost = invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
    const breakdown = this.categorizeInvoices(invoices);

    return {
      month: startDate.toLocaleDateString('en-US', { month: 'long' }),
      year: currentYear,
      totalCost,
      breakdown,
    };
  }

  /**
   * Get cost projections
   */
  async getCostProjections(
    userId: string,
    tenantId: string,
  ): Promise<CostProjectionsResponseDto> {
    this.logger.log(`Getting cost projections for user ${userId}`);

    const monthlyData = await this.getMonthlyData(userId, tenantId);
    const projection = await this.calculateCostProjection(monthlyData);

    return {
      currentMonth: projection.currentMonthEstimate,
      nextMonth: projection.nextMonthProjection,
      quarter: projection.quarterProjection,
      year: projection.yearProjection,
    };
  }

  /**
   * Get cost optimization tips
   */
  async getCostOptimizationTips(
    userId: string,
    tenantId: string,
  ): Promise<CostOptimizationTipDto[]> {
    this.logger.log(`Getting optimization tips for user ${userId}`);

    const monthlyData = await this.getMonthlyData(userId, tenantId);
    const invoices = await this.invoiceRepository.find({
      where: {
        userId,
        tenantId,
        createdAt: Between(
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          new Date(),
        ),
        deletedAt: null,
      },
    });

    const breakdown = await this.calculateCostBreakdown(invoices, 'category');

    return this.getOptimizationTips(userId, tenantId, breakdown, monthlyData);
  }

  /**
   * Compare costs between two periods
   */
  async compareCosts(
    period1Start: Date,
    period1End: Date,
    period2Start: Date,
    period2End: Date,
    userId: string,
    tenantId: string,
  ): Promise<any> {
    this.logger.log('Comparing costs between periods');

    const period1Invoices = await this.invoiceRepository.find({
      where: {
        userId,
        tenantId,
        createdAt: Between(period1Start, period1End),
        status: InvoiceStatus.PAID,
        deletedAt: null,
      },
    });

    const period2Invoices = await this.invoiceRepository.find({
      where: {
        userId,
        tenantId,
        createdAt: Between(period2Start, period2End),
        status: InvoiceStatus.PAID,
        deletedAt: null,
      },
    });

    const period1Total = period1Invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
    const period2Total = period2Invoices.reduce((sum, inv) => sum + Number(inv.total), 0);

    const difference = period2Total - period1Total;
    const percentageChange = period1Total > 0 ? (difference / period1Total) * 100 : 0;

    return {
      period1: {
        start: period1Start,
        end: period1End,
        total: period1Total,
        invoiceCount: period1Invoices.length,
        breakdown: this.categorizeInvoices(period1Invoices),
      },
      period2: {
        start: period2Start,
        end: period2End,
        total: period2Total,
        invoiceCount: period2Invoices.length,
        breakdown: this.categorizeInvoices(period2Invoices),
      },
      comparison: {
        difference,
        percentageChange,
        trend: difference > 0 ? 'increasing' : difference < 0 ? 'decreasing' : 'stable',
      },
    };
  }

  /**
   * Helper: Calculate cost breakdown
   */
  private async calculateCostBreakdown(
    invoices: Invoice[],
    groupBy: 'category' | 'subcategory' | 'feature',
  ): Promise<{
    totalAmount: number;
    items: CostBreakdownItemDto[];
    categoryBreakdown: any;
  }> {
    const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.total), 0);

    // Categorize costs
    const categories = new Map<string, number>();
    let subscriptionCosts = 0;
    let usageBasedCosts = 0;
    let additionalFeatures = 0;
    let taxes = 0;
    let credits = 0;

    invoices.forEach((invoice) => {
      invoice.lineItems.forEach((item) => {
        const category = this.categorizeLineItem(item);
        categories.set(category, (categories.get(category) || 0) + item.amount);

        // Categorize for breakdown
        if (item.description.toLowerCase().includes('subscription')) {
          subscriptionCosts += item.amount;
        } else if (item.description.toLowerCase().includes('usage')) {
          usageBasedCosts += item.amount;
        } else {
          additionalFeatures += item.amount;
        }
      });

      taxes += Number(invoice.tax);
    });

    // Convert to breakdown items
    const items: CostBreakdownItemDto[] = Array.from(categories.entries()).map(
      ([category, amount], index) => ({
        id: `item-${index}`,
        category,
        amount,
        percentage: totalAmount > 0 ? (amount / totalAmount) * 100 : 0,
        description: `${category} costs`,
      }),
    );

    return {
      totalAmount,
      items,
      categoryBreakdown: {
        subscriptionCosts,
        usageBasedCosts,
        additionalFeatures,
        taxes,
        credits,
      },
    };
  }

  /**
   * Helper: Get monthly data for last 12 months
   */
  private async getMonthlyData(
    userId: string,
    tenantId: string,
  ): Promise<MonthlyCostDataDto[]> {
    const monthlyData: MonthlyCostDataDto[] = [];
    const now = new Date();

    for (let i = 11; i >= 0; i--) {
      const startDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const endDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);

      const invoices = await this.invoiceRepository.find({
        where: {
          userId,
          tenantId,
          createdAt: Between(startDate, endDate),
          status: InvoiceStatus.PAID,
          deletedAt: null,
        },
      });

      const totalCost = invoices.reduce((sum, inv) => sum + Number(inv.total), 0);
      const subscriptionCost = invoices.reduce((sum, inv) => {
        const subCost = inv.lineItems
          .filter((item) => item.description.toLowerCase().includes('subscription'))
          .reduce((s, item) => s + item.amount, 0);
        return sum + subCost;
      }, 0);

      const usageCost = invoices.reduce((sum, inv) => {
        const useCost = inv.lineItems
          .filter((item) => item.description.toLowerCase().includes('usage'))
          .reduce((s, item) => s + item.amount, 0);
        return sum + useCost;
      }, 0);

      monthlyData.push({
        month: startDate.toLocaleDateString('en-US', { month: 'short' }),
        year: startDate.getFullYear(),
        totalCost,
        subscriptionCost,
        usageCost,
        additionalCosts: totalCost - subscriptionCost - usageCost,
        date: startDate,
      });
    }

    return monthlyData;
  }

  /**
   * Helper: Calculate cost projection
   */
  private async calculateCostProjection(
    monthlyData: MonthlyCostDataDto[],
  ): Promise<CostProjectionDto> {
    if (monthlyData.length === 0) {
      return {
        currentMonthEstimate: 0,
        nextMonthProjection: 0,
        quarterProjection: 0,
        yearProjection: 0,
        confidence: 0,
        factors: [],
      };
    }

    // Calculate moving average
    const recentMonths = monthlyData.slice(-3);
    const averageMonthly =
      recentMonths.reduce((sum, data) => sum + data.totalCost, 0) / recentMonths.length;

    // Calculate trend
    const trend =
      recentMonths.length >= 2
        ? (recentMonths[recentMonths.length - 1].totalCost - recentMonths[0].totalCost) /
          recentMonths.length
        : 0;

    // Projections
    const currentMonthEstimate = monthlyData[monthlyData.length - 1]?.totalCost || 0;
    const nextMonthProjection = averageMonthly + trend;
    const quarterProjection = (averageMonthly + trend) * 3;
    const yearProjection = (averageMonthly + trend) * 12;

    // Confidence based on data consistency
    const variance = this.calculateVariance(recentMonths.map((m) => m.totalCost));
    const confidence = Math.max(0, Math.min(100, 100 - variance / averageMonthly * 10));

    const factors = [
      'Based on last 3 months average',
      trend > 0 ? 'Increasing trend detected' : 'Stable or decreasing trend',
      `Confidence: ${confidence.toFixed(0)}%`,
    ];

    return {
      currentMonthEstimate,
      nextMonthProjection,
      quarterProjection,
      yearProjection,
      confidence,
      factors,
    };
  }

  /**
   * Helper: Get optimization tips
   */
  private async getOptimizationTips(
    userId: string,
    tenantId: string,
    breakdown: any,
    monthlyData: MonthlyCostDataDto[],
  ): Promise<CostOptimizationTipDto[]> {
    const tips: CostOptimizationTipDto[] = [];

    // Tip 1: High usage costs
    if (breakdown.categoryBreakdown.usageBasedCosts > breakdown.categoryBreakdown.subscriptionCosts) {
      tips.push({
        id: 'tip-1',
        category: 'Usage Optimization',
        title: 'Optimize usage-based costs',
        description:
          'Your usage-based costs are higher than subscription costs. Consider optimizing API calls or implementing caching.',
        potentialSavings: breakdown.categoryBreakdown.usageBasedCosts * 0.2,
        implementationEffort: 'medium',
        priority: 'high',
        actionUrl: '/settings/usage-optimization',
      });
    }

    // Tip 2: Increasing trend
    const recentMonths = monthlyData.slice(-3);
    if (recentMonths.length >= 2) {
      const trend =
        recentMonths[recentMonths.length - 1].totalCost - recentMonths[0].totalCost;
      if (trend > 0) {
        tips.push({
          id: 'tip-2',
          category: 'Cost Trend',
          title: 'Increasing cost trend detected',
          description: `Your costs have increased by $${trend.toFixed(2)} in the last 3 months. Review your usage patterns.`,
          potentialSavings: trend * 0.3,
          implementationEffort: 'low',
          priority: 'medium',
          actionUrl: '/billing/cost-breakdown',
        });
      }
    }

    // Tip 3: Unused features (placeholder)
    tips.push({
      id: 'tip-3',
      category: 'Feature Optimization',
      title: 'Review unused features',
      description:
        'Some premium features may not be actively used. Consider downgrading to save costs.',
      potentialSavings: 50,
      implementationEffort: 'low',
      priority: 'low',
      actionUrl: '/settings/features',
    });

    return tips;
  }

  /**
   * Helper: Categorize line item
   */
  private categorizeLineItem(item: any): string {
    const desc = item.description.toLowerCase();
    if (desc.includes('subscription')) return 'Subscription';
    if (desc.includes('usage') || desc.includes('api')) return 'Usage-Based';
    if (desc.includes('storage')) return 'Storage';
    if (desc.includes('bandwidth')) return 'Bandwidth';
    if (desc.includes('support')) return 'Support';
    return 'Other';
  }

  /**
   * Helper: Categorize invoices
   */
  private categorizeInvoices(invoices: Invoice[]): Record<string, number> {
    const breakdown: Record<string, number> = {
      subscription: 0,
      usage: 0,
      additional: 0,
      tax: 0,
    };

    invoices.forEach((invoice) => {
      invoice.lineItems.forEach((item) => {
        const category = this.categorizeLineItem(item);
        if (category === 'Subscription') {
          breakdown.subscription += item.amount;
        } else if (category === 'Usage-Based') {
          breakdown.usage += item.amount;
        } else {
          breakdown.additional += item.amount;
        }
      });
      breakdown.tax += Number(invoice.tax);
    });

    return breakdown;
  }

  /**
   * Helper: Calculate variance
   */
  private calculateVariance(numbers: number[]): number {
    if (numbers.length === 0) return 0;

    const mean = numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
    const squaredDiffs = numbers.map((n) => Math.pow(n - mean, 2));
    const variance = squaredDiffs.reduce((sum, n) => sum + n, 0) / numbers.length;

    return Math.sqrt(variance);
  }
}
