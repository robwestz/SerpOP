import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsBoolean, IsString, IsNumber, IsDate, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { SubscriptionPlan, BillingInterval } from '../entities/subscription.entity';

/**
 * DTO for upgrading subscription
 */
export class UpgradeSubscriptionDto {
  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.BUSINESS,
    description: 'Target plan to upgrade to',
  })
  @IsEnum(SubscriptionPlan)
  targetPlan: SubscriptionPlan;

  @ApiProperty({
    enum: BillingInterval,
    example: BillingInterval.YEARLY,
    description: 'Billing interval for new plan',
    required: false,
  })
  @IsOptional()
  @IsEnum(BillingInterval)
  billingInterval?: BillingInterval;

  @ApiProperty({
    example: true,
    description: 'Whether to prorate the upgrade',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  prorate?: boolean;

  @ApiProperty({
    example: 'pm_1234567890',
    description: 'Payment method ID for upgrade',
    required: false,
  })
  @IsOptional()
  @IsString()
  paymentMethodId?: string;
}

/**
 * DTO for downgrading subscription
 */
export class DowngradeSubscriptionDto {
  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.PRO,
    description: 'Target plan to downgrade to',
  })
  @IsEnum(SubscriptionPlan)
  targetPlan: SubscriptionPlan;

  @ApiProperty({
    enum: BillingInterval,
    example: BillingInterval.MONTHLY,
    description: 'Billing interval for new plan',
    required: false,
  })
  @IsOptional()
  @IsEnum(BillingInterval)
  billingInterval?: BillingInterval;

  @ApiProperty({
    example: true,
    description: 'Whether to apply downgrade at period end',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  applyAtPeriodEnd?: boolean;

  @ApiProperty({
    example: 'Cost reduction needed',
    description: 'Reason for downgrade',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * DTO for pausing subscription
 */
export class PauseSubscriptionDto {
  @ApiProperty({
    example: 30,
    description: 'Number of days to pause (max 90)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(90)
  pauseDays?: number;

  @ApiProperty({
    example: '2024-12-31',
    description: 'Date to resume subscription',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  resumeDate?: Date;

  @ApiProperty({
    example: 'Temporary business closure',
    description: 'Reason for pausing',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({
    example: true,
    description: 'Whether to retain data during pause',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  retainData?: boolean;
}

/**
 * DTO for resuming subscription
 */
export class ResumeSubscriptionDto {
  @ApiProperty({
    example: true,
    description: 'Whether to bill immediately upon resume',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  billImmediately?: boolean;

  @ApiProperty({
    example: 'pm_1234567890',
    description: 'Payment method ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  paymentMethodId?: string;
}

/**
 * DTO for canceling subscription
 */
export class CancelSubscriptionDto {
  @ApiProperty({
    example: true,
    description: 'Whether to cancel at period end',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  cancelAtPeriodEnd?: boolean;

  @ApiProperty({
    example: 'Switching to competitor',
    description: 'Reason for cancellation',
    required: false,
  })
  @IsOptional()
  @IsString()
  cancellationReason?: string;

  @ApiProperty({
    example: 'Too expensive',
    description: 'Detailed feedback',
    required: false,
  })
  @IsOptional()
  @IsString()
  feedback?: string;

  @ApiProperty({
    example: true,
    description: 'Whether to provide refund',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  requestRefund?: boolean;
}

/**
 * DTO for reactivating subscription
 */
export class ReactivateSubscriptionDto {
  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.PRO,
    description: 'Plan to reactivate with',
    required: false,
  })
  @IsOptional()
  @IsEnum(SubscriptionPlan)
  plan?: SubscriptionPlan;

  @ApiProperty({
    enum: BillingInterval,
    example: BillingInterval.MONTHLY,
    description: 'Billing interval',
    required: false,
  })
  @IsOptional()
  @IsEnum(BillingInterval)
  billingInterval?: BillingInterval;

  @ApiProperty({
    example: 'pm_1234567890',
    description: 'Payment method ID',
  })
  @IsString()
  paymentMethodId: string;
}

/**
 * DTO for calculating proration
 */
export class CalculateProrationDto {
  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.BUSINESS,
    description: 'Target plan',
  })
  @IsEnum(SubscriptionPlan)
  targetPlan: SubscriptionPlan;

  @ApiProperty({
    enum: BillingInterval,
    example: BillingInterval.YEARLY,
    description: 'Target billing interval',
    required: false,
  })
  @IsOptional()
  @IsEnum(BillingInterval)
  targetBillingInterval?: BillingInterval;

  @ApiProperty({
    example: '2024-06-15',
    description: 'Effective date for change',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  effectiveDate?: Date;
}

/**
 * Response DTO for proration calculation
 */
export class ProrationResponseDto {
  @ApiProperty({ example: 150.00, description: 'Credit from current plan' })
  creditAmount: number;

  @ApiProperty({ example: 299.00, description: 'Cost of new plan' })
  newPlanCost: number;

  @ApiProperty({ example: 149.00, description: 'Amount to charge immediately' })
  immediateCharge: number;

  @ApiProperty({ example: 299.00, description: 'Next billing amount' })
  nextBillingAmount: number;

  @ApiProperty({ example: '2024-07-01', description: 'Next billing date' })
  nextBillingDate: Date;

  @ApiProperty({ example: 15, description: 'Days remaining in current period' })
  daysRemaining: number;

  @ApiProperty({ example: 30, description: 'Total days in billing period' })
  totalDaysInPeriod: number;

  @ApiProperty({ description: 'Proration details' })
  prorationDetails: {
    currentPlan: SubscriptionPlan;
    currentPrice: number;
    targetPlan: SubscriptionPlan;
    targetPrice: number;
    unusedDays: number;
    dailyRateOld: number;
    dailyRateNew: number;
  };
}

/**
 * DTO for starting trial
 */
export class StartTrialDto {
  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.PRO,
    description: 'Plan to trial',
  })
  @IsEnum(SubscriptionPlan)
  plan: SubscriptionPlan;

  @ApiProperty({
    example: 14,
    description: 'Trial duration in days',
    default: 14,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(90)
  trialDays?: number;

  @ApiProperty({
    example: 'pm_1234567890',
    description: 'Payment method for after trial',
    required: false,
  })
  @IsOptional()
  @IsString()
  paymentMethodId?: string;

  @ApiProperty({
    example: true,
    description: 'Whether to auto-convert after trial',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  autoConvert?: boolean;
}

/**
 * DTO for subscription change preview
 */
export class SubscriptionChangePreviewDto {
  @ApiProperty({ description: 'Current subscription details' })
  currentSubscription: {
    plan: SubscriptionPlan;
    billingInterval: BillingInterval;
    price: number;
    periodEnd: Date;
  };

  @ApiProperty({ description: 'Target subscription details' })
  targetSubscription: {
    plan: SubscriptionPlan;
    billingInterval: BillingInterval;
    price: number;
  };

  @ApiProperty({ description: 'Proration details' })
  proration: ProrationResponseDto;

  @ApiProperty({ description: 'Feature comparison' })
  featureChanges: {
    added: string[];
    removed: string[];
    limitChanges: Record<string, { from: number; to: number }>;
  };

  @ApiProperty({ example: true, description: 'Whether this is an upgrade' })
  isUpgrade: boolean;

  @ApiProperty({ example: false, description: 'Whether user data will be affected' })
  dataImpact: boolean;

  @ApiProperty({ description: 'Warnings or notices' })
  warnings: string[];
}
