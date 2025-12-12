/**
 * @fileoverview Transform Module
 * 
 * BLOCKER FIX: This module was missing and preventing app startup.
 * Handles data transformation including:
 * - CSV parsing (Ahrefs, SEMrush, Moz exports)
 * - Data normalization across different formats
 * - Schema mapping and validation
 * - Batch import/export operations
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { TransformController } from './transform.controller';
import { TransformService } from './transform.service';
import { CsvParserService } from './services/csv-parser.service';
import { DataNormalizerService } from './services/data-normalizer.service';
import { SchemaMapperService } from './services/schema-mapper.service';
import { ValidationService } from './services/validation.service';
import { TransformJob } from './entities/transform-job.entity';
import { SchemaMapping } from './entities/schema-mapping.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransformJob, SchemaMapping]),
    BullModule.registerQueue({
      name: 'transform-queue',
      defaultJobOptions: {
        removeOnComplete: 50,
        removeOnFail: 100,
        attempts: 3,
        backoff: {
          type: 'fixed',
          delay: 3000,
        },
      },
    }),
  ],
  controllers: [TransformController],
  providers: [
    TransformService,
    CsvParserService,
    DataNormalizerService,
    SchemaMapperService,
    ValidationService,
  ],
  exports: [
    TransformService,
    CsvParserService,
    DataNormalizerService,
  ],
})
export class TransformModule {}
