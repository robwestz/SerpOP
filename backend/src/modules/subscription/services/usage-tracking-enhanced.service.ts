import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  UsageTracking,
  UsageFeatureType,
  UsagePeriodType,
} from '../entities/usage-tracking.entity';
import {
  UsageAlert,
  UsageAlertType,
  AlertSeverity,
  AlertStatus,
} from '../entities/usage-alert.entity';
import { Subscription } from '../entities/subscription.entity';
import {
  TrackUsageDto,
  GetUsageByFeatureDto,
  GetUsageReportDto,
  UsageByFeatureResponseDto,
  UsageReportResponseDto,
  GetUsagePredictionDto,
  UsagePredictionResponseDto,
  CheckQuotaDto,
  QuotaCheckResponseDto,
} from '../dto/usage-tracking.dto';

/**
 * Usage Tracking Enhanced Service
 * Provides advanced usage tracking with predictions, alerts, and analytics
 */
@Injectable()
export class UsageTrackingEnhancedService {
  private readonly logger = new Logger(UsageTrackingEnhancedService.name);

  // Alert thresholds
  private readonly ALERT_THRESHOLD_80 = 0.8;
  private readonly ALERT_THRESHOLD_90 = 0.9;
  private readonly ALERT_THRESHOLD_100 = 1.0;

  // Prediction confidence thresholds
  private readonly MIN_DATA_POINTS_FOR_PREDICTION = 7; // At least 7 days of data

  constructor(
    @InjectRepository(UsageTracking)
    private usageRepository: Repository<UsageTracking>,
    @InjectRepository(UsageAlert)
    private alertRepository: Repository<UsageAlert>,
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * ============================================================================
   * USAGE TRACKING
   * ============================================================================
   */

  /**
   * Track usage increment for a feature
   */
  async trackUsage(
    tenantId: string,
    dto: TrackUsageDto,
  ): Promise<UsageByFeatureResponseDto> {
    this.logger.debug(
      `Tracking usage for tenant ${tenantId}, feature ${dto.featureType}, increment ${dto.increment || 1}`,
    );

    // Get current subscription
    const subscription = await this.getCurrentSubscription(tenantId);

    // Get or create current period usage tracking
    const usageTracking = await this.getOrCreateCurrentPeriodUsage(
      tenantId,
      subscription.id,
      dto.featureType,
    );

    // Increment usage
    const increment = dto.increment || 1;
    usageTracking.usageCount += increment;
    usageTracking.lastUsageIncrement = new Date();

    // Update metadata if provided
    if (dto.metadata) {
      usageTracking.metadata = {
        ...usageTracking.metadata,
        lastIncrement: dto.metadata,
      };
    }

    // Update peak usage
    if (usageTracking.usageCount > usageTracking.peakUsage) {
      usageTracking.peakUsage = usageTracking.usageCount;
      usageTracking.peakUsageTimestamp = new Date();
    }

    // Calculate usage percentage
    if (!usageTracking.isUnlimited) {
      usageTracking.usagePercentage =
        (usageTracking.usageCount / usageTracking.usageLimit) * 100;
    }

    // Calculate overage if applicable
    if (!usageTracking.isUnlimited && usageTracking.usageCount > usageTracking.usageLimit) {
      usageTracking.overageCount =
        usageTracking.usageCount - usageTracking.usageLimit;
    }

    // Update average daily usage
    const daysInPeriod = this.calculateDaysInPeriod(
      usageTracking.periodStart,
      new Date(),
    );
    usageTracking.averageDailyUsage = usageTracking.usageCount / Math.max(1, daysInPeriod);

    // Update prediction
    await this.updateUsagePrediction(usageTracking);

    // Save usage tracking
    await this.usageRepository.save(usageTracking);

    // Check and trigger alerts
    await this.checkAndTriggerAlerts(usageTracking);

    // Emit event
    this.eventEmitter.emit('usage.tracked', {
      tenantId,
      featureType: dto.featureType,
      usageCount: usageTracking.usageCount,
      usagePercentage: usageTracking.usagePercentage,
    });

    return this.mapToUsageResponse(usageTracking);
  }

  /**
   * Get usage by feature
   */
  async getUsageByFeature(
    tenantId: string,
    dto: GetUsageByFeatureDto,
  ): Promise<UsageByFeatureResponseDto> {
    const subscription = await this.getCurrentSubscription(tenantId);

    const periodType = dto.periodType || UsagePeriodType.MONTHLY;
    const periodStart =
      dto.periodStart || this.getPeriodStart(periodType, subscription);

    const usageTracking = await this.usageRepository.findOne({
      where: {
        tenantId,
        featureType: dto.featureType,
        periodType,
        periodStart: MoreThanOrEqual(periodStart),
      },
      order: { periodStart: 'DESC' },
    });

    if (!usageTracking) {
      // Return empty usage if not found
      return this.createEmptyUsageResponse(
        tenantId,
        dto.featureType,
        subscription,
      );
    }

    return this.mapToUsageResponse(usageTracking);
  }

  /**
   * Get comprehensive usage report
   */
  async getUsageReport(
    tenantId: string,
    dto: GetUsageReportDto,
  ): Promise<UsageReportResponseDto> {
    const subscription = await this.getCurrentSubscription(tenantId);

    const periodType = dto.periodType || UsagePeriodType.MONTHLY;
    const startDate =
      dto.startDate || this.getPeriodStart(periodType, subscription);
    const endDate = dto.endDate || new Date();

    // Get all usage tracking for the period
    let query = this.usageRepository
      .createQueryBuilder('usage')
      .where('usage.tenantId = :tenantId', { tenantId })
      .andWhere('usage.periodStart >= :startDate', { startDate })
      .andWhere('usage.periodEnd <= :endDate', { endDate });

    if (dto.features && dto.features.length > 0) {
      query = query.andWhere('usage.featureType IN (:...features)', {
        features: dto.features,
      });
    }

    const usageRecords = await query.getMany();

    // Map to response format
    const features = usageRecords.map((record) =>
      this.mapToUsageResponse(record),
    );

    // Calculate summary
    const summary = this.calculateUsageSummary(features);

    // Generate insights
    const insights = await this.generateUsageInsights(
      tenantId,
      features,
      subscription,
      dto.includePredictions,
    );

    return {
      reportStart: startDate,
      reportEnd: endDate,
      periodType,
      features,
      summary,
      insights,
    };
  }

  /**
   * ============================================================================
   * USAGE PREDICTION
   * ============================================================================
   */

  /**
   * Get usage prediction for a feature
   */
  async getUsagePrediction(
    tenantId: string,
    dto: GetUsagePredictionDto,
  ): Promise<UsagePredictionResponseDto> {
    this.logger.debug(
      `Calculating usage prediction for tenant ${tenantId}, feature ${dto.featureType}`,
    );

    const subscription = await this.getCurrentSubscription(tenantId);

    // Get historical usage data
    const historicalData = await this.getHistoricalUsageData(
      tenantId,
      dto.featureType,
      30, // Last 30 days
    );

    if (historicalData.length < this.MIN_DATA_POINTS_FOR_PREDICTION) {
      throw new NotFoundException(
        'Not enough historical data for prediction. Need at least 7 days of usage data.',
      );
    }

    // Get current usage
    const currentUsage = await this.getUsageByFeature(tenantId, {
      featureType: dto.featureType,
    });

    const algorithm = dto.algorithm || 'linear';
    const daysAhead = dto.daysAhead || 30;

    // Perform prediction based on algorithm
    let predictedUsage: number;
    let confidenceScore: number;
    let predictionTimeline: Array<{ date: string; predicted: number }>;

    switch (algorithm) {
      case 'exponential':
        ({ predictedUsage, confidenceScore, predictionTimeline } =
          this.exponentialPrediction(
            historicalData,
            currentUsage,
            daysAhead,
          ));
        break;
      case 'moving_average':
        ({ predictedUsage, confidenceScore, predictionTimeline } =
          this.movingAveragePrediction(
            historicalData,
            currentUsage,
            daysAhead,
          ));
        break;
      case 'linear':
      default:
        ({ predictedUsage, confidenceScore, predictionTimeline } =
          this.linearPrediction(historicalData, currentUsage, daysAhead));
        break;
    }

    const predictedUsagePercentage = currentUsage.isUnlimited
      ? 0
      : (predictedUsage / currentUsage.usageLimit) * 100;

    const willExceedLimit =
      !currentUsage.isUnlimited && predictedUsage > currentUsage.usageLimit;

    // Calculate when limit will be reached
    let estimatedLimitReachDate: Date | null = null;
    let daysUntilLimitReached: number | null = null;

    if (willExceedLimit && currentUsage.averageDailyUsage > 0) {
      const remainingUsage = currentUsage.usageLimit - currentUsage.currentUsage;
      daysUntilLimitReached = Math.ceil(
        remainingUsage / currentUsage.averageDailyUsage,
      );
      estimatedLimitReachDate = new Date();
      estimatedLimitReachDate.setDate(
        estimatedLimitReachDate.getDate() + daysUntilLimitReached,
      );
    }

    // Generate recommendation
    const recommendation = this.generatePredictionRecommendation(
      willExceedLimit,
      currentUsage,
      subscription,
    );

    return {
      featureType: dto.featureType,
      currentUsage: currentUsage.currentUsage,
      usageLimit: currentUsage.usageLimit,
      predictedUsage: Math.round(predictedUsage),
      predictedUsagePercentage: Math.round(predictedUsagePercentage * 100) / 100,
      willExceedLimit,
      estimatedLimitReachDate,
      daysUntilLimitReached,
      averageDailyUsage: currentUsage.averageDailyUsage,
      algorithm,
      confidenceScore,
      predictionTimeline,
      recommendation,
    };
  }

  /**
   * ============================================================================
   * QUOTA CHECKING
   * ============================================================================
   */

  /**
   * Check if quota allows the requested amount
   */
  async checkQuota(
    tenantId: string,
    dto: CheckQuotaDto,
  ): Promise<QuotaCheckResponseDto> {
    const currentUsage = await this.getUsageByFeature(tenantId, {
      featureType: dto.featureType,
    });

    const requestedAmount = dto.amount || 1;
    const wouldExceed =
      !currentUsage.isUnlimited &&
      currentUsage.currentUsage + requestedAmount > currentUsage.usageLimit;

    return {
      allowed: currentUsage.isUnlimited || !wouldExceed,
      featureType: dto.featureType,
      currentUsage: currentUsage.currentUsage,
      usageLimit: currentUsage.usageLimit,
      remaining: currentUsage.remaining,
      requestedAmount,
      message: wouldExceed
        ? `Quota exceeded. Upgrade required.`
        : `Quota available`,
      upgradeRequired: wouldExceed ? 'Please upgrade your plan' : null,
    };
  }

  /**
   * Check if usage limit is exceeded
   */
  async checkLimitExceeded(
    tenantId: string,
    featureType: UsageFeatureType,
  ): Promise<boolean> {
    const usage = await this.getUsageByFeature(tenantId, { featureType });
    return usage.isOverLimit;
  }

  /**
   * ============================================================================
   * ALERTS
   * ============================================================================
   */

  /**
   * Get active alerts for tenant
   */
  async getActiveAlerts(tenantId: string): Promise<UsageAlert[]> {
    return this.alertRepository.find({
      where: {
        tenantId,
        status: AlertStatus.PENDING,
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(
    alertId: string,
    userId: string,
  ): Promise<UsageAlert> {
    const alert = await this.alertRepository.findOne({ where: { id: alertId } });
    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedBy = userId;
    alert.acknowledgedAt = new Date();

    return this.alertRepository.save(alert);
  }

  /**
   * ============================================================================
   * PRIVATE HELPER METHODS
   * ============================================================================
   */

  private async getCurrentSubscription(tenantId: string): Promise<Subscription> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (!subscription) {
      throw new NotFoundException('No subscription found for tenant');
    }

    return subscription;
  }

  private async getOrCreateCurrentPeriodUsage(
    tenantId: string,
    subscriptionId: string,
    featureType: UsageFeatureType,
  ): Promise<UsageTracking> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id: subscriptionId },
    });

    const periodStart = subscription.currentPeriodStart;
    const periodEnd = subscription.currentPeriodEnd;

    let usage = await this.usageRepository.findOne({
      where: {
        tenantId,
        subscriptionId,
        featureType,
        periodType: UsagePeriodType.BILLING_CYCLE,
        periodStart: MoreThanOrEqual(periodStart),
      },
    });

    if (!usage) {
      // Get limit from subscription
      const limit = this.getFeatureLimit(subscription, featureType);

      usage = this.usageRepository.create({
        tenantId,
        subscriptionId,
        featureType,
        periodType: UsagePeriodType.BILLING_CYCLE,
        periodStart,
        periodEnd,
        usageCount: 0,
        usageLimit: limit,
        isUnlimited: limit === -1,
        isOverageAllowed: false,
        usagePercentage: 0,
        averageDailyUsage: 0,
        peakUsage: 0,
      });

      usage = await this.usageRepository.save(usage);
    }

    return usage;
  }

  private getFeatureLimit(
    subscription: Subscription,
    featureType: UsageFeatureType,
  ): number {
    const mapping: Record<UsageFeatureType, keyof Subscription> = {
      [UsageFeatureType.USERS]: 'maxUsers',
      [UsageFeatureType.PROJECTS]: 'maxProjects',
      [UsageFeatureType.KEYWORDS]: 'maxKeywords',
      [UsageFeatureType.PAGES]: 'maxPages',
      [UsageFeatureType.BACKLINKS]: 'maxBacklinks',
      [UsageFeatureType.COMPETITORS]: 'maxCompetitors',
      [UsageFeatureType.API_CALLS]: 'maxApiCallsPerMonth',
      [UsageFeatureType.CUSTOM_REPORTS]: 'maxApiCallsPerMonth', // Default
      [UsageFeatureType.EXPORTS]: 'maxApiCallsPerMonth', // Default
      [UsageFeatureType.KEYWORD_TRACKING]: 'maxKeywords',
      [UsageFeatureType.RANK_TRACKING]: 'maxKeywords',
      [UsageFeatureType.BACKLINK_MONITORING]: 'maxBacklinks',
      [UsageFeatureType.SITE_AUDITS]: 'maxProjects',
    };

    const field = mapping[featureType];
    return (subscription[field] as number) || 0;
  }

  private async checkAndTriggerAlerts(usage: UsageTracking): Promise<void> {
    if (usage.isUnlimited) return;

    const percentage = usage.usagePercentage / 100;

    // Check 80% threshold
    if (
      percentage >= this.ALERT_THRESHOLD_80 &&
      !usage.alertThreshold80Triggered
    ) {
      await this.createAlert(
        usage,
        UsageAlertType.THRESHOLD_80,
        AlertSeverity.WARNING,
        `${usage.featureType} usage is at 80% of your limit`,
      );
      usage.alertThreshold80Triggered = true;
      await this.usageRepository.save(usage);
    }

    // Check 90% threshold
    if (
      percentage >= this.ALERT_THRESHOLD_90 &&
      !usage.alertThreshold90Triggered
    ) {
      await this.createAlert(
        usage,
        UsageAlertType.THRESHOLD_90,
        AlertSeverity.WARNING,
        `${usage.featureType} usage is at 90% of your limit`,
      );
      usage.alertThreshold90Triggered = true;
      await this.usageRepository.save(usage);
    }

    // Check 100% threshold
    if (
      percentage >= this.ALERT_THRESHOLD_100 &&
      !usage.alertThreshold100Triggered
    ) {
      await this.createAlert(
        usage,
        UsageAlertType.THRESHOLD_100,
        AlertSeverity.CRITICAL,
        `${usage.featureType} usage has reached your limit`,
      );
      usage.alertThreshold100Triggered = true;
      await this.usageRepository.save(usage);
    }

    // Check for predicted overage
    if (
      usage.predictedEndOfPeriodUsage > usage.usageLimit &&
      percentage < this.ALERT_THRESHOLD_100
    ) {
      const existingAlert = await this.alertRepository.findOne({
        where: {
          tenantId: usage.tenantId,
          featureType: usage.featureType,
          alertType: UsageAlertType.PREDICTED_OVERAGE,
          status: AlertStatus.PENDING,
        },
      });

      if (!existingAlert) {
        await this.createAlert(
          usage,
          UsageAlertType.PREDICTED_OVERAGE,
          AlertSeverity.WARNING,
          `${usage.featureType} is predicted to exceed limits before period end`,
        );
      }
    }
  }

  private async createAlert(
    usage: UsageTracking,
    alertType: UsageAlertType,
    severity: AlertSeverity,
    message: string,
  ): Promise<void> {
    const daysUntilReset = this.calculateDaysInPeriod(
      new Date(),
      usage.periodEnd,
    );

    const alert = this.alertRepository.create({
      tenantId: usage.tenantId,
      usageTrackingId: usage.id,
      featureType: usage.featureType,
      alertType,
      severity,
      status: AlertStatus.PENDING,
      message,
      currentUsage: usage.usageCount,
      usageLimit: usage.usageLimit,
      usagePercentage: usage.usagePercentage,
      predictedUsage: usage.predictedEndOfPeriodUsage,
      daysUntilReset,
      recommendedAction:
        severity === AlertSeverity.CRITICAL
          ? 'Consider upgrading your plan immediately'
          : 'Monitor usage and consider upgrading if needed',
    });

    await this.alertRepository.save(alert);

    // Emit event
    this.eventEmitter.emit('usage.alert.created', {
      alert,
      tenantId: usage.tenantId,
      severity,
    });
  }

  private async updateUsagePrediction(usage: UsageTracking): Promise<void> {
    const daysElapsed = this.calculateDaysInPeriod(
      usage.periodStart,
      new Date(),
    );
    const totalDays = this.calculateDaysInPeriod(
      usage.periodStart,
      usage.periodEnd,
    );

    if (daysElapsed === 0 || usage.isUnlimited) {
      usage.predictedEndOfPeriodUsage = usage.usageCount;
      return;
    }

    // Simple linear prediction
    const dailyRate = usage.usageCount / daysElapsed;
    usage.predictedEndOfPeriodUsage = Math.round(dailyRate * totalDays);
  }

  private async getHistoricalUsageData(
    tenantId: string,
    featureType: UsageFeatureType,
    days: number,
  ): Promise<Array<{ date: Date; usage: number }>> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const records = await this.usageRepository.find({
      where: {
        tenantId,
        featureType,
        periodStart: MoreThanOrEqual(startDate),
      },
      order: { periodStart: 'ASC' },
    });

    return records.map((r) => ({
      date: r.periodStart,
      usage: r.usageCount,
    }));
  }

  private linearPrediction(
    historicalData: Array<{ date: Date; usage: number }>,
    currentUsage: UsageByFeatureResponseDto,
    daysAhead: number,
  ): { predictedUsage: number; confidenceScore: number; predictionTimeline: any[] } {
    // Simple linear regression
    const avgDailyUsage = currentUsage.averageDailyUsage;
    const daysRemaining = currentUsage.daysRemaining;
    const predictedUsage =
      currentUsage.currentUsage + avgDailyUsage * Math.min(daysAhead, daysRemaining);

    const confidenceScore = Math.min(
      0.95,
      historicalData.length / this.MIN_DATA_POINTS_FOR_PREDICTION,
    );

    const predictionTimeline = this.generatePredictionTimeline(
      currentUsage.currentUsage,
      avgDailyUsage,
      daysAhead,
    );

    return { predictedUsage, confidenceScore, predictionTimeline };
  }

  private exponentialPrediction(
    historicalData: Array<{ date: Date; usage: number }>,
    currentUsage: UsageByFeatureResponseDto,
    daysAhead: number,
  ): { predictedUsage: number; confidenceScore: number; predictionTimeline: any[] } {
    // Exponential smoothing with alpha = 0.3
    const alpha = 0.3;
    let smoothed = historicalData[0]?.usage || currentUsage.currentUsage;

    for (let i = 1; i < historicalData.length; i++) {
      smoothed = alpha * historicalData[i].usage + (1 - alpha) * smoothed;
    }

    const growthRate =
      historicalData.length > 1
        ? (historicalData[historicalData.length - 1].usage - historicalData[0].usage) /
          historicalData[0].usage /
          historicalData.length
        : 0;

    const predictedUsage = smoothed * Math.pow(1 + growthRate, daysAhead);

    const confidenceScore = Math.min(
      0.90,
      historicalData.length / (this.MIN_DATA_POINTS_FOR_PREDICTION * 2),
    );

    const predictionTimeline = this.generateExponentialTimeline(
      smoothed,
      growthRate,
      daysAhead,
    );

    return { predictedUsage, confidenceScore, predictionTimeline };
  }

  private movingAveragePrediction(
    historicalData: Array<{ date: Date; usage: number }>,
    currentUsage: UsageByFeatureResponseDto,
    daysAhead: number,
  ): { predictedUsage: number; confidenceScore: number; predictionTimeline: any[] } {
    const window = Math.min(7, historicalData.length);
    const recentData = historicalData.slice(-window);
    const avgUsage =
      recentData.reduce((sum, d) => sum + d.usage, 0) / recentData.length;

    const dailyIncrease = window > 1
      ? (recentData[recentData.length - 1].usage - recentData[0].usage) / (window - 1)
      : currentUsage.averageDailyUsage;

    const predictedUsage = avgUsage + dailyIncrease * daysAhead;

    const confidenceScore = Math.min(
      0.85,
      window / this.MIN_DATA_POINTS_FOR_PREDICTION,
    );

    const predictionTimeline = this.generatePredictionTimeline(
      currentUsage.currentUsage,
      dailyIncrease,
      daysAhead,
    );

    return { predictedUsage, confidenceScore, predictionTimeline };
  }

  private generatePredictionTimeline(
    currentUsage: number,
    dailyRate: number,
    days: number,
  ): Array<{ date: string; predicted: number }> {
    const timeline: Array<{ date: string; predicted: number }> = [];
    const today = new Date();

    for (let i = 0; i <= Math.min(days, 30); i += Math.ceil(days / 10)) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const predicted = Math.round(currentUsage + dailyRate * i);

      timeline.push({
        date: date.toISOString().split('T')[0],
        predicted,
      });
    }

    return timeline;
  }

  private generateExponentialTimeline(
    baseUsage: number,
    growthRate: number,
    days: number,
  ): Array<{ date: string; predicted: number }> {
    const timeline: Array<{ date: string; predicted: number }> = [];
    const today = new Date();

    for (let i = 0; i <= Math.min(days, 30); i += Math.ceil(days / 10)) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const predicted = Math.round(baseUsage * Math.pow(1 + growthRate, i));

      timeline.push({
        date: date.toISOString().split('T')[0],
        predicted,
      });
    }

    return timeline;
  }

  private generatePredictionRecommendation(
    willExceedLimit: boolean,
    currentUsage: UsageByFeatureResponseDto,
    subscription: Subscription,
  ): { recommendation: string; alternativePlan?: string; potentialSavings?: number } {
    if (!willExceedLimit) {
      return {
        recommendation: 'Your current plan is sufficient for predicted usage',
      };
    }

    // Suggest upgrade
    const planHierarchy = ['free', 'pro', 'business', 'enterprise', 'white_label'];
    const currentIndex = planHierarchy.indexOf(subscription.plan);
    const nextPlan = planHierarchy[currentIndex + 1];

    return {
      recommendation: `Upgrade to ${nextPlan} plan to avoid overage`,
      alternativePlan: nextPlan,
      potentialSavings: 0, // Could calculate overage fees vs upgrade cost
    };
  }

  private calculateUsageSummary(features: UsageByFeatureResponseDto[]): any {
    if (features.length === 0) {
      return {
        totalApiCalls: 0,
        totalKeywords: 0,
        totalProjects: 0,
        mostUsedFeature: null,
        leastUsedFeature: null,
        averageUsagePercentage: 0,
        featuresNearingLimit: 0,
        featuresOverLimit: 0,
      };
    }

    const apiCalls = features.find((f) => f.featureType === UsageFeatureType.API_CALLS);
    const keywords = features.find((f) => f.featureType === UsageFeatureType.KEYWORDS);
    const projects = features.find((f) => f.featureType === UsageFeatureType.PROJECTS);

    const sortedByUsage = [...features].sort(
      (a, b) => b.usagePercentage - a.usagePercentage,
    );

    return {
      totalApiCalls: apiCalls?.currentUsage || 0,
      totalKeywords: keywords?.currentUsage || 0,
      totalProjects: projects?.currentUsage || 0,
      mostUsedFeature: sortedByUsage[0]?.featureType,
      leastUsedFeature: sortedByUsage[sortedByUsage.length - 1]?.featureType,
      averageUsagePercentage:
        features.reduce((sum, f) => sum + f.usagePercentage, 0) / features.length,
      featuresNearingLimit: features.filter((f) => f.usagePercentage >= 80).length,
      featuresOverLimit: features.filter((f) => f.isOverLimit).length,
    };
  }

  private async generateUsageInsights(
    tenantId: string,
    features: UsageByFeatureResponseDto[],
    subscription: Subscription,
    includePredictions?: boolean,
  ): Promise<any> {
    const recommendations: string[] = [];
    const warnings: string[] = [];
    const trends: any[] = [];

    for (const feature of features) {
      if (feature.isOverLimit) {
        warnings.push(
          `${feature.featureType} is over limit. Immediate action required.`,
        );
        recommendations.push(
          `Upgrade your plan or reduce ${feature.featureType} usage`,
        );
      } else if (feature.usagePercentage >= 80) {
        warnings.push(
          `${feature.featureType} is at ${feature.usagePercentage.toFixed(1)}% of limit`,
        );
      }

      // Determine trend
      const trendDirection =
        feature.predictedEndOfPeriodUsage > feature.currentUsage * 1.1
          ? 'increasing'
          : feature.predictedEndOfPeriodUsage < feature.currentUsage * 0.9
          ? 'decreasing'
          : 'stable';

      const changePercentage =
        ((feature.predictedEndOfPeriodUsage - feature.currentUsage) /
          Math.max(1, feature.currentUsage)) *
        100;

      trends.push({
        featureType: feature.featureType,
        trend: trendDirection,
        changePercentage: Math.round(changePercentage),
      });
    }

    return {
      recommendations,
      warnings,
      trends,
    };
  }

  private mapToUsageResponse(usage: UsageTracking): UsageByFeatureResponseDto {
    const daysRemaining = this.calculateDaysInPeriod(new Date(), usage.periodEnd);

    return {
      featureType: usage.featureType,
      currentUsage: usage.usageCount,
      usageLimit: usage.usageLimit,
      remaining: usage.remainingUsage,
      usagePercentage: usage.usagePercentage,
      isUnlimited: usage.isUnlimited,
      isOverLimit: usage.isOverLimit,
      periodStart: usage.periodStart,
      periodEnd: usage.periodEnd,
      daysRemaining,
      predictedEndOfPeriodUsage: usage.predictedEndOfPeriodUsage,
      averageDailyUsage: usage.averageDailyUsage,
      peakUsage: usage.peakUsage,
      peakUsageTimestamp: usage.peakUsageTimestamp,
    };
  }

  private createEmptyUsageResponse(
    tenantId: string,
    featureType: UsageFeatureType,
    subscription: Subscription,
  ): UsageByFeatureResponseDto {
    const limit = this.getFeatureLimit(subscription, featureType);

    return {
      featureType,
      currentUsage: 0,
      usageLimit: limit,
      remaining: limit === -1 ? -1 : limit,
      usagePercentage: 0,
      isUnlimited: limit === -1,
      isOverLimit: false,
      periodStart: subscription.currentPeriodStart,
      periodEnd: subscription.currentPeriodEnd,
      daysRemaining: this.calculateDaysInPeriod(
        new Date(),
        subscription.currentPeriodEnd,
      ),
      predictedEndOfPeriodUsage: 0,
      averageDailyUsage: 0,
      peakUsage: 0,
      peakUsageTimestamp: null,
    };
  }

  private getPeriodStart(
    periodType: UsagePeriodType,
    subscription: Subscription,
  ): Date {
    if (periodType === UsagePeriodType.BILLING_CYCLE) {
      return subscription.currentPeriodStart;
    }

    const now = new Date();
    switch (periodType) {
      case UsagePeriodType.DAILY:
        now.setHours(0, 0, 0, 0);
        return now;
      case UsagePeriodType.WEEKLY:
        now.setDate(now.getDate() - now.getDay());
        now.setHours(0, 0, 0, 0);
        return now;
      case UsagePeriodType.MONTHLY:
        now.setDate(1);
        now.setHours(0, 0, 0, 0);
        return now;
      default:
        return subscription.currentPeriodStart;
    }
  }

  private calculateDaysInPeriod(start: Date, end: Date): number {
    const diff = end.getTime() - start.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }
}
