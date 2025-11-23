import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { BullModule } from '@nestjs/bull';

// Services
import { SubscriptionService } from './subscription.service';
import { SubscriptionLifecycleService } from './services/subscription-lifecycle.service';
import { UsageTrackingEnhancedService } from './services/usage-tracking-enhanced.service';
import { SubscriptionAnalyticsService } from './services/subscription-analytics.service';

// Controllers
import { SubscriptionController } from './subscription.controller';
import { SubscriptionEnhancedController } from './controllers/subscription-enhanced.controller';

// Entities
import { Subscription } from './entities/subscription.entity';
import { SubscriptionHistory } from './entities/subscription-history.entity';
import { UsageTracking } from './entities/usage-tracking.entity';
import { UsageAlert } from './entities/usage-alert.entity';

/**
 * Subscription Module
 * Comprehensive subscription management with lifecycle, usage tracking, and analytics
 *
 * Features:
 * - Subscription lifecycle (upgrade, downgrade, pause, cancel, reactivate)
 * - Proration calculations for plan changes
 * - Trial management
 * - Grace period handling
 * - Real-time usage tracking with predictions
 * - Usage alerts and quota enforcement
 * - Advanced analytics (MRR, ARR, churn, cohorts, retention, LTV)
 * - Event-driven architecture
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Subscription,
      SubscriptionHistory,
      UsageTracking,
      UsageAlert,
    ]),
    EventEmitterModule.forRoot(),
    // Bull queue for async usage aggregation (optional)
    BullModule.registerQueue({
      name: 'usage-aggregation',
    }),
  ],
  controllers: [
    SubscriptionController,
    SubscriptionEnhancedController,
  ],
  providers: [
    SubscriptionService,
    SubscriptionLifecycleService,
    UsageTrackingEnhancedService,
    SubscriptionAnalyticsService,
  ],
  exports: [
    SubscriptionService,
    SubscriptionLifecycleService,
    UsageTrackingEnhancedService,
    SubscriptionAnalyticsService,
  ],
})
export class SubscriptionModule {}
