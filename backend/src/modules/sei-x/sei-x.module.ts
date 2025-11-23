import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { SeiXService } from './sei-x.service';
import { SeiXController } from './sei-x.controller';
import { Neo4jService } from './neo4j.service';
import { seiXConfig } from '../../config/sei-x.config';
import { neo4jConfig } from '../../config/neo4j.config';

/**
 * SEI-X Module
 * Provides semantic intelligence capabilities including:
 * - Semantic keyword extraction
 * - Multi-domain content analysis
 * - Semantic similarity calculations
 * - AI-powered content intelligence
 * - Graph-based keyword relationships (Neo4j)
 */
@Module({
  imports: [
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 3,
    }),
    ConfigModule.forFeature(seiXConfig),
    ConfigModule.forFeature(neo4jConfig),
  ],
  controllers: [SeiXController],
  providers: [SeiXService, Neo4jService],
  exports: [SeiXService, Neo4jService], // Export for use in other modules
})
export class SeiXModule {}
