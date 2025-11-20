import { Module } from '@nestjs/common';
import { KeywordClusteringService } from './keyword-clustering.service';
import { KeywordClusteringController } from './keyword-clustering.controller';

/**
 * Keyword Clustering Module
 * Provides AI-powered keyword grouping and clustering functionality
 */
@Module({
  controllers: [KeywordClusteringController],
  providers: [KeywordClusteringService],
  exports: [KeywordClusteringService],
})
export class KeywordClusteringModule {}
