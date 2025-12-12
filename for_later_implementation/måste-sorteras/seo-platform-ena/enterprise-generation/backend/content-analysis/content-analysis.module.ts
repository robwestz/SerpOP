/**
 * @fileoverview Content Analysis Module
 * 
 * BLOCKER FIX: This module was missing and preventing app startup.
 * Provides comprehensive content quality analysis using TF-IDF, LSI,
 * readability scoring, and SEO optimization metrics.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ContentAnalysisController } from './content-analysis.controller';
import { ContentAnalysisService } from './content-analysis.service';
import { ContentQualityService } from './services/content-quality.service';
import { ReadabilityService } from './services/readability.service';
import { KeywordDensityService } from './services/keyword-density.service';
import { SemanticAnalysisService } from './services/semantic-analysis.service';
import { ContentAnalysis } from './entities/content-analysis.entity';
import { ContentScore } from './entities/content-score.entity';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContentAnalysis, ContentScore]),
    BullModule.registerQueue({
      name: 'content-analysis',
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    }),
    IntegrationsModule,
  ],
  controllers: [ContentAnalysisController],
  providers: [
    ContentAnalysisService,
    ContentQualityService,
    ReadabilityService,
    KeywordDensityService,
    SemanticAnalysisService,
  ],
  exports: [ContentAnalysisService, ContentQualityService],
})
export class ContentAnalysisModule {}
