/**
 * @fileoverview Content Gap Analysis Module
 * 
 * THE SEMANTIC GAP ERASER
 * Based on Leo's spec from parallel-projects.
 * 
 * Identifies content gaps by analyzing:
 * 1. Target URL content vs SERP top performers
 * 2. Entity coverage across competitors
 * 3. Missing semantic concepts
 * 
 * Uses SIE-X for semantic analysis and BACOWR for patch generation.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ContentGapController } from './content-gap.controller';
import { ContentGapService } from './content-gap.service';
import { GapAnalyzerService } from './services/gap-analyzer.service';
import { CompetitorFetcherService } from './services/competitor-fetcher.service';
import { PatchGeneratorService } from './services/patch-generator.service';
import { ContentGap } from './entities/content-gap.entity';
import { GapAnalysis } from './entities/gap-analysis.entity';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContentGap, GapAnalysis]),
    BullModule.registerQueue({
      name: 'gap-analysis',
      defaultJobOptions: {
        removeOnComplete: 50,
        attempts: 3,
      },
    }),
    IntegrationsModule,
  ],
  controllers: [ContentGapController],
  providers: [
    ContentGapService,
    GapAnalyzerService,
    CompetitorFetcherService,
    PatchGeneratorService,
  ],
  exports: [ContentGapService],
})
export class ContentGapAnalysisModule {}
