import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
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
  UpgradeSubscriptionDto,
  DowngradeSubscriptionDto,
  PauseSubscriptionDto,
  ResumeSubscriptionDto,
  CancelSubscriptionDto,
  ReactivateSubscriptionDto,
  CalculateProrationDto,
  ProrationResponseDto,
  StartTrialDto,
  SubscriptionChangePreviewDto,
} from '../dto/subscription-lifecycle.dto';
import { PLAN_DEFINITIONS } from '../subscription.service';

/**
 * Subscription Lifecycle Service
 * Handles complex subscription lifecycle operations including upgrades, downgrades,
 * pauses, cancellations, and proration calculations
 */
@Injectable()
export class SubscriptionLifecycleService {
  private readonly logger = new Logger(SubscriptionLifecycleService.name);

  // Grace period in days before subscription expires
  private readonly GRACE_PERIOD_DAYS = 7;

  // Maximum pause duration in days
  private readonly MAX_PAUSE_DAYS = 90;

  // Plan hierarchy for upgrade/downgrade detection
  private readonly PLAN_HIERARCHY = [
    SubscriptionPlan.FREE,
    SubscriptionPlan.PRO,
    SubscriptionPlan.BUSINESS,
    SubscriptionPlan.ENTERPRISE,
    SubscriptionPlan.WHITE_LABEL,
  ];

  constructor(
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    @InjectRepository(SubscriptionHistory)
    private historyRepository: Repository<SubscriptionHistory>,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * ============================================================================
   * UPGRADE SUBSCRIPTION
   * ============================================================================
   */

  /**
   * Upgrade subscription with proration
   */
  async upgradeSubscription(
    tenantId: string,
    dto: UpgradeSubscriptionDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Upgrading subscription for tenant ${tenantId} to ${dto.targetPlan}`);

    const subscription = await this.getCurrentSubscription(tenantId);

    // Validate upgrade
    if (!this.isUpgrade(subscription.plan, dto.targetPlan)) {
      throw new BadRequestException(
        `Target plan ${dto.targetPlan} is not an upgrade from ${subscription.plan}`,
      );
    }

    const oldPlan = subscription.plan;
    const oldPrice = subscription.priceAmount;

    // Calculate proration if enabled
    let prorationAmount = 0;
    if (dto.prorate !== false) {
      const proration = await this.calculateProration(tenantId, {
        targetPlan: dto.targetPlan,
        targetBillingInterval: dto.billingInterval || subscription.billingInterval,
      });
      prorationAmount = proration.immediateCharge;
    }

    // Update subscription
    const targetInterval = dto.billingInterval || subscription.billingInterval;
    const planDef = PLAN_DEFINITIONS[dto.targetPlan];
    const newPrice =
      targetInterval === BillingInterval.MONTHLY
        ? planDef.monthlyPrice
        : planDef.yearlyPrice;

    subscription.plan = dto.targetPlan;
    subscription.billingInterval = targetInterval;
    subscription.priceAmount = newPrice;
    Object.assign(subscription, planDef.limits);

    // If proration, charge immediately and reset period
    if (dto.prorate !== false) {
      subscription.currentPeriodStart = new Date();
      subscription.currentPeriodEnd = this.calculatePeriodEnd(targetInterval);
    }

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.UPGRADED,
      oldPlan,
      dto.targetPlan,
      userId,
      null,
      { prorationAmount, oldPrice, newPrice },
    );

    // Emit event
    this.eventEmitter.emit('subscription.upgraded', {
      subscription: updated,
      tenantId,
      oldPlan,
      newPlan: dto.targetPlan,
      prorationAmount,
    });

    this.logger.log(
      `Successfully upgraded subscription ${subscription.id} from ${oldPlan} to ${dto.targetPlan}`,
    );

    return updated;
  }

  /**
   * ============================================================================
   * DOWNGRADE SUBSCRIPTION
   * ============================================================================
   */

  /**
   * Downgrade subscription (typically at period end)
   */
  async downgradeSubscription(
    tenantId: string,
    dto: DowngradeSubscriptionDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Downgrading subscription for tenant ${tenantId} to ${dto.targetPlan}`);

    const subscription = await this.getCurrentSubscription(tenantId);

    // Validate downgrade
    if (!this.isDowngrade(subscription.plan, dto.targetPlan)) {
      throw new BadRequestException(
        `Target plan ${dto.targetPlan} is not a downgrade from ${subscription.plan}`,
      );
    }

    const oldPlan = subscription.plan;

    // Check if downgrade will affect data
    const dataImpact = await this.checkDataImpact(subscription, dto.targetPlan);
    if (dataImpact.hasImpact) {
      this.logger.warn(
        `Downgrade will affect data: ${dataImpact.warnings.join(', ')}`,
      );
    }

    const targetInterval = dto.billingInterval || subscription.billingInterval;
    const planDef = PLAN_DEFINITIONS[dto.targetPlan];
    const newPrice =
      targetInterval === BillingInterval.MONTHLY
        ? planDef.monthlyPrice
        : planDef.yearlyPrice;

    if (dto.applyAtPeriodEnd !== false) {
      // Schedule downgrade at period end
      subscription.metadata = {
        ...subscription.metadata,
        scheduledDowngrade: {
          targetPlan: dto.targetPlan,
          targetBillingInterval: targetInterval,
          scheduledAt: new Date(),
          effectiveDate: subscription.currentPeriodEnd,
          reason: dto.reason,
        },
      };

      this.logger.log(
        `Scheduled downgrade to ${dto.targetPlan} at period end (${subscription.currentPeriodEnd})`,
      );
    } else {
      // Apply downgrade immediately
      subscription.plan = dto.targetPlan;
      subscription.billingInterval = targetInterval;
      subscription.priceAmount = newPrice;
      Object.assign(subscription, planDef.limits);

      this.logger.log(`Applied downgrade to ${dto.targetPlan} immediately`);
    }

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.DOWNGRADED,
      oldPlan,
      dto.targetPlan,
      userId,
      dto.reason,
      {
        applyAtPeriodEnd: dto.applyAtPeriodEnd !== false,
        dataImpact: dataImpact.warnings,
      },
    );

    // Emit event
    this.eventEmitter.emit('subscription.downgraded', {
      subscription: updated,
      tenantId,
      oldPlan,
      newPlan: dto.targetPlan,
      immediate: dto.applyAtPeriodEnd === false,
    });

    return updated;
  }

  /**
   * ============================================================================
   * PAUSE & RESUME SUBSCRIPTION
   * ============================================================================
   */

  /**
   * Pause subscription temporarily
   */
  async pauseSubscription(
    tenantId: string,
    dto: PauseSubscriptionDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Pausing subscription for tenant ${tenantId}`);

    const subscription = await this.getCurrentSubscription(tenantId);

    if (subscription.status !== SubscriptionStatus.ACTIVE) {
      throw new BadRequestException('Only active subscriptions can be paused');
    }

    // Calculate resume date
    let resumeDate: Date;
    if (dto.resumeDate) {
      resumeDate = new Date(dto.resumeDate);
    } else {
      const pauseDays = dto.pauseDays || 30;
      if (pauseDays > this.MAX_PAUSE_DAYS) {
        throw new BadRequestException(
          `Pause duration cannot exceed ${this.MAX_PAUSE_DAYS} days`,
        );
      }
      resumeDate = new Date();
      resumeDate.setDate(resumeDate.getDate() + pauseDays);
    }

    // Validate resume date
    if (resumeDate <= new Date()) {
      throw new BadRequestException('Resume date must be in the future');
    }

    const previousStatus = subscription.status;
    subscription.status = SubscriptionStatus.SUSPENDED;
    subscription.metadata = {
      ...subscription.metadata,
      pausedAt: new Date(),
      resumeDate,
      pauseReason: dto.reason,
      retainData: dto.retainData !== false,
      previousStatus,
    };

    // Extend current period by pause duration
    const pauseDuration =
      resumeDate.getTime() - new Date().getTime();
    const newPeriodEnd = new Date(
      subscription.currentPeriodEnd.getTime() + pauseDuration,
    );
    subscription.currentPeriodEnd = newPeriodEnd;

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.SUSPENDED,
      subscription.plan,
      subscription.plan,
      userId,
      dto.reason,
      { resumeDate, pauseDuration: pauseDuration / (1000 * 60 * 60 * 24) },
    );

    // Emit event
    this.eventEmitter.emit('subscription.paused', {
      subscription: updated,
      tenantId,
      resumeDate,
    });

    this.logger.log(
      `Paused subscription ${subscription.id} until ${resumeDate}`,
    );

    return updated;
  }

  /**
   * Resume paused subscription
   */
  async resumeSubscription(
    tenantId: string,
    dto: ResumeSubscriptionDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Resuming subscription for tenant ${tenantId}`);

    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId, status: SubscriptionStatus.SUSPENDED },
    });

    if (!subscription) {
      throw new NotFoundException('No paused subscription found');
    }

    const previousStatus =
      subscription.metadata?.previousStatus || SubscriptionStatus.ACTIVE;
    subscription.status = previousStatus;

    // Clear pause metadata
    const { pausedAt, resumeDate, pauseReason, ...restMetadata } =
      subscription.metadata || {};
    subscription.metadata = restMetadata;

    // Handle immediate billing if requested
    if (dto.billImmediately) {
      subscription.currentPeriodStart = new Date();
      subscription.currentPeriodEnd = this.calculatePeriodEnd(
        subscription.billingInterval,
      );
    }

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.REACTIVATED,
      subscription.plan,
      subscription.plan,
      userId,
      'Resumed from pause',
      { billImmediately: dto.billImmediately },
    );

    // Emit event
    this.eventEmitter.emit('subscription.resumed', {
      subscription: updated,
      tenantId,
    });

    this.logger.log(`Resumed subscription ${subscription.id}`);

    return updated;
  }

  /**
   * ============================================================================
   * CANCEL & REACTIVATE SUBSCRIPTION
   * ============================================================================
   */

  /**
   * Cancel subscription
   */
  async cancelSubscription(
    tenantId: string,
    dto: CancelSubscriptionDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Cancelling subscription for tenant ${tenantId}`);

    const subscription = await this.getCurrentSubscription(tenantId);

    const cancelAtPeriodEnd = dto.cancelAtPeriodEnd !== false;

    if (cancelAtPeriodEnd) {
      // Schedule cancellation at period end
      subscription.cancelAtPeriodEnd = true;
      subscription.cancelledAt = new Date();
      subscription.metadata = {
        ...subscription.metadata,
        cancellationReason: dto.cancellationReason,
        feedback: dto.feedback,
        requestRefund: dto.requestRefund,
      };

      this.logger.log(
        `Scheduled cancellation at period end (${subscription.currentPeriodEnd})`,
      );
    } else {
      // Cancel immediately
      subscription.status = SubscriptionStatus.CANCELLED;
      subscription.cancelledAt = new Date();
      subscription.currentPeriodEnd = new Date();
      subscription.metadata = {
        ...subscription.metadata,
        cancellationReason: dto.cancellationReason,
        feedback: dto.feedback,
        requestRefund: dto.requestRefund,
        cancelledImmediately: true,
      };

      this.logger.log('Cancelled subscription immediately');
    }

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.CANCELLED,
      subscription.plan,
      subscription.plan,
      userId,
      dto.cancellationReason,
      {
        cancelAtPeriodEnd,
        feedback: dto.feedback,
        requestRefund: dto.requestRefund,
      },
    );

    // Emit event
    this.eventEmitter.emit('subscription.cancelled', {
      subscription: updated,
      tenantId,
      immediate: !cancelAtPeriodEnd,
      reason: dto.cancellationReason,
    });

    return updated;
  }

  /**
   * Reactivate cancelled subscription
   */
  async reactivateSubscription(
    tenantId: string,
    dto: ReactivateSubscriptionDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Reactivating subscription for tenant ${tenantId}`);

    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId, status: SubscriptionStatus.CANCELLED },
    });

    if (!subscription) {
      throw new NotFoundException('No cancelled subscription found');
    }

    // Determine plan and billing interval
    const plan = dto.plan || subscription.plan;
    const billingInterval =
      dto.billingInterval || subscription.billingInterval;

    const planDef = PLAN_DEFINITIONS[plan];
    const price =
      billingInterval === BillingInterval.MONTHLY
        ? planDef.monthlyPrice
        : planDef.yearlyPrice;

    subscription.status = SubscriptionStatus.ACTIVE;
    subscription.plan = plan;
    subscription.billingInterval = billingInterval;
    subscription.priceAmount = price;
    subscription.cancelAtPeriodEnd = false;
    subscription.cancelledAt = null;
    subscription.currentPeriodStart = new Date();
    subscription.currentPeriodEnd = this.calculatePeriodEnd(billingInterval);
    Object.assign(subscription, planDef.limits);

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.REACTIVATED,
      subscription.plan,
      plan,
      userId,
      'Subscription reactivated',
    );

    // Emit event
    this.eventEmitter.emit('subscription.reactivated', {
      subscription: updated,
      tenantId,
      plan,
    });

    this.logger.log(`Reactivated subscription ${subscription.id}`);

    return updated;
  }

  /**
   * ============================================================================
   * TRIAL MANAGEMENT
   * ============================================================================
   */

  /**
   * Start trial subscription
   */
  async startTrial(
    tenantId: string,
    dto: StartTrialDto,
    userId?: string,
  ): Promise<Subscription> {
    this.logger.log(`Starting trial for tenant ${tenantId} on plan ${dto.plan}`);

    // Check if tenant already has a subscription
    const existing = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (existing && existing.trialEndsAt) {
      throw new BadRequestException('Trial already used for this tenant');
    }

    const trialDays = dto.trialDays || 14;
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

    const planDef = PLAN_DEFINITIONS[dto.plan];

    const subscription = this.subscriptionRepository.create({
      tenantId,
      plan: dto.plan,
      billingInterval: BillingInterval.MONTHLY,
      status: SubscriptionStatus.TRIAL,
      priceAmount: 0, // No charge during trial
      currency: 'USD',
      trialEndsAt,
      currentPeriodStart: new Date(),
      currentPeriodEnd: trialEndsAt,
      ...planDef.limits,
      metadata: {
        autoConvert: dto.autoConvert !== false,
        paymentMethodId: dto.paymentMethodId,
      },
    });

    const saved = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.TRIAL_STARTED,
      null,
      dto.plan,
      userId,
      null,
      { trialDays, trialEndsAt },
    );

    // Emit event
    this.eventEmitter.emit('subscription.trial.started', {
      subscription: saved,
      tenantId,
      trialDays,
      trialEndsAt,
    });

    this.logger.log(
      `Started ${trialDays}-day trial for subscription ${subscription.id}`,
    );

    return saved;
  }

  /**
   * Convert trial to paid subscription
   */
  async convertTrial(tenantId: string, userId?: string): Promise<Subscription> {
    this.logger.log(`Converting trial to paid for tenant ${tenantId}`);

    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId, status: SubscriptionStatus.TRIAL },
    });

    if (!subscription) {
      throw new NotFoundException('No trial subscription found');
    }

    const planDef = PLAN_DEFINITIONS[subscription.plan];
    subscription.status = SubscriptionStatus.ACTIVE;
    subscription.priceAmount = planDef.monthlyPrice;
    subscription.currentPeriodStart = new Date();
    subscription.currentPeriodEnd = this.calculatePeriodEnd(
      subscription.billingInterval,
    );

    const updated = await this.subscriptionRepository.save(subscription);

    // Record history
    await this.recordHistory(
      subscription,
      SubscriptionEventType.TRIAL_ENDED,
      subscription.plan,
      subscription.plan,
      userId,
      'Trial converted to paid',
    );

    // Emit event
    this.eventEmitter.emit('subscription.trial.converted', {
      subscription: updated,
      tenantId,
    });

    return updated;
  }

  /**
   * ============================================================================
   * PRORATION CALCULATION
   * ============================================================================
   */

  /**
   * Calculate proration for plan change
   * Algorithm:
   * 1. Calculate credit for unused time on current plan
   * 2. Calculate cost for new plan for remaining period
   * 3. Return difference (positive = charge, negative = credit)
   */
  async calculateProration(
    tenantId: string,
    dto: CalculateProrationDto,
  ): Promise<ProrationResponseDto> {
    const subscription = await this.getCurrentSubscription(tenantId);

    const effectiveDate = dto.effectiveDate
      ? new Date(dto.effectiveDate)
      : new Date();

    const targetInterval =
      dto.targetBillingInterval || subscription.billingInterval;

    // Get plan pricing
    const currentPlanDef = PLAN_DEFINITIONS[subscription.plan];
    const targetPlanDef = PLAN_DEFINITIONS[dto.targetPlan];

    const currentPrice =
      subscription.billingInterval === BillingInterval.MONTHLY
        ? currentPlanDef.monthlyPrice
        : currentPlanDef.yearlyPrice;

    const targetPrice =
      targetInterval === BillingInterval.MONTHLY
        ? targetPlanDef.monthlyPrice
        : targetPlanDef.yearlyPrice;

    // Calculate time remaining
    const now = effectiveDate.getTime();
    const periodStart = subscription.currentPeriodStart.getTime();
    const periodEnd = subscription.currentPeriodEnd.getTime();
    const totalPeriodDuration = periodEnd - periodStart;
    const remainingDuration = periodEnd - now;

    const daysRemaining = Math.ceil(
      remainingDuration / (1000 * 60 * 60 * 24),
    );
    const totalDaysInPeriod = Math.ceil(
      totalPeriodDuration / (1000 * 60 * 60 * 24),
    );

    // Calculate daily rates
    const dailyRateOld = currentPrice / totalDaysInPeriod;
    const dailyRateNew = targetPrice / totalDaysInPeriod;

    // Calculate credit for unused time
    const creditAmount = dailyRateOld * daysRemaining;

    // Calculate cost for new plan for remaining time
    const newPlanCost = dailyRateNew * daysRemaining;

    // Calculate immediate charge (difference)
    const immediateCharge = Math.max(0, newPlanCost - creditAmount);

    // Next billing will be the full new plan price
    const nextBillingAmount = targetPrice;

    // Calculate next billing date based on new interval
    let nextBillingDate: Date;
    if (targetInterval === subscription.billingInterval) {
      // Same interval, use existing period end
      nextBillingDate = subscription.currentPeriodEnd;
    } else {
      // Different interval, calculate new period end from now
      nextBillingDate = this.calculatePeriodEnd(targetInterval);
    }

    const response: ProrationResponseDto = {
      creditAmount: Math.round(creditAmount * 100) / 100,
      newPlanCost: Math.round(newPlanCost * 100) / 100,
      immediateCharge: Math.round(immediateCharge * 100) / 100,
      nextBillingAmount: Math.round(nextBillingAmount * 100) / 100,
      nextBillingDate,
      daysRemaining,
      totalDaysInPeriod,
      prorationDetails: {
        currentPlan: subscription.plan,
        currentPrice,
        targetPlan: dto.targetPlan,
        targetPrice,
        unusedDays: daysRemaining,
        dailyRateOld: Math.round(dailyRateOld * 100) / 100,
        dailyRateNew: Math.round(dailyRateNew * 100) / 100,
      },
    };

    this.logger.debug(
      `Proration calculation: ${JSON.stringify(response, null, 2)}`,
    );

    return response;
  }

  /**
   * ============================================================================
   * PREVIEW SUBSCRIPTION CHANGE
   * ============================================================================
   */

  /**
   * Preview subscription change before applying
   */
  async previewSubscriptionChange(
    tenantId: string,
    targetPlan: SubscriptionPlan,
    targetBillingInterval?: BillingInterval,
  ): Promise<SubscriptionChangePreviewDto> {
    const subscription = await this.getCurrentSubscription(tenantId);

    const interval = targetBillingInterval || subscription.billingInterval;

    // Calculate proration
    const proration = await this.calculateProration(tenantId, {
      targetPlan,
      targetBillingInterval: interval,
    });

    // Get plan definitions
    const currentPlanDef = PLAN_DEFINITIONS[subscription.plan];
    const targetPlanDef = PLAN_DEFINITIONS[targetPlan];

    // Determine feature changes
    const featureChanges = this.compareFeatures(
      currentPlanDef.limits,
      targetPlanDef.limits,
    );

    // Check for data impact
    const dataImpact = await this.checkDataImpact(subscription, targetPlan);

    // Generate warnings
    const warnings: string[] = [];
    if (dataImpact.hasImpact) {
      warnings.push(...dataImpact.warnings);
    }
    if (this.isDowngrade(subscription.plan, targetPlan)) {
      warnings.push(
        'Downgrading may limit access to features you are currently using',
      );
    }

    const preview: SubscriptionChangePreviewDto = {
      currentSubscription: {
        plan: subscription.plan,
        billingInterval: subscription.billingInterval,
        price: subscription.priceAmount,
        periodEnd: subscription.currentPeriodEnd,
      },
      targetSubscription: {
        plan: targetPlan,
        billingInterval: interval,
        price: proration.nextBillingAmount,
      },
      proration,
      featureChanges,
      isUpgrade: this.isUpgrade(subscription.plan, targetPlan),
      dataImpact: dataImpact.hasImpact,
      warnings,
    };

    return preview;
  }

  /**
   * ============================================================================
   * GRACE PERIOD HANDLING
   * ============================================================================
   */

  /**
   * Apply grace period to subscription (e.g., after payment failure)
   */
  async applyGracePeriod(
    tenantId: string,
    reason: string,
  ): Promise<Subscription> {
    this.logger.log(`Applying grace period to tenant ${tenantId}`);

    const subscription = await this.getCurrentSubscription(tenantId);

    const gracePeriodEnd = new Date();
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + this.GRACE_PERIOD_DAYS);

    subscription.status = SubscriptionStatus.PAST_DUE;
    subscription.metadata = {
      ...subscription.metadata,
      gracePeriodStart: new Date(),
      gracePeriodEnd,
      gracePeriodReason: reason,
    };

    const updated = await this.subscriptionRepository.save(subscription);

    // Emit event
    this.eventEmitter.emit('subscription.grace_period.started', {
      subscription: updated,
      tenantId,
      gracePeriodEnd,
      reason,
    });

    this.logger.log(
      `Applied grace period until ${gracePeriodEnd} for subscription ${subscription.id}`,
    );

    return updated;
  }

  /**
   * Resolve grace period (e.g., after successful payment)
   */
  async resolveGracePeriod(tenantId: string): Promise<Subscription> {
    this.logger.log(`Resolving grace period for tenant ${tenantId}`);

    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId, status: SubscriptionStatus.PAST_DUE },
    });

    if (!subscription) {
      throw new NotFoundException('No subscription in grace period found');
    }

    subscription.status = SubscriptionStatus.ACTIVE;

    // Clear grace period metadata
    const { gracePeriodStart, gracePeriodEnd, gracePeriodReason, ...restMetadata } =
      subscription.metadata || {};
    subscription.metadata = restMetadata;

    const updated = await this.subscriptionRepository.save(subscription);

    // Emit event
    this.eventEmitter.emit('subscription.grace_period.resolved', {
      subscription: updated,
      tenantId,
    });

    return updated;
  }

  /**
   * ============================================================================
   * HELPER METHODS
   * ============================================================================
   */

  private async getCurrentSubscription(tenantId: string): Promise<Subscription> {
    const subscription = await this.subscriptionRepository.findOne({
      where: [
        { tenantId, status: SubscriptionStatus.ACTIVE },
        { tenantId, status: SubscriptionStatus.TRIAL },
        { tenantId, status: SubscriptionStatus.PAST_DUE },
      ],
    });

    if (!subscription) {
      throw new NotFoundException('No active subscription found');
    }

    return subscription;
  }

  private isUpgrade(fromPlan: SubscriptionPlan, toPlan: SubscriptionPlan): boolean {
    return (
      this.PLAN_HIERARCHY.indexOf(toPlan) >
      this.PLAN_HIERARCHY.indexOf(fromPlan)
    );
  }

  private isDowngrade(fromPlan: SubscriptionPlan, toPlan: SubscriptionPlan): boolean {
    return (
      this.PLAN_HIERARCHY.indexOf(toPlan) <
      this.PLAN_HIERARCHY.indexOf(fromPlan)
    );
  }

  private calculatePeriodEnd(interval: BillingInterval): Date {
    const now = new Date();
    if (interval === BillingInterval.MONTHLY) {
      return new Date(now.setMonth(now.getMonth() + 1));
    } else {
      return new Date(now.setFullYear(now.getFullYear() + 1));
    }
  }

  private compareFeatures(
    currentLimits: any,
    targetLimits: any,
  ): { added: string[]; removed: string[]; limitChanges: Record<string, any> } {
    const added: string[] = [];
    const removed: string[] = [];
    const limitChanges: Record<string, any> = {};

    // Check boolean features
    const booleanFeatures = [
      'hasWhiteLabel',
      'hasApiAccess',
      'hasPrioritySupport',
      'hasCustomReports',
    ];

    for (const feature of booleanFeatures) {
      if (!currentLimits[feature] && targetLimits[feature]) {
        added.push(feature);
      } else if (currentLimits[feature] && !targetLimits[feature]) {
        removed.push(feature);
      }
    }

    // Check numeric limits
    const numericLimits = [
      'maxUsers',
      'maxProjects',
      'maxKeywords',
      'maxPages',
      'maxBacklinks',
      'maxCompetitors',
      'maxApiCallsPerMonth',
    ];

    for (const limit of numericLimits) {
      if (currentLimits[limit] !== targetLimits[limit]) {
        limitChanges[limit] = {
          from: currentLimits[limit],
          to: targetLimits[limit],
        };
      }
    }

    return { added, removed, limitChanges };
  }

  private async checkDataImpact(
    subscription: Subscription,
    targetPlan: SubscriptionPlan,
  ): Promise<{ hasImpact: boolean; warnings: string[] }> {
    const warnings: string[] = [];
    const targetPlanDef = PLAN_DEFINITIONS[targetPlan];

    // Check if any limits are being reduced
    if (targetPlanDef.limits.maxUsers < subscription.maxUsers) {
      warnings.push(
        `User limit will be reduced from ${subscription.maxUsers} to ${targetPlanDef.limits.maxUsers}`,
      );
    }

    if (targetPlanDef.limits.maxProjects < subscription.maxProjects) {
      warnings.push(
        `Project limit will be reduced from ${subscription.maxProjects} to ${targetPlanDef.limits.maxProjects}`,
      );
    }

    // Add more checks as needed...

    return {
      hasImpact: warnings.length > 0,
      warnings,
    };
  }

  private async recordHistory(
    subscription: Subscription,
    eventType: SubscriptionEventType,
    fromPlan: SubscriptionPlan | null,
    toPlan: SubscriptionPlan,
    userId?: string,
    reason?: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    const history = this.historyRepository.create({
      tenantId: subscription.tenantId,
      subscriptionId: subscription.id,
      eventType,
      fromPlan,
      toPlan,
      fromStatus: fromPlan ? subscription.status : null,
      toStatus: subscription.status,
      priceAmount: subscription.priceAmount,
      currency: subscription.currency,
      initiatedBy: userId,
      reason,
      metadata: metadata || {},
    });

    await this.historyRepository.save(history);
  }
}
