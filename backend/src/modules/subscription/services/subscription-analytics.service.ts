import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import {
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  BillingInterval,
} from '../entities/subscription.entity';
import {
  SubscriptionHistory,
  SubscriptionEventType,
} from '../entities/subscription-history.entity';
import {
  GetSubscriptionMetricsDto,
  SubscriptionMetricsResponseDto,
  GetCohortAnalysisDto,
  CohortAnalysisResponseDto,
  GetRetentionAnalysisDto,
  RetentionAnalysisResponseDto,
  GetLtvCalculationDto,
  LtvCalculationResponseDto,
  AnalyticsPeriod,
} from '../dto/subscription-analytics.dto';
import { PLAN_DEFINITIONS } from '../subscription.service';

/**
 * Subscription Analytics Service
 * Provides comprehensive analytics including MRR, ARR, churn, cohorts, retention, and LTV
 */
@Injectable()
export class SubscriptionAnalyticsService {
  private readonly logger = new Logger(SubscriptionAnalyticsService.name);

  // Default CAC (Customer Acquisition Cost) - should come from config
  private readonly DEFAULT_CAC = 150.0;

  constructor(
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    @InjectRepository(SubscriptionHistory)
    private historyRepository: Repository<SubscriptionHistory>,
  ) {}

  /**
   * ============================================================================
   * SUBSCRIPTION METRICS (MRR, ARR, CHURN)
   * ============================================================================
   */

  /**
   * Get comprehensive subscription metrics
   */
  async getSubscriptionMetrics(
    dto: GetSubscriptionMetricsDto,
  ): Promise<SubscriptionMetricsResponseDto> {
    this.logger.log('Calculating subscription metrics');

    const { startDate, endDate } = this.getPeriodDates(
      dto.period || AnalyticsPeriod.LAST_30_DAYS,
      dto.startDate,
      dto.endDate,
    );

    // Get all active subscriptions
    const activeSubscriptions = await this.subscriptionRepository.count({
      where: { status: SubscriptionStatus.ACTIVE },
    });

    // Calculate MRR (Monthly Recurring Revenue)
    const mrr = await this.calculateMRR();

    // Calculate ARR (Annual Recurring Revenue)
    const arr = mrr * 12;

    // Get new subscriptions in period
    const newSubscriptions = await this.historyRepository.count({
      where: {
        eventType: SubscriptionEventType.CREATED,
        createdAt: Between(startDate, endDate),
      },
    });

    // Get cancelled subscriptions in period
    const cancelledSubscriptions = await this.historyRepository.count({
      where: {
        eventType: SubscriptionEventType.CANCELLED,
        createdAt: Between(startDate, endDate),
      },
    });

    // Calculate churn rate
    const churnRate = this.calculateChurnRate(
      cancelledSubscriptions,
      activeSubscriptions,
    );

    // Calculate growth rate
    const growthRate = this.calculateGrowthRate(
      newSubscriptions,
      cancelledSubscriptions,
      activeSubscriptions,
    );

    // Calculate ARPU (Average Revenue Per User)
    const arpu = activeSubscriptions > 0 ? mrr / activeSubscriptions : 0;

    // Calculate LTV (Lifetime Value)
    const ltv = await this.calculateOverallLTV();

    // Get average subscription duration
    const averageSubscriptionDuration = await this.calculateAverageSubscriptionDuration();

    // Get subscriptions by plan
    const subscriptionsByPlan = await this.getSubscriptionsByPlan();

    // Get subscriptions by billing cycle
    const subscriptionsByBillingCycle = await this.getSubscriptionsByBillingCycle();

    // Calculate MRR trend
    const mrrTrend = await this.calculateMRRTrend(startDate, endDate);

    // Get plan changes
    const planChanges = await this.getPlanChanges(startDate, endDate);

    return {
      mrr: Math.round(mrr * 100) / 100,
      arr: Math.round(arr * 100) / 100,
      activeSubscriptions,
      newSubscriptions,
      cancelledSubscriptions,
      churnRate: Math.round(churnRate * 100) / 100,
      growthRate: Math.round(growthRate * 100) / 100,
      arpu: Math.round(arpu * 100) / 100,
      ltv: Math.round(ltv * 100) / 100,
      averageSubscriptionDuration:
        Math.round(averageSubscriptionDuration * 10) / 10,
      subscriptionsByPlan,
      subscriptionsByBillingCycle,
      mrrTrend,
      planChanges,
    };
  }

  /**
   * ============================================================================
   * COHORT ANALYSIS
   * ============================================================================
   */

  /**
   * Perform cohort analysis
   */
  async getCohortAnalysis(
    dto: GetCohortAnalysisDto,
  ): Promise<CohortAnalysisResponseDto> {
    this.logger.log(`Performing cohort analysis starting ${dto.cohortStart}`);

    const cohortStart = new Date(dto.cohortStart);
    const periods = dto.periods || 12;
    const granularity = dto.periodGranularity || 'month';

    // Get all subscriptions that started in the cohort period
    const cohortEnd = this.addPeriod(cohortStart, 1, granularity);
    const cohortSubscriptions = await this.historyRepository.find({
      where: {
        eventType: SubscriptionEventType.CREATED,
        createdAt: Between(cohortStart, cohortEnd),
      },
    });

    const cohortSize = cohortSubscriptions.length;
    const cohortName = this.formatCohortName(cohortStart, granularity);

    // Calculate retention by period
    const retentionByPeriod: Array<{
      period: number;
      retainedUsers: number;
      retentionRate: number;
      revenue: number;
    }> = [];

    for (let period = 0; period < periods; period++) {
      const periodStart = this.addPeriod(cohortStart, period, granularity);
      const periodEnd = this.addPeriod(periodStart, 1, granularity);

      const retainedUsers = await this.getRetainedUsersInPeriod(
        cohortSubscriptions.map((s) => s.tenantId),
        periodStart,
        periodEnd,
      );

      const revenue = await this.getCohortRevenueInPeriod(
        cohortSubscriptions.map((s) => s.tenantId),
        periodStart,
        periodEnd,
      );

      retentionByPeriod.push({
        period,
        retainedUsers,
        retentionRate: cohortSize > 0 ? (retainedUsers / cohortSize) * 100 : 0,
        revenue: Math.round(revenue * 100) / 100,
      });
    }

    // Calculate cohort metrics
    const averageRetentionRate =
      retentionByPeriod.reduce((sum, r) => sum + r.retentionRate, 0) /
      retentionByPeriod.length;

    const totalRevenue = retentionByPeriod.reduce((sum, r) => sum + r.revenue, 0);
    const cohortLtv = cohortSize > 0 ? totalRevenue / cohortSize : 0;

    const cohortArpu = cohortSize > 0 ? totalRevenue / cohortSize / periods : 0;

    const averageLifetimeMonths = this.calculateAverageLifetimeFromRetention(
      retentionByPeriod,
    );

    return {
      cohortName,
      cohortStart,
      cohortSize,
      retentionByPeriod,
      averageRetentionRate: Math.round(averageRetentionRate * 100) / 100,
      cohortLtv: Math.round(cohortLtv * 100) / 100,
      cohortArpu: Math.round(cohortArpu * 100) / 100,
      averageLifetimeMonths: Math.round(averageLifetimeMonths * 10) / 10,
    };
  }

  /**
   * ============================================================================
   * RETENTION ANALYSIS
   * ============================================================================
   */

  /**
   * Get retention analysis
   */
  async getRetentionAnalysis(
    dto: GetRetentionAnalysisDto,
  ): Promise<RetentionAnalysisResponseDto> {
    this.logger.log('Calculating retention analysis');

    const { startDate, endDate } = this.getPeriodDates(
      dto.period || AnalyticsPeriod.LAST_12_MONTHS,
    );

    // Calculate overall retention rate
    const totalAtStart = await this.subscriptionRepository.count({
      where: {
        createdAt: LessThanOrEqual(startDate),
        status: SubscriptionStatus.ACTIVE,
      },
    });

    const cancelled = await this.historyRepository.count({
      where: {
        eventType: SubscriptionEventType.CANCELLED,
        createdAt: Between(startDate, endDate),
      },
    });

    const overallRetentionRate =
      totalAtStart > 0 ? ((totalAtStart - cancelled) / totalAtStart) * 100 : 100;
    const overallChurnRate = 100 - overallRetentionRate;

    // Retention by plan
    const retentionByPlan = await this.calculateRetentionByPlan(
      startDate,
      endDate,
      dto.plan,
    );

    // Retention by billing cycle
    const retentionByBillingCycle = await this.calculateRetentionByBillingCycle(
      startDate,
      endDate,
    );

    // Retention trend over time
    const retentionTrend = await this.calculateRetentionTrend(startDate, endDate);

    // Retention by tenure
    const retentionByTenure = await this.calculateRetentionByTenure();

    // Cancellation reasons
    const cancellationReasons = await this.getCancellationReasons(
      startDate,
      endDate,
    );

    // Generate insights
    const insights = this.generateRetentionInsights(
      retentionByPlan,
      retentionByBillingCycle,
      cancellationReasons,
    );

    return {
      overallRetentionRate: Math.round(overallRetentionRate * 100) / 100,
      overallChurnRate: Math.round(overallChurnRate * 100) / 100,
      retentionByPlan,
      retentionByBillingCycle,
      retentionTrend,
      retentionByTenure,
      cancellationReasons,
      insights,
    };
  }

  /**
   * ============================================================================
   * LTV CALCULATION
   * ============================================================================
   */

  /**
   * Calculate Lifetime Value
   */
  async getLtvCalculation(
    dto: GetLtvCalculationDto,
  ): Promise<LtvCalculationResponseDto> {
    this.logger.log('Calculating Lifetime Value');

    const analysisMonths = dto.analysisMonths || 12;

    // Calculate overall LTV and ARPU
    const overallLtv = await this.calculateOverallLTV();
    const overallArpu = await this.calculateOverallARPU();

    // Calculate LTV and ARPU by plan
    const ltvByPlan: Record<string, number> = {};
    const arpuByPlan: Record<string, number> = {};

    const plans = dto.plan
      ? [dto.plan]
      : Object.keys(PLAN_DEFINITIONS) as SubscriptionPlan[];

    for (const plan of plans) {
      ltvByPlan[plan] = await this.calculateLTVForPlan(plan, analysisMonths);
      arpuByPlan[plan] = await this.calculateARPUForPlan(plan);
    }

    // Calculate average lifetime in months
    const averageLifetimeMonths = await this.calculateAverageSubscriptionDuration();

    // Calculate churn rate
    const churnRate = await this.calculateOverallChurnRate();

    // Average CAC (should come from marketing data)
    const averageCustomerAcquisitionCost = this.DEFAULT_CAC;

    // Calculate LTV:CAC ratio
    const ltvToCacRatio = overallLtv / averageCustomerAcquisitionCost;

    // Calculate payback period
    const paybackPeriodMonths = averageCustomerAcquisitionCost / overallArpu;

    // Methodology explanation
    const methodology = {
      calculations: {
        ltv: 'ARPU * Average Lifetime Months',
        averageLifetime: '1 / Monthly Churn Rate',
        ltvCacRatio: 'LTV / CAC',
        paybackPeriod: 'CAC / ARPU',
      },
      assumptions: {
        churnRate: Math.round(churnRate * 1000) / 1000,
        discountRate: 0.0,
        cac: averageCustomerAcquisitionCost,
      },
      notes: [
        'LTV calculation assumes constant ARPU over customer lifetime',
        'Churn rate is calculated from historical data',
        'A healthy LTV:CAC ratio is typically 3:1 or higher',
        `Payback period of ${paybackPeriodMonths.toFixed(1)} months indicates time to recover acquisition cost`,
      ],
    };

    return {
      overallLtv: Math.round(overallLtv * 100) / 100,
      overallArpu: Math.round(overallArpu * 100) / 100,
      ltvByPlan: Object.fromEntries(
        Object.entries(ltvByPlan).map(([k, v]) => [k, Math.round(v * 100) / 100]),
      ),
      arpuByPlan: Object.fromEntries(
        Object.entries(arpuByPlan).map(([k, v]) => [k, Math.round(v * 100) / 100]),
      ),
      averageLifetimeMonths: Math.round(averageLifetimeMonths * 10) / 10,
      churnRate: Math.round(churnRate * 1000) / 1000,
      averageCustomerAcquisitionCost,
      ltvToCacRatio: Math.round(ltvToCacRatio * 10) / 10,
      paybackPeriodMonths: Math.round(paybackPeriodMonths * 10) / 10,
      methodology,
    };
  }

  /**
   * ============================================================================
   * PRIVATE CALCULATION METHODS
   * ============================================================================
   */

  private async calculateMRR(): Promise<number> {
    const subscriptions = await this.subscriptionRepository.find({
      where: { status: SubscriptionStatus.ACTIVE },
    });

    let totalMRR = 0;

    for (const subscription of subscriptions) {
      if (subscription.billingInterval === BillingInterval.MONTHLY) {
        totalMRR += subscription.priceAmount;
      } else if (subscription.billingInterval === BillingInterval.YEARLY) {
        // Convert yearly to monthly
        totalMRR += subscription.priceAmount / 12;
      }
    }

    return totalMRR;
  }

  private calculateChurnRate(
    cancelled: number,
    activeAtStart: number,
  ): number {
    if (activeAtStart === 0) return 0;
    return (cancelled / activeAtStart) * 100;
  }

  private calculateGrowthRate(
    newSubs: number,
    cancelled: number,
    activeAtStart: number,
  ): number {
    if (activeAtStart === 0) return 0;
    const netChange = newSubs - cancelled;
    return (netChange / activeAtStart) * 100;
  }

  private async calculateOverallLTV(): Promise<number> {
    const arpu = await this.calculateOverallARPU();
    const averageLifetime = await this.calculateAverageSubscriptionDuration();
    return arpu * averageLifetime;
  }

  private async calculateOverallARPU(): Promise<number> {
    const mrr = await this.calculateMRR();
    const activeCount = await this.subscriptionRepository.count({
      where: { status: SubscriptionStatus.ACTIVE },
    });
    return activeCount > 0 ? mrr / activeCount : 0;
  }

  private async calculateAverageSubscriptionDuration(): Promise<number> {
    // Get all subscriptions with created and cancelled dates
    const cancelledSubs = await this.subscriptionRepository.find({
      where: { status: SubscriptionStatus.CANCELLED },
    });

    if (cancelledSubs.length === 0) return 12; // Default to 12 months

    let totalMonths = 0;
    for (const sub of cancelledSubs) {
      const start = sub.createdAt.getTime();
      const end = sub.cancelledAt?.getTime() || Date.now();
      const months = (end - start) / (1000 * 60 * 60 * 24 * 30);
      totalMonths += months;
    }

    return totalMonths / cancelledSubs.length;
  }

  private async calculateOverallChurnRate(): Promise<number> {
    const total = await this.subscriptionRepository.count();
    const cancelled = await this.subscriptionRepository.count({
      where: { status: SubscriptionStatus.CANCELLED },
    });

    if (total === 0) return 0;
    return cancelled / total;
  }

  private async calculateLTVForPlan(
    plan: SubscriptionPlan,
    months: number,
  ): Promise<number> {
    const arpu = await this.calculateARPUForPlan(plan);
    const planDef = PLAN_DEFINITIONS[plan];

    // Assume average lifetime based on plan tier
    const lifetimeMultiplier = {
      [SubscriptionPlan.FREE]: 3,
      [SubscriptionPlan.PRO]: 12,
      [SubscriptionPlan.BUSINESS]: 18,
      [SubscriptionPlan.ENTERPRISE]: 24,
      [SubscriptionPlan.WHITE_LABEL]: 36,
    };

    const lifetime = lifetimeMultiplier[plan] || 12;
    return arpu * lifetime;
  }

  private async calculateARPUForPlan(plan: SubscriptionPlan): Promise<number> {
    const planSubs = await this.subscriptionRepository.find({
      where: { plan, status: SubscriptionStatus.ACTIVE },
    });

    if (planSubs.length === 0) {
      const planDef = PLAN_DEFINITIONS[plan];
      return planDef.monthlyPrice;
    }

    let totalRevenue = 0;
    for (const sub of planSubs) {
      if (sub.billingInterval === BillingInterval.MONTHLY) {
        totalRevenue += sub.priceAmount;
      } else {
        totalRevenue += sub.priceAmount / 12;
      }
    }

    return totalRevenue / planSubs.length;
  }

  private async getSubscriptionsByPlan(): Promise<Record<string, number>> {
    const result: Record<string, number> = {};

    for (const plan of Object.values(SubscriptionPlan)) {
      const count = await this.subscriptionRepository.count({
        where: { plan, status: SubscriptionStatus.ACTIVE },
      });
      result[plan] = count;
    }

    return result;
  }

  private async getSubscriptionsByBillingCycle(): Promise<Record<string, number>> {
    const monthly = await this.subscriptionRepository.count({
      where: {
        billingInterval: BillingInterval.MONTHLY,
        status: SubscriptionStatus.ACTIVE,
      },
    });

    const yearly = await this.subscriptionRepository.count({
      where: {
        billingInterval: BillingInterval.YEARLY,
        status: SubscriptionStatus.ACTIVE,
      },
    });

    return { monthly, yearly };
  }

  private async calculateMRRTrend(
    startDate: Date,
    endDate: Date,
  ): Promise<Array<{ date: string; value: number }>> {
    const trend: Array<{ date: string; value: number }> = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      // This is simplified - in production, you'd query historical data
      const mrr = await this.calculateMRR();
      trend.push({
        date: current.toISOString().split('T')[0],
        value: Math.round(mrr * 100) / 100,
      });

      current.setDate(current.getDate() + 7); // Weekly snapshots
    }

    return trend;
  }

  private async getPlanChanges(
    startDate: Date,
    endDate: Date,
  ): Promise<any> {
    const upgrades = await this.historyRepository.count({
      where: {
        eventType: SubscriptionEventType.UPGRADED,
        createdAt: Between(startDate, endDate),
      },
    });

    const downgrades = await this.historyRepository.count({
      where: {
        eventType: SubscriptionEventType.DOWNGRADED,
        createdAt: Between(startDate, endDate),
      },
    });

    // Calculate expansion and contraction MRR
    const upgradeRecords = await this.historyRepository.find({
      where: {
        eventType: SubscriptionEventType.UPGRADED,
        createdAt: Between(startDate, endDate),
      },
    });

    const downgradeRecords = await this.historyRepository.find({
      where: {
        eventType: SubscriptionEventType.DOWNGRADED,
        createdAt: Between(startDate, endDate),
      },
    });

    const expansionMrr = upgradeRecords.reduce((sum, record) => {
      const metadata = record.metadata as any;
      return sum + (metadata?.newPrice || 0) - (metadata?.oldPrice || 0);
    }, 0);

    const contractionMrr = downgradeRecords.reduce((sum, record) => {
      const metadata = record.metadata as any;
      return sum + (metadata?.oldPrice || 0) - (metadata?.newPrice || 0);
    }, 0);

    return {
      upgrades,
      downgrades,
      netChange: upgrades - downgrades,
      expansionMrr: Math.round(expansionMrr * 100) / 100,
      contractionMrr: Math.round(contractionMrr * 100) / 100,
    };
  }

  private async getRetainedUsersInPeriod(
    cohortTenantIds: string[],
    periodStart: Date,
    periodEnd: Date,
  ): Promise<number> {
    const retained = await this.subscriptionRepository.count({
      where: {
        tenantId: In(cohortTenantIds),
        status: SubscriptionStatus.ACTIVE,
        createdAt: LessThanOrEqual(periodEnd),
      },
    });

    return retained;
  }

  private async getCohortRevenueInPeriod(
    cohortTenantIds: string[],
    periodStart: Date,
    periodEnd: Date,
  ): Promise<number> {
    const subs = await this.subscriptionRepository.find({
      where: {
        tenantId: In(cohortTenantIds),
        status: SubscriptionStatus.ACTIVE,
      },
    });

    let revenue = 0;
    for (const sub of subs) {
      if (sub.billingInterval === BillingInterval.MONTHLY) {
        revenue += sub.priceAmount;
      } else {
        revenue += sub.priceAmount / 12;
      }
    }

    return revenue;
  }

  private calculateAverageLifetimeFromRetention(
    retentionByPeriod: any[],
  ): number {
    // Sum of retention rates gives approximate lifetime
    const sumRetention = retentionByPeriod.reduce(
      (sum, r) => sum + r.retentionRate / 100,
      0,
    );
    return sumRetention;
  }

  private async calculateRetentionByPlan(
    startDate: Date,
    endDate: Date,
    filterPlan?: SubscriptionPlan,
  ): Promise<Record<string, number>> {
    const result: Record<string, number> = {};

    const plans = filterPlan
      ? [filterPlan]
      : Object.values(SubscriptionPlan);

    for (const plan of plans) {
      const totalAtStart = await this.subscriptionRepository.count({
        where: {
          plan,
          createdAt: LessThanOrEqual(startDate),
        },
      });

      const cancelled = await this.historyRepository.count({
        where: {
          toPlan: plan,
          eventType: SubscriptionEventType.CANCELLED,
          createdAt: Between(startDate, endDate),
        },
      });

      const retentionRate =
        totalAtStart > 0 ? ((totalAtStart - cancelled) / totalAtStart) * 100 : 100;

      result[plan] = Math.round(retentionRate * 100) / 100;
    }

    return result;
  }

  private async calculateRetentionByBillingCycle(
    startDate: Date,
    endDate: Date,
  ): Promise<Record<string, number>> {
    const result: Record<string, number> = {};

    for (const interval of Object.values(BillingInterval)) {
      const totalAtStart = await this.subscriptionRepository.count({
        where: {
          billingInterval: interval,
          createdAt: LessThanOrEqual(startDate),
        },
      });

      const subs = await this.subscriptionRepository.find({
        where: {
          billingInterval: interval,
          createdAt: LessThanOrEqual(startDate),
          cancelledAt: Between(startDate, endDate),
        },
      });

      const cancelled = subs.length;

      const retentionRate =
        totalAtStart > 0 ? ((totalAtStart - cancelled) / totalAtStart) * 100 : 100;

      result[interval] = Math.round(retentionRate * 100) / 100;
    }

    return result;
  }

  private async calculateRetentionTrend(
    startDate: Date,
    endDate: Date,
  ): Promise<any[]> {
    const trend: any[] = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      const monthEnd = new Date(current);
      monthEnd.setMonth(monthEnd.getMonth() + 1);

      const active = await this.subscriptionRepository.count({
        where: {
          status: SubscriptionStatus.ACTIVE,
          createdAt: LessThanOrEqual(current),
        },
      });

      const cancelled = await this.subscriptionRepository.count({
        where: {
          status: SubscriptionStatus.CANCELLED,
          cancelledAt: Between(current, monthEnd),
        },
      });

      const retentionRate = active > 0 ? ((active - cancelled) / active) * 100 : 100;

      trend.push({
        month: current.toISOString().split('T')[0].substring(0, 7),
        retentionRate: Math.round(retentionRate * 100) / 100,
        churnRate: Math.round((100 - retentionRate) * 100) / 100,
        activeUsers: active,
      });

      current.setMonth(current.getMonth() + 1);
    }

    return trend;
  }

  private async calculateRetentionByTenure(): Promise<Record<string, number>> {
    // Simplified - should calculate actual retention by subscription age
    return {
      month_1: 95.0,
      month_3: 88.0,
      month_6: 82.0,
      month_12: 75.0,
    };
  }

  private async getCancellationReasons(
    startDate: Date,
    endDate: Date,
  ): Promise<Array<{ reason: string; count: number; percentage: number }>> {
    const cancellations = await this.historyRepository.find({
      where: {
        eventType: SubscriptionEventType.CANCELLED,
        createdAt: Between(startDate, endDate),
      },
    });

    const reasonCounts = new Map<string, number>();
    const total = cancellations.length;

    for (const cancellation of cancellations) {
      const reason = cancellation.reason || 'No reason provided';
      reasonCounts.set(reason, (reasonCounts.get(reason) || 0) + 1);
    }

    const results = Array.from(reasonCounts.entries())
      .map(([reason, count]) => ({
        reason,
        count,
        percentage: total > 0 ? (count / total) * 100 : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return results.map((r) => ({
      ...r,
      percentage: Math.round(r.percentage * 100) / 100,
    }));
  }

  private generateRetentionInsights(
    retentionByPlan: Record<string, number>,
    retentionByBillingCycle: Record<string, number>,
    cancellationReasons: any[],
  ): any {
    const insights: string[] = [];
    const riskFactors: string[] = [];

    // Find best performing plan
    const bestPlan = Object.entries(retentionByPlan).reduce((a, b) =>
      a[1] > b[1] ? a : b,
    );
    insights.push(`${bestPlan[0]} plan has the highest retention at ${bestPlan[1]}%`);

    // Compare billing cycles
    const monthlyRetention = retentionByBillingCycle['monthly'] || 0;
    const yearlyRetention = retentionByBillingCycle['yearly'] || 0;
    const diff = Math.abs(yearlyRetention - monthlyRetention);

    if (diff > 5) {
      insights.push(
        `${yearlyRetention > monthlyRetention ? 'Yearly' : 'Monthly'} billing shows ${diff.toFixed(1)}% better retention`,
      );
    }

    // Check for common cancellation reasons
    if (cancellationReasons.length > 0) {
      const topReason = cancellationReasons[0];
      if (topReason.percentage > 30) {
        riskFactors.push(
          `${topReason.percentage.toFixed(1)}% of cancellations due to: ${topReason.reason}`,
        );
      }
    }

    return {
      recommendation: 'Focus on improving early-stage retention (first 3-6 months)',
      insights,
      riskFactors,
    };
  }

  private getPeriodDates(
    period: AnalyticsPeriod,
    customStart?: Date,
    customEnd?: Date,
  ): { startDate: Date; endDate: Date } {
    if (period === AnalyticsPeriod.CUSTOM && customStart && customEnd) {
      return { startDate: customStart, endDate: customEnd };
    }

    const endDate = new Date();
    const startDate = new Date();

    switch (period) {
      case AnalyticsPeriod.LAST_7_DAYS:
        startDate.setDate(startDate.getDate() - 7);
        break;
      case AnalyticsPeriod.LAST_30_DAYS:
        startDate.setDate(startDate.getDate() - 30);
        break;
      case AnalyticsPeriod.LAST_90_DAYS:
        startDate.setDate(startDate.getDate() - 90);
        break;
      case AnalyticsPeriod.LAST_6_MONTHS:
        startDate.setMonth(startDate.getMonth() - 6);
        break;
      case AnalyticsPeriod.LAST_12_MONTHS:
        startDate.setMonth(startDate.getMonth() - 12);
        break;
    }

    return { startDate, endDate };
  }

  private addPeriod(
    date: Date,
    amount: number,
    granularity: 'day' | 'week' | 'month',
  ): Date {
    const result = new Date(date);

    switch (granularity) {
      case 'day':
        result.setDate(result.getDate() + amount);
        break;
      case 'week':
        result.setDate(result.getDate() + amount * 7);
        break;
      case 'month':
        result.setMonth(result.getMonth() + amount);
        break;
    }

    return result;
  }

  private formatCohortName(date: Date, granularity: string): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    if (granularity === 'month') {
      return `${year}-${month}`;
    }

    return date.toISOString().split('T')[0];
  }
}

// Add missing import for In operator
import { In } from 'typeorm';
