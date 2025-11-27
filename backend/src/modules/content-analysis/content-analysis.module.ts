import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContentAnalysisController } from './content-analysis.controller';
import { ContentQualityService } from './content-quality.service';
import { ContentAnalysis } from './entities/content-analysis.entity';

/**
 * Content Analysis Module
 * Provides comprehensive content quality analysis and SEO optimization insights
 */
@Module({
  imports: [TypeOrmModule.forFeature([ContentAnalysis])],
  controllers: [ContentAnalysisController],
  providers: [ContentQualityService],
  exports: [ContentQualityService],
})
export class ContentAnalysisModule {}
