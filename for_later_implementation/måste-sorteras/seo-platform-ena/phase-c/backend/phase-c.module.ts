/**
 * @fileoverview Phase C Module Definitions
 * 
 * Complete module setups for all Phase C features.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

// ═══════════════════════════════════════════════════════════════════════════
// LINK PLANNER MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { LinkPlannerService } from './link-planner/link-planner.service';
import {
  LinkPlan,
  LinkOpportunity,
  OutreachRecord,
  AcquiredLink,
} from './link-planner/entities/link-plan.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LinkPlan,
      LinkOpportunity,
      OutreachRecord,
      AcquiredLink,
    ]),
    HttpModule,
    EventEmitterModule,
  ],
  providers: [LinkPlannerService],
  exports: [LinkPlannerService],
})
export class LinkPlannerModule {}

// ═══════════════════════════════════════════════════════════════════════════
// KEYWORD INTELLIGENCE MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { KeywordIntelligenceService } from './keyword-intelligence/keyword-intelligence.service';
import {
  KeywordCluster,
  KeywordItem,
  KeywordResearchSession,
  KeywordTracking,
  RankHistory,
} from './keyword-intelligence/entities/keyword-cluster.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      KeywordCluster,
      KeywordItem,
      KeywordResearchSession,
      KeywordTracking,
      RankHistory,
    ]),
    HttpModule,
  ],
  providers: [KeywordIntelligenceService],
  exports: [KeywordIntelligenceService],
})
export class KeywordIntelligenceModule {}

// ═══════════════════════════════════════════════════════════════════════════
// COMPETITOR ANALYSIS MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { CompetitorAnalysisService } from './competitor-analysis/competitor-analysis.service';
import {
  Competitor,
  CompetitorAnalysis,
  SerpTracking,
  SerpHistory,
  ContentComparison,
} from './competitor-analysis/entities/competitor.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Competitor,
      CompetitorAnalysis,
      SerpTracking,
      SerpHistory,
      ContentComparison,
    ]),
    HttpModule,
  ],
  providers: [CompetitorAnalysisService],
  exports: [CompetitorAnalysisService],
})
export class CompetitorAnalysisModule {}

// ═══════════════════════════════════════════════════════════════════════════
// RANK TRACKER MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { RankTrackerService } from './rank-tracker/rank-tracker.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([KeywordTracking, RankHistory]),
    ScheduleModule.forRoot(),
    HttpModule,
    EventEmitterModule,
  ],
  providers: [RankTrackerService],
  exports: [RankTrackerService],
})
export class RankTrackerModule {}

// ═══════════════════════════════════════════════════════════════════════════
// COLLABORATION MODULE
// ═══════════════════════════════════════════════════════════════════════════

import { CollaborationGateway } from './collaboration/collaboration.gateway';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'your-secret-key'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  providers: [CollaborationGateway],
  exports: [CollaborationGateway],
})
export class CollaborationModule {}

// ═══════════════════════════════════════════════════════════════════════════
// PHASE C COMBINED MODULE
// ═══════════════════════════════════════════════════════════════════════════

@Module({
  imports: [
    LinkPlannerModule,
    KeywordIntelligenceModule,
    CompetitorAnalysisModule,
    RankTrackerModule,
    CollaborationModule,
  ],
  exports: [
    LinkPlannerModule,
    KeywordIntelligenceModule,
    CompetitorAnalysisModule,
    RankTrackerModule,
    CollaborationModule,
  ],
})
export class PhaseCModule {}
