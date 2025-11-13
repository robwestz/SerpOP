import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

// Services
import { BrandingService } from './services/branding.service';
import { DomainService } from './services/domain.service';
import { EmailTemplateService } from './services/email-template.service';
import { LandingPageService } from './services/landing-page.service';

// Controller
import { WhiteLabelControllerV1 } from './white-label.controller';

// Entities
import { Logo } from '../white-label/entities/logo.entity';
import { CustomDomain } from '../white-label/entities/domain.entity';
import { EmailTemplate } from '../white-label/entities/email-template.entity';
import { LandingPage } from '../white-label/entities/landing-page.entity';
import { WhiteLabelConfig } from '../white-label/entities/white-label-config.entity';

/**
 * White-Label Module
 * Complete white-label system for tenant branding customization
 *
 * Features:
 * - Branding Service: Logos, colors, fonts, CSS, favicon
 * - Domain Service: Custom domains, DNS verification, SSL
 * - Email Template Service: 12+ template types, variables, rendering
 * - Landing Page Service: Page builder, SEO, analytics
 *
 * Total: ~1,500 LOC
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Logo,
      CustomDomain,
      EmailTemplate,
      LandingPage,
      WhiteLabelConfig,
    ]),
    CacheModule.register({
      ttl: 3600, // 1 hour
      max: 1000,
    }),
    MulterModule.register({
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
  ],
  providers: [
    BrandingService,
    DomainService,
    EmailTemplateService,
    LandingPageService,
  ],
  controllers: [WhiteLabelControllerV1],
  exports: [
    BrandingService,
    DomainService,
    EmailTemplateService,
    LandingPageService,
  ],
})
export class WhiteLabelBusinessLogicModule {}
