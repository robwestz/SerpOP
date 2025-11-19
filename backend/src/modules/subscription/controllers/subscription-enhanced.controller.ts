import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { SubscriptionLifecycleService } from '../services/subscription-lifecycle.service';
import { UsageTrackingEnhancedService } from '../services/usage-tracking-enhanced.service';
import { SubscriptionAnalyticsService } from '../services/subscription-analytics.service';
import {
  UpgradeSubscriptionDto,
  DowngradeSubscriptionDto,
  PauseSubscriptionDto,
  ResumeSubscriptionDto,
  CancelSubscriptionDto,
  ReactivateSubscriptionDto,
  CalculateProrationDto,
  StartTrialDto,
} from '../dto/subscription-lifecycle.dto';
import {
  TrackUsageDto,
  GetUsageByFeatureDto,
  GetUsageReportDto,
  GetUsagePredictionDto,
  CheckQuotaDto,
} from '../dto/usage-tracking.dto';
import {
  GetSubscriptionMetricsDto,
  GetCohortAnalysisDto,
  GetRetentionAnalysisDto,
  GetLtvCalculationDto,
} from '../dto/subscription-analytics.dto';
import { UsageFeatureType } from '../entities/usage-tracking.entity';
import { SubscriptionPlan, BillingInterval } from '../entities/subscription.entity';

/**
 * Enhanced Subscription Controller
 * Handles lifecycle, usage tracking, and analytics endpoints
 */
@ApiTags('subscriptions-enhanced')
@ApiBearerAuth()
@Controller('subscriptions')
export class SubscriptionEnhancedController {
  constructor(
    private readonly lifecycleService: SubscriptionLifecycleService,
    private readonly usageService: UsageTrackingEnhancedService,
    private readonly analyticsService: SubscriptionAnalyticsService,
  ) {}

  // ============================================================================
  // SUBSCRIPTION LIFECYCLE ENDPOINTS
  // ============================================================================

  /**
   * Upgrade subscription
   */
  @Post(':id/upgrade')
  @ApiOperation({ summary: 'Upgrade subscription to higher plan' })
  @ApiResponse({ status: 200, description: 'Subscription upgraded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid upgrade request' })
  async upgrade(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: UpgradeSubscriptionDto,
  ) {
    return this.lifecycleService.upgradeSubscription(tenantId, dto, userId);
  }

  /**
   * Downgrade subscription
   */
  @Post(':id/downgrade')
  @ApiOperation({ summary: 'Downgrade subscription to lower plan' })
  @ApiResponse({ status: 200, description: 'Subscription downgraded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid downgrade request' })
  async downgrade(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: DowngradeSubscriptionDto,
  ) {
    return this.lifecycleService.downgradeSubscription(tenantId, dto, userId);
  }

  /**
   * Pause subscription
   */
  @Post(':id/pause')
  @ApiOperation({ summary: 'Temporarily pause subscription' })
  @ApiResponse({ status: 200, description: 'Subscription paused successfully' })
  @ApiResponse({ status: 400, description: 'Cannot pause subscription' })
  async pause(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: PauseSubscriptionDto,
  ) {
    return this.lifecycleService.pauseSubscription(tenantId, dto, userId);
  }

  /**
   * Resume subscription
   */
  @Post(':id/resume')
  @ApiOperation({ summary: 'Resume paused subscription' })
  @ApiResponse({ status: 200, description: 'Subscription resumed successfully' })
  @ApiResponse({ status: 404, description: 'No paused subscription found' })
  async resume(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: ResumeSubscriptionDto,
  ) {
    return this.lifecycleService.resumeSubscription(tenantId, dto, userId);
  }

  /**
   * Cancel subscription
   */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel subscription' })
  @ApiResponse({ status: 200, description: 'Subscription cancelled successfully' })
  @ApiResponse({ status: 404, description: 'Subscription not found' })
  async cancel(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: CancelSubscriptionDto,
  ) {
    return this.lifecycleService.cancelSubscription(tenantId, dto, userId);
  }

  /**
   * Reactivate subscription
   */
  @Post(':id/reactivate')
  @ApiOperation({ summary: 'Reactivate cancelled subscription' })
  @ApiResponse({ status: 200, description: 'Subscription reactivated successfully' })
  @ApiResponse({ status: 404, description: 'No cancelled subscription found' })
  async reactivate(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: ReactivateSubscriptionDto,
  ) {
    return this.lifecycleService.reactivateSubscription(tenantId, dto, userId);
  }

  /**
   * Calculate proration
   */
  @Post(':id/calculate-proration')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Calculate proration for plan change' })
  @ApiResponse({ status: 200, description: 'Proration calculated successfully' })
  async calculateProration(
    @CurrentTenant() tenantId: string,
    @Body() dto: CalculateProrationDto,
  ) {
    return this.lifecycleService.calculateProration(tenantId, dto);
  }

  /**
   * Preview subscription change
   */
  @Post(':id/preview-change')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview subscription change before applying' })
  @ApiResponse({ status: 200, description: 'Preview generated successfully' })
  async previewChange(
    @CurrentTenant() tenantId: string,
    @Query('targetPlan') targetPlan: SubscriptionPlan,
    @Query('targetBillingInterval') targetBillingInterval?: BillingInterval,
  ) {
    return this.lifecycleService.previewSubscriptionChange(
      tenantId,
      targetPlan,
      targetBillingInterval,
    );
  }

  /**
   * Start trial
   */
  @Post('trial/start')
  @ApiOperation({ summary: 'Start trial subscription' })
  @ApiResponse({ status: 201, description: 'Trial started successfully' })
  @ApiResponse({ status: 400, description: 'Trial already used' })
  async startTrial(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
    @Body() dto: StartTrialDto,
  ) {
    return this.lifecycleService.startTrial(tenantId, dto, userId);
  }

  /**
   * Convert trial to paid
   */
  @Post('trial/convert')
  @ApiOperation({ summary: 'Convert trial to paid subscription' })
  @ApiResponse({ status: 200, description: 'Trial converted successfully' })
  @ApiResponse({ status: 404, description: 'No trial subscription found' })
  async convertTrial(
    @CurrentTenant() tenantId: string,
    @CurrentUser() userId: string,
  ) {
    return this.lifecycleService.convertTrial(tenantId, userId);
  }

  // ============================================================================
  // USAGE TRACKING ENDPOINTS
  // ============================================================================

  /**
   * Track usage increment
   */
  @Post('usage/track')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Track usage for a feature' })
  @ApiResponse({ status: 200, description: 'Usage tracked successfully' })
  async trackUsage(
    @CurrentTenant() tenantId: string,
    @Body() dto: TrackUsageDto,
  ) {
    return this.usageService.trackUsage(tenantId, dto);
  }

  /**
   * Get usage by feature
   */
  @Get('usage/:feature')
  @ApiOperation({ summary: 'Get usage for specific feature' })
  @ApiResponse({ status: 200, description: 'Usage data retrieved successfully' })
  async getUsageByFeature(
    @CurrentTenant() tenantId: string,
    @Param('feature') feature: UsageFeatureType,
  ) {
    return this.usageService.getUsageByFeature(tenantId, { featureType: feature });
  }

  /**
   * Get usage report
   */
  @Get('usage/report')
  @ApiOperation({ summary: 'Get comprehensive usage report' })
  @ApiResponse({ status: 200, description: 'Usage report generated successfully' })
  async getUsageReport(
    @CurrentTenant() tenantId: string,
    @Query() dto: GetUsageReportDto,
  ) {
    return this.usageService.getUsageReport(tenantId, dto);
  }

  /**
   * Get usage prediction
   */
  @Get('usage/prediction')
  @ApiOperation({ summary: 'Get usage prediction for feature' })
  @ApiResponse({ status: 200, description: 'Prediction calculated successfully' })
  async getUsagePrediction(
    @CurrentTenant() tenantId: string,
    @Query() dto: GetUsagePredictionDto,
  ) {
    return this.usageService.getUsagePrediction(tenantId, dto);
  }

  /**
   * Check quota
   */
  @Get('limits/check/:feature')
  @ApiOperation({ summary: 'Check if quota allows operation' })
  @ApiResponse({ status: 200, description: 'Quota check completed' })
  async checkQuota(
    @CurrentTenant() tenantId: string,
    @Param('feature') feature: UsageFeatureType,
    @Query('amount') amount?: number,
  ) {
    return this.usageService.checkQuota(tenantId, {
      featureType: feature,
      amount: amount ? Number(amount) : 1,
    });
  }

  /**
   * Check if limit exceeded
   */
  @Get('limits/exceeded/:feature')
  @ApiOperation({ summary: 'Check if usage limit is exceeded' })
  @ApiResponse({ status: 200, description: 'Limit check completed' })
  async checkLimitExceeded(
    @CurrentTenant() tenantId: string,
    @Param('feature') feature: UsageFeatureType,
  ) {
    const exceeded = await this.usageService.checkLimitExceeded(tenantId, feature);
    return { exceeded, feature };
  }

  /**
   * Get active alerts
   */
  @Get('usage/alerts')
  @ApiOperation({ summary: 'Get active usage alerts' })
  @ApiResponse({ status: 200, description: 'Alerts retrieved successfully' })
  async getActiveAlerts(@CurrentTenant() tenantId: string) {
    return this.usageService.getActiveAlerts(tenantId);
  }

  /**
   * Acknowledge alert
   */
  @Post('usage/alerts/:alertId/acknowledge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Acknowledge usage alert' })
  @ApiResponse({ status: 200, description: 'Alert acknowledged successfully' })
  async acknowledgeAlert(
    @Param('alertId') alertId: string,
    @CurrentUser() userId: string,
  ) {
    return this.usageService.acknowledgeAlert(alertId, userId);
  }

  // ============================================================================
  // ANALYTICS ENDPOINTS
  // ============================================================================

  /**
   * Get subscription metrics (MRR, ARR, Churn)
   */
  @Get('analytics/metrics')
  @ApiOperation({ summary: 'Get subscription metrics (MRR, ARR, churn, etc.)' })
  @ApiResponse({ status: 200, description: 'Metrics calculated successfully' })
  async getMetrics(@Query() dto: GetSubscriptionMetricsDto) {
    return this.analyticsService.getSubscriptionMetrics(dto);
  }

  /**
   * Get cohort analysis
   */
  @Get('analytics/cohorts')
  @ApiOperation({ summary: 'Get cohort analysis' })
  @ApiResponse({ status: 200, description: 'Cohort analysis completed' })
  async getCohortAnalysis(@Query() dto: GetCohortAnalysisDto) {
    return this.analyticsService.getCohortAnalysis(dto);
  }

  /**
   * Get retention analysis
   */
  @Get('analytics/retention')
  @ApiOperation({ summary: 'Get retention analysis' })
  @ApiResponse({ status: 200, description: 'Retention analysis completed' })
  async getRetentionAnalysis(@Query() dto: GetRetentionAnalysisDto) {
    return this.analyticsService.getRetentionAnalysis(dto);
  }

  /**
   * Get LTV calculation
   */
  @Get('analytics/ltv')
  @ApiOperation({ summary: 'Get lifetime value calculation' })
  @ApiResponse({ status: 200, description: 'LTV calculated successfully' })
  async getLtvCalculation(@Query() dto: GetLtvCalculationDto) {
    return this.analyticsService.getLtvCalculation(dto);
  }

  /**
   * Get MRR breakdown
   */
  @Get('analytics/mrr')
  @ApiOperation({ summary: 'Get Monthly Recurring Revenue breakdown' })
  @ApiResponse({ status: 200, description: 'MRR breakdown retrieved successfully' })
  async getMrrBreakdown(@Query() dto: GetSubscriptionMetricsDto) {
    const metrics = await this.analyticsService.getSubscriptionMetrics(dto);
    return {
      mrr: metrics.mrr,
      arr: metrics.arr,
      subscriptionsByPlan: metrics.subscriptionsByPlan,
      mrrTrend: metrics.mrrTrend,
      expansionMrr: metrics.planChanges.expansionMrr,
      contractionMrr: metrics.planChanges.contractionMrr,
    };
  }

  /**
   * Get churn analysis
   */
  @Get('analytics/churn')
  @ApiOperation({ summary: 'Get churn rate analysis' })
  @ApiResponse({ status: 200, description: 'Churn analysis completed' })
  async getChurnAnalysis(@Query() dto: GetSubscriptionMetricsDto) {
    const [metrics, retention] = await Promise.all([
      this.analyticsService.getSubscriptionMetrics(dto),
      this.analyticsService.getRetentionAnalysis({}),
    ]);

    return {
      churnRate: metrics.churnRate,
      cancelledSubscriptions: metrics.cancelledSubscriptions,
      cancellationReasons: retention.cancellationReasons,
      retentionByPlan: retention.retentionByPlan,
      insights: retention.insights,
    };
  }
}
