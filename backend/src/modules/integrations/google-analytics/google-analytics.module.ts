import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';

// Entities
import { GAData } from './entities/ga-data.entity';
import { GA4Connection } from './entities/ga4-connection.entity';
import { GA4Funnel } from './entities/ga4-funnel.entity';

// Services
import { GoogleAnalyticsService } from './google-analytics.service';
import { GA4AdvancedService } from './ga4-advanced.service';
import { GA4ConnectionService } from './services/ga4-connection.service';
import { GA4OAuthService } from './services/ga4-oauth.service';
import { GA4AnalyticsService } from './services/ga4-analytics.service';
import { GA4RealtimeService } from './services/ga4-realtime.service';
import { GA4EcommerceService } from './services/ga4-ecommerce.service';
import { GA4FunnelService } from './services/ga4-funnel.service';

// Controllers
import { GoogleAnalyticsController } from './google-analytics.controller';
import { GA4ConnectionController } from './controllers/ga4-connection.controller';
import { GA4OAuthController } from './controllers/ga4-oauth.controller';
import { GA4AnalyticsController } from './controllers/ga4-analytics.controller';
import { GA4RealtimeController } from './controllers/ga4-realtime.controller';

// Gateways
import { GA4WebSocketGateway } from './gateways/ga4-websocket.gateway';

// External modules
import { OAuthModule } from '../oauth/oauth.module';

/**
 * Google Analytics Module
 * Comprehensive GA4 integration with real-time data, analytics, and e-commerce tracking
 *
 * Features:
 * - Connection management with health monitoring
 * - OAuth 2.0 authentication flow
 * - Full GA4 Data API integration
 * - Real-time analytics via WebSocket
 * - E-commerce tracking and metrics
 * - Conversion funnel analysis
 * - User journey and path analysis
 * - Event tracking and conversions
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      GAData,
      GA4Connection,
      GA4Funnel,
    ]),
    ConfigModule,
    OAuthModule,
  ],
  controllers: [
    GoogleAnalyticsController,
    GA4ConnectionController,
    GA4OAuthController,
    GA4AnalyticsController,
    GA4RealtimeController,
  ],
  providers: [
    // Legacy services (keeping for backward compatibility)
    GoogleAnalyticsService,
    GA4AdvancedService,

    // New GA4 services
    GA4ConnectionService,
    GA4OAuthService,
    GA4AnalyticsService,
    GA4RealtimeService,
    GA4EcommerceService,
    GA4FunnelService,

    // WebSocket gateway
    GA4WebSocketGateway,
  ],
  exports: [
    GoogleAnalyticsService,
    GA4AdvancedService,
    GA4ConnectionService,
    GA4OAuthService,
    GA4AnalyticsService,
    GA4RealtimeService,
    GA4EcommerceService,
    GA4FunnelService,
    GA4WebSocketGateway,
  ],
})
export class GoogleAnalyticsModule {}
