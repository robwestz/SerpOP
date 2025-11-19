import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Existing imports
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';

// New service imports
import { AdminUserManagementService } from './services/admin-user-management.service';
import { AdminTenantManagementService } from './services/admin-tenant-management.service';
import { AdminAnalyticsService } from './services/admin-analytics.service';
import { AuditLogService } from './services/audit-log.service';

// New controller imports
import { AdminUserController } from './controllers/admin-user.controller';
import { AdminTenantController } from './controllers/admin-tenant.controller';
import { AdminAnalyticsController } from './controllers/admin-analytics.controller';
import { AdminAuditController } from './controllers/admin-audit.controller';

// Interceptor imports
import { AuditInterceptor } from './interceptors/audit.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

// Entity imports
import { Tenant } from '../../database/entities/tenant.entity';
import { User } from '../../database/entities/user.entity';
import { UserTenant } from '../../database/entities/user-tenant.entity';
import { AuditLog } from './entities/audit-log.entity';
import { Subscription } from '../subscription/entities/subscription.entity';
import { UsageEvent } from '../usage/entities/usage-event.entity';
import { Invoice } from '../billing/entities/invoice.entity';

// Module imports
import { SubscriptionModule } from '../subscription/subscription.module';
import { UsageModule } from '../usage/usage.module';
import { AnalyticsModule } from '../analytics/analytics.module';

/**
 * Admin Module
 * Provides comprehensive administrative tools and platform management
 *
 * Features:
 * - User management (CRUD, suspend, activate, impersonate)
 * - Tenant management (CRUD, plan updates, limits)
 * - Analytics and reporting
 * - Audit logging
 * - Export functionality
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      // Core entities
      Tenant,
      User,
      UserTenant,
      AuditLog,
      // Related entities
      Subscription,
      UsageEvent,
      Invoice,
    ]),
    // JWT for impersonation tokens
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET environment variable is not set! This is required for secure token generation.');
        }
        return {
          secret,
          signOptions: { expiresIn: '1h' },
        };
      },
    }),
    // Related modules
    SubscriptionModule,
    UsageModule,
    AnalyticsModule,
  ],
  providers: [
    // Existing service
    AdminService,
    // New services
    AdminUserManagementService,
    AdminTenantManagementService,
    AdminAnalyticsService,
    AuditLogService,
    // Audit interceptor (global for admin routes)
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
  controllers: [
    // Existing controller
    AdminController,
    // New controllers
    AdminUserController,
    AdminTenantController,
    AdminAnalyticsController,
    AdminAuditController,
  ],
  exports: [
    AdminService,
    AdminUserManagementService,
    AdminTenantManagementService,
    AdminAnalyticsService,
    AuditLogService,
  ],
})
export class AdminModule {}
