/**
 * @fileoverview Integrations Module
 * 
 * Unified module for all external service integrations including:
 * - BACOWR (AI Content Generation)
 * - SIE-X (Semantic Intelligence)
 * - Google APIs (Search Console, Analytics, Ads)
 * - Third-party SEO tools (Ahrefs, SEMrush, Moz)
 * - SERP APIs
 */

import { Module, Global } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';

// AI Service Clients
import { BacowrClientService } from './bacowr/bacowr-client.service';
import { SieXClientService } from './sie-x/sie-x-client.service';

// Google API Clients
import { GoogleOAuthService } from './google/google-oauth.service';
import { GoogleSearchConsoleService } from './google/google-search-console.service';
import { GoogleAnalyticsService } from './google/google-analytics.service';

// Third-Party SEO Tool Clients
import { AhrefsClientService } from './third-party/ahrefs-client.service';
import { SemrushClientService } from './third-party/semrush-client.service';
import { MozClientService } from './third-party/moz-client.service';

// SERP Client
import { SerpClientService } from './serp/serp-client.service';

// Health Check
import { IntegrationsHealthService } from './integrations-health.service';

@Global()
@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        timeout: configService.get('HTTP_TIMEOUT', 30000),
        maxRedirects: 5,
        headers: {
          'User-Agent': 'SEO-Intelligence-Platform/1.0',
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    // AI Services
    BacowrClientService,
    SieXClientService,

    // Google Services
    GoogleOAuthService,
    GoogleSearchConsoleService,
    GoogleAnalyticsService,

    // Third-Party
    AhrefsClientService,
    SemrushClientService,
    MozClientService,

    // SERP
    SerpClientService,

    // Health
    IntegrationsHealthService,
  ],
  exports: [
    // AI Services
    BacowrClientService,
    SieXClientService,

    // Google Services
    GoogleOAuthService,
    GoogleSearchConsoleService,
    GoogleAnalyticsService,

    // Third-Party
    AhrefsClientService,
    SemrushClientService,
    MozClientService,

    // SERP
    SerpClientService,

    // Health
    IntegrationsHealthService,

    // HTTP Module for consumers
    HttpModule,
  ],
})
export class IntegrationsModule {}
