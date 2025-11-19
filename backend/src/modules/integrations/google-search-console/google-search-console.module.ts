import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// Entities
import { GSCData } from './entities/gsc-data.entity';
import { GSCSyncConfig } from './entities/gsc-sync-config.entity';
import { GSCConnection } from './entities/gsc-connection.entity';
import { GSCSyncJob } from './entities/gsc-sync-job.entity';

// Services
import { GoogleSearchConsoleService } from './google-search-console.service';
import { GSCSyncService } from './gsc-sync.service';
import { GSCAnalyticsService } from './gsc-analytics.service';
import { GSCConnectionService } from './services/gsc-connection.service';
import { GSCOAuthService } from './services/gsc-oauth.service';
import { GSCPerformanceService } from './services/gsc-performance.service';
import { GSCIndexService } from './services/gsc-index.service';

// Controllers
import { GoogleSearchConsoleController } from './google-search-console.controller';
import { GSCConnectionController } from './controllers/gsc-connection.controller';
import { GSCOAuthController } from './controllers/gsc-oauth.controller';
import { GSCPerformanceController } from './controllers/gsc-performance.controller';
import { GSCSyncJobController } from './controllers/gsc-sync-job.controller';

// External modules
import { OAuthModule } from '../oauth/oauth.module';

/**
 * Google Search Console Module
 * Complete integration with Google Search Console API
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      GSCData,
      GSCSyncConfig,
      GSCConnection,
      GSCSyncJob,
    ]),
    OAuthModule,
  ],
  controllers: [
    GoogleSearchConsoleController,
    GSCConnectionController,
    GSCOAuthController,
    GSCPerformanceController,
    GSCSyncJobController,
  ],
  providers: [
    // Core services
    GoogleSearchConsoleService,
    GSCSyncService,
    GSCAnalyticsService,

    // New enhanced services
    GSCConnectionService,
    GSCOAuthService,
    GSCPerformanceService,
    GSCIndexService,
  ],
  exports: [
    GoogleSearchConsoleService,
    GSCSyncService,
    GSCAnalyticsService,
    GSCConnectionService,
    GSCOAuthService,
    GSCPerformanceService,
    GSCIndexService,
  ],
})
export class GoogleSearchConsoleModule {}
