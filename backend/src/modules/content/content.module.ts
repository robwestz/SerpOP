import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContentOptimizerService } from './content-optimizer.service';
import { ContentController } from './content.controller';
import { ContentScore } from './entities/content-score.entity';
import { Project } from '../../database/entities/project.entity';
import { ReadabilityAnalyzer } from './readability.analyzer';
import { SeiXModule } from '../sei-x/sei-x.module';
import { SemanticContentService } from './semantic-content.service';

/**
 * Content Module
 * Provides content optimization and analysis functionality with AI-powered semantic intelligence
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ContentScore, Project]),
    SeiXModule, // Import SEI-X for semantic content analysis
  ],
  controllers: [ContentController],
  providers: [ContentOptimizerService, ReadabilityAnalyzer, SemanticContentService],
  exports: [ContentOptimizerService, ReadabilityAnalyzer, SemanticContentService],
})
export class ContentModule {}
