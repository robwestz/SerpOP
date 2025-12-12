/**
 * @fileoverview Phase D Module Definitions
 */

import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_GUARD } from '@nestjs/core';

// ═══════════════════════════════════════════════════════════════════════════
// CONTENT CALENDAR MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { ContentCalendarService } from './content-calendar/content-calendar.service';
import {
  CalendarEntry,
  CalendarSettings,
  CalendarActivity,
} from './content-calendar/entities/calendar.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarEntry, CalendarSettings, CalendarActivity]),
    ScheduleModule.forRoot(),
    EventEmitterModule,
  ],
  providers: [ContentCalendarService],
  exports: [ContentCalendarService],
})
export class ContentCalendarModule {}

// ═══════════════════════════════════════════════════════════════════════════
// ANALYTICS MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { AnalyticsDashboardService } from './analytics/analytics-dashboard.service';
import {
  DashboardSnapshot,
  MetricDataPoint,
  Report,
  ReportSchedule,
  CustomMetric,
  Goal,
} from './analytics/entities/analytics.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DashboardSnapshot,
      MetricDataPoint,
      Report,
      ReportSchedule,
      CustomMetric,
      Goal,
    ]),
    ScheduleModule,
  ],
  providers: [AnalyticsDashboardService],
  exports: [AnalyticsDashboardService],
})
export class AnalyticsModule {}

// ═══════════════════════════════════════════════════════════════════════════
// RATE LIMITER MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { RateLimiterService, RateLimitGuard } from './common/guards/rate-limiter.guard';

@Global()
@Module({
  providers: [
    RateLimiterService,
    RateLimitGuard,
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
  exports: [RateLimiterService],
})
export class RateLimiterModule {}

// ═══════════════════════════════════════════════════════════════════════════
// WHITE LABEL MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { WhiteLabelService } from './whitelabel/whitelabel.service';
import {
  WhiteLabelConfig,
  CustomDomain,
  EmailTemplate,
  ThemePreset,
} from './whitelabel/entities/whitelabel.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WhiteLabelConfig,
      CustomDomain,
      EmailTemplate,
      ThemePreset,
    ]),
  ],
  providers: [WhiteLabelService],
  exports: [WhiteLabelService],
})
export class WhiteLabelModule {}

// ═══════════════════════════════════════════════════════════════════════════
// PHASE D COMBINED MODULE
// ═══════════════════════════════════════════════════════════════════════════

@Module({
  imports: [
    ContentCalendarModule,
    AnalyticsModule,
    RateLimiterModule,
    WhiteLabelModule,
  ],
  exports: [
    ContentCalendarModule,
    AnalyticsModule,
    RateLimiterModule,
    WhiteLabelModule,
  ],
})
export class PhaseDModule {}
