import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KeywordClusteringService } from './keyword-clustering.service';
import { KeywordClusteringController } from './keyword-clustering.controller';

/**
 * Keyword Clustering Module
 * Provides AI-powered keyword grouping and clustering functionality
 * 
 * Note: The service requires KeywordCluster and Keyword entities which need to be created.
 * Until then, TypeORM features will not work.
 */
@Module({
  imports: [
    // TypeOrmModule.forFeature([KeywordCluster, Keyword]), // Uncomment when entities are created
  ],
  controllers: [KeywordClusteringController],
  providers: [KeywordClusteringService],
  exports: [KeywordClusteringService],
})
export class KeywordClusteringModule {}
