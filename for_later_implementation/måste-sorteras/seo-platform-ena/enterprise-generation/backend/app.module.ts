/**
 * @fileoverview Application Root Module
 * 
 * The main NestJS application module that imports and configures
 * all feature modules for the SEO Intelligence Platform.
 */

import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';

// ═══════════════════════════════════════════════════════════════════════════
// CORE MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { ProjectModule } from './modules/project/project.module';

// ═══════════════════════════════════════════════════════════════════════════
// SEO FEATURE MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { KeywordsModule } from './modules/keywords/keywords.module';
import { RankingsModule } from './modules/rankings/rankings.module';
import { BacklinksModule } from './modules/backlinks/backlinks.module';
import { AuditModule } from './modules/audit/audit.module';
import { ContentModule } from './modules/content/content.module';
import { CompetitorsModule } from './modules/competitors/competitors.module';
import { SerpFeaturesModule } from './modules/serp-features/serp-features.module';

// ═══════════════════════════════════════════════════════════════════════════
// AI/ML MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { ContentAnalysisModule } from './modules/content-analysis/content-analysis.module';
import { ContentGapAnalysisModule } from './modules/content-gap-analysis/content-gap.module';
import { ClusteringModule } from './modules/clustering/clustering.module';
import { IntentModule } from './modules/intent/intent.module';

// ═══════════════════════════════════════════════════════════════════════════
// BUSINESS MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { BillingModule } from './modules/billing/billing.module';
import { SubscriptionModule } from './modules/subscription/subscription.module';
import { UsageModule } from './modules/usage/usage.module';
import { WhiteLabelModule } from './modules/white-label/white-label.module';
import { AdminModule } from './modules/admin/admin.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';

// ═══════════════════════════════════════════════════════════════════════════
// INTEGRATIONS MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { GoogleSearchConsoleModule } from './modules/google-search-console/google-search-console.module';
import { GoogleAnalyticsModule } from './modules/google-analytics/google-analytics.module';
import { OAuthModule } from './modules/oauth/oauth.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { ThirdPartyModule } from './modules/third-party/third-party.module';

// ═══════════════════════════════════════════════════════════════════════════
// INFRASTRUCTURE MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { SyncModule } from './modules/sync/sync.module';
import { TransformModule } from './modules/transform/transform.module';
import { CachingModule } from './modules/caching/caching.module';
import { EventsModule } from './modules/events/events.module';
import { CrawlerModule } from './modules/crawler/crawler.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { GraphqlApiModule } from './modules/graphql-api/graphql-api.module';
import { ExportModule } from './modules/export/export.module';

// ═══════════════════════════════════════════════════════════════════════════
// API MODULES
// ═══════════════════════════════════════════════════════════════════════════
import { ApiGatewayModule } from './modules/api-gateway/api-gateway.module';
import { ApiVersioningModule } from './modules/api-versioning/api-versioning.module';
import { ApiUsageModule } from './modules/api-usage/api-usage.module';
import { RateLimitingModule } from './modules/rate-limiting/rate-limiting.module';

// ═══════════════════════════════════════════════════════════════════════════
// PIPELINE MODULES (Generated this session)
// ═══════════════════════════════════════════════════════════════════════════
import { PipelinesModule } from './modules/pipelines/pipelines.module';

// ═══════════════════════════════════════════════════════════════════════════
// MIDDLEWARE
// ═══════════════════════════════════════════════════════════════════════════
import { TenantMiddleware } from './common/middleware/tenant.middleware';
import { RequestLoggingMiddleware } from './common/middleware/request-logging.middleware';

// ═══════════════════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═══════════════════════════════════════════════════════════════════════════
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    // ═══════════════════════════════════════════════════════════════════════
    // CONFIGURATION
    // ═══════════════════════════════════════════════════════════════════════
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      expandVariables: true,
    }),

    // ═══════════════════════════════════════════════════════════════════════
    // DATABASE
    // ═══════════════════════════════════════════════════════════════════════
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'postgres'),
        database: configService.get('DB_DATABASE', 'seo_platform'),
        autoLoadEntities: true,
        synchronize: configService.get('NODE_ENV') === 'development',
        logging: configService.get('DB_LOGGING', 'false') === 'true',
        ssl: configService.get('DB_SSL', 'false') === 'true' 
          ? { rejectUnauthorized: false }
          : false,
        extra: {
          // Connection pool settings
          max: configService.get('DB_POOL_SIZE', 20),
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        },
      }),
      inject: [ConfigService],
    }),

    // ═══════════════════════════════════════════════════════════════════════
    // QUEUE (Bull)
    // ═══════════════════════════════════════════════════════════════════════
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get('REDIS_PORT', 6379),
          password: configService.get('REDIS_PASSWORD', ''),
          db: configService.get('REDIS_QUEUE_DB', 3),
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: 3,
        },
      }),
      inject: [ConfigService],
    }),

    // ═══════════════════════════════════════════════════════════════════════
    // SCHEDULING
    // ═══════════════════════════════════════════════════════════════════════
    ScheduleModule.forRoot(),

    // ═══════════════════════════════════════════════════════════════════════
    // RATE LIMITING
    // ═══════════════════════════════════════════════════════════════════════
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        throttlers: [
          {
            name: 'default',
            ttl: configService.get('THROTTLE_TTL', 60000),
            limit: configService.get('THROTTLE_LIMIT', 100),
          },
          {
            name: 'strict',
            ttl: 60000,
            limit: 10,
          },
        ],
      }),
      inject: [ConfigService],
    }),

    // ═══════════════════════════════════════════════════════════════════════
    // EVENT EMITTER
    // ═══════════════════════════════════════════════════════════════════════
    EventEmitterModule.forRoot({
      wildcard: true,
      delimiter: '.',
      maxListeners: 20,
      verboseMemoryLeak: true,
    }),

    // ═══════════════════════════════════════════════════════════════════════
    // CORE MODULES
    // ═══════════════════════════════════════════════════════════════════════
    HealthModule,
    AuthModule,
    UserModule,
    TenantModule,
    ProjectModule,

    // ═══════════════════════════════════════════════════════════════════════
    // SEO FEATURES
    // ═══════════════════════════════════════════════════════════════════════
    KeywordsModule,
    RankingsModule,
    BacklinksModule,
    AuditModule,
    ContentModule,
    CompetitorsModule,
    SerpFeaturesModule,

    // ═══════════════════════════════════════════════════════════════════════
    // AI/ML
    // ═══════════════════════════════════════════════════════════════════════
    ContentAnalysisModule,
    ContentGapAnalysisModule,
    ClusteringModule,
    IntentModule,

    // ═══════════════════════════════════════════════════════════════════════
    // BUSINESS
    // ═══════════════════════════════════════════════════════════════════════
    BillingModule,
    SubscriptionModule,
    UsageModule,
    WhiteLabelModule,
    AdminModule,
    AnalyticsModule,

    // ═══════════════════════════════════════════════════════════════════════
    // INTEGRATIONS
    // ═══════════════════════════════════════════════════════════════════════
    IntegrationsModule,
    GoogleSearchConsoleModule,
    GoogleAnalyticsModule,
    OAuthModule,
    WebhooksModule,
    ThirdPartyModule,

    // ═══════════════════════════════════════════════════════════════════════
    // INFRASTRUCTURE
    // ═══════════════════════════════════════════════════════════════════════
    SyncModule,
    TransformModule,
    CachingModule,
    EventsModule,
    CrawlerModule,
    RealtimeModule,
    NotificationsModule,
    GraphqlApiModule,
    ExportModule,

    // ═══════════════════════════════════════════════════════════════════════
    // API
    // ═══════════════════════════════════════════════════════════════════════
    ApiGatewayModule,
    ApiVersioningModule,
    ApiUsageModule,
    RateLimitingModule,

    // ═══════════════════════════════════════════════════════════════════════
    // PIPELINES (Smart Automation)
    // ═══════════════════════════════════════════════════════════════════════
    PipelinesModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestLoggingMiddleware, TenantMiddleware)
      .forRoutes('*');
  }
}
