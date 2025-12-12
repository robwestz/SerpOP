/**
 * @fileoverview Transform Service
 * 
 * Orchestrates data transformation operations including
 * CSV import, format conversion, and data normalization.
 */

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository } from 'typeorm';
import { Queue } from 'bullmq';
import { TransformJob, TransformJobStatus, TransformType } from './entities/transform-job.entity';
import { SchemaMapping } from './entities/schema-mapping.entity';
import { CsvParserService, ParsedRow } from './services/csv-parser.service';
import { DataNormalizerService, DataSourceType, NormalizedKeywordData } from './services/data-normalizer.service';
import { SchemaMapperService } from './services/schema-mapper.service';
import { ValidationService } from './services/validation.service';
import {
  CreateTransformJobDto,
  TransformJobResponseDto,
  TransformResultDto,
  ColumnMappingDto,
} from './dto/transform.dto';

export interface TransformOptions {
  validateData?: boolean;
  skipInvalidRows?: boolean;
  deduplicateBy?: string;
  batchSize?: number;
}

@Injectable()
export class TransformService {
  private readonly logger = new Logger(TransformService.name);

  constructor(
    @InjectRepository(TransformJob)
    private readonly jobRepo: Repository<TransformJob>,
    @InjectRepository(SchemaMapping)
    private readonly mappingRepo: Repository<SchemaMapping>,
    @InjectQueue('transform-queue')
    private readonly transformQueue: Queue,
    private readonly csvParser: CsvParserService,
    private readonly normalizer: DataNormalizerService,
    private readonly schemaMapper: SchemaMapperService,
    private readonly validator: ValidationService,
  ) {}

  /**
   * Create and queue a transform job
   */
  async createTransformJob(
    dto: CreateTransformJobDto,
    tenantId: string,
    userId: string,
    fileBuffer?: Buffer,
  ): Promise<TransformJobResponseDto> {
    this.logger.log(`Creating transform job of type ${dto.transformType}`);

    // Create job record
    const job = this.jobRepo.create({
      tenantId,
      userId,
      transformType: dto.transformType,
      sourceFormat: dto.sourceFormat,
      targetFormat: dto.targetFormat,
      config: dto.config || {},
      columnMapping: dto.columnMapping,
      status: TransformJobStatus.QUEUED,
      fileName: dto.fileName,
      fileSize: fileBuffer?.length || 0,
    });
    await this.jobRepo.save(job);

    // Queue the job
    const queueJob = await this.transformQueue.add(
      'transform',
      {
        jobId: job.id,
        tenantId,
        transformType: dto.transformType,
        fileBuffer: fileBuffer?.toString('base64'),
        config: dto.config,
        columnMapping: dto.columnMapping,
      },
      {
        jobId: job.id,
      }
    );

    return {
      id: job.id,
      status: job.status,
      transformType: job.transformType,
      createdAt: job.createdAt,
    };
  }

  /**
   * Execute transformation
   */
  async executeTransform(
    jobId: string,
    tenantId: string,
    transformType: TransformType,
    fileBuffer: Buffer | null,
    config: TransformOptions,
    columnMapping?: ColumnMappingDto,
  ): Promise<TransformResultDto> {
    const startTime = Date.now();
    const job = await this.jobRepo.findOne({ where: { id: jobId } });

    if (!job) {
      throw new NotFoundException(`Transform job ${jobId} not found`);
    }

    // Update status
    job.status = TransformJobStatus.PROCESSING;
    job.startedAt = new Date();
    await this.jobRepo.save(job);

    const result: TransformResultDto = {
      success: false,
      totalRows: 0,
      processedRows: 0,
      validRows: 0,
      invalidRows: 0,
      errors: [],
      warnings: [],
      outputData: null,
    };

    try {
      switch (transformType) {
        case TransformType.CSV_IMPORT:
          await this.transformCsvImport(fileBuffer, config, columnMapping, result);
          break;
        case TransformType.AHREFS_NORMALIZE:
          await this.transformAhrefs(fileBuffer, config, result);
          break;
        case TransformType.SEMRUSH_NORMALIZE:
          await this.transformSemrush(fileBuffer, config, result);
          break;
        case TransformType.FORMAT_CONVERSION:
          await this.transformFormat(fileBuffer, config, result);
          break;
        case TransformType.DATA_ENRICHMENT:
          await this.transformEnrich(fileBuffer, config, result);
          break;
        default:
          throw new BadRequestException(`Unknown transform type: ${transformType}`);
      }

      result.success = result.invalidRows === 0 || config.skipInvalidRows;

      // Update job
      job.status = result.success ? TransformJobStatus.COMPLETED : TransformJobStatus.FAILED;
      job.completedAt = new Date();
      job.result = {
        totalRows: result.totalRows,
        processedRows: result.processedRows,
        validRows: result.validRows,
        invalidRows: result.invalidRows,
        errors: result.errors.slice(0, 100), // Limit stored errors
        duration: Date.now() - startTime,
      };
      await this.jobRepo.save(job);

    } catch (error) {
      result.errors.push(error.message);
      job.status = TransformJobStatus.FAILED;
      job.error = error.message;
      job.completedAt = new Date();
      await this.jobRepo.save(job);
      throw error;
    }

    return result;
  }

  /**
   * CSV Import transformation
   */
  private async transformCsvImport(
    fileBuffer: Buffer,
    config: TransformOptions,
    columnMapping: ColumnMappingDto | undefined,
    result: TransformResultDto,
  ): Promise<void> {
    this.logger.log('Processing CSV import');

    // Parse CSV
    const rows = await this.csvParser.parseCsv(fileBuffer, {
      delimiter: config['delimiter'],
      skipRows: config['skipRows'],
    });

    result.totalRows = rows.length;

    // Apply column mapping if provided
    const mappedRows = columnMapping
      ? this.schemaMapper.applyMapping(rows, columnMapping)
      : rows;

    // Validate and process rows
    const validRows: ParsedRow[] = [];
    
    for (let i = 0; i < mappedRows.length; i++) {
      const row = mappedRows[i];
      const validationResult = config.validateData !== false
        ? this.validator.validateRow(row, i)
        : { valid: true, errors: [] };

      if (validationResult.valid) {
        validRows.push(row);
        result.validRows++;
      } else {
        result.invalidRows++;
        if (!config.skipInvalidRows) {
          result.errors.push(`Row ${i + 1}: ${validationResult.errors.join(', ')}`);
        } else {
          result.warnings.push(`Row ${i + 1} skipped: ${validationResult.errors.join(', ')}`);
        }
      }

      result.processedRows++;
    }

    // Deduplicate if requested
    if (config.deduplicateBy) {
      const deduped = this.deduplicateRows(validRows, config.deduplicateBy);
      const removedCount = validRows.length - deduped.length;
      if (removedCount > 0) {
        result.warnings.push(`Removed ${removedCount} duplicate rows`);
      }
      result.outputData = deduped;
    } else {
      result.outputData = validRows;
    }
  }

  /**
   * Ahrefs data normalization
   */
  private async transformAhrefs(
    fileBuffer: Buffer,
    config: TransformOptions,
    result: TransformResultDto,
  ): Promise<void> {
    this.logger.log('Processing Ahrefs data normalization');

    const rows = await this.csvParser.parseCsv(fileBuffer);
    result.totalRows = rows.length;

    const normalized = this.normalizer.normalize(rows, DataSourceType.AHREFS);
    
    result.processedRows = normalized.length;
    result.validRows = normalized.filter(r => r.keyword && r.volume > 0).length;
    result.invalidRows = normalized.length - result.validRows;
    result.outputData = normalized;
  }

  /**
   * SEMrush data normalization
   */
  private async transformSemrush(
    fileBuffer: Buffer,
    config: TransformOptions,
    result: TransformResultDto,
  ): Promise<void> {
    this.logger.log('Processing SEMrush data normalization');

    const rows = await this.csvParser.parseCsv(fileBuffer);
    result.totalRows = rows.length;

    const normalized = this.normalizer.normalize(rows, DataSourceType.SEMRUSH);
    
    result.processedRows = normalized.length;
    result.validRows = normalized.filter(r => r.keyword && r.volume > 0).length;
    result.invalidRows = normalized.length - result.validRows;
    result.outputData = normalized;
  }

  /**
   * Format conversion
   */
  private async transformFormat(
    fileBuffer: Buffer,
    config: TransformOptions,
    result: TransformResultDto,
  ): Promise<void> {
    this.logger.log('Processing format conversion');

    // Parse input format
    const rows = await this.csvParser.parseCsv(fileBuffer);
    result.totalRows = rows.length;
    result.processedRows = rows.length;
    result.validRows = rows.length;

    // Convert to target format (JSON by default)
    result.outputData = rows;
  }

  /**
   * Data enrichment
   */
  private async transformEnrich(
    fileBuffer: Buffer,
    config: TransformOptions,
    result: TransformResultDto,
  ): Promise<void> {
    this.logger.log('Processing data enrichment');

    const rows = await this.csvParser.parseCsv(fileBuffer);
    result.totalRows = rows.length;

    // Add computed fields
    const enriched = rows.map(row => ({
      ...row,
      _importedAt: new Date().toISOString(),
      _sourceHash: this.hashRow(row),
    }));

    result.processedRows = enriched.length;
    result.validRows = enriched.length;
    result.outputData = enriched;
  }

  /**
   * Deduplicate rows by field
   */
  private deduplicateRows(rows: ParsedRow[], field: string): ParsedRow[] {
    const seen = new Set<string>();
    return rows.filter(row => {
      const value = row[field];
      if (seen.has(value)) {
        return false;
      }
      seen.add(value);
      return true;
    });
  }

  /**
   * Hash a row for deduplication/change detection
   */
  private hashRow(row: ParsedRow): string {
    const str = Object.values(row).sort().join('|');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string, tenantId: string): Promise<TransformJob> {
    const job = await this.jobRepo.findOne({
      where: { id: jobId, tenantId },
    });

    if (!job) {
      throw new NotFoundException(`Transform job ${jobId} not found`);
    }

    return job;
  }

  /**
   * Get transform history
   */
  async getTransformHistory(
    tenantId: string,
    options: { limit?: number; offset?: number; type?: TransformType },
  ): Promise<{ items: TransformJob[]; total: number }> {
    const qb = this.jobRepo
      .createQueryBuilder('job')
      .where('job.tenantId = :tenantId', { tenantId })
      .orderBy('job.createdAt', 'DESC');

    if (options.type) {
      qb.andWhere('job.transformType = :type', { type: options.type });
    }

    const [items, total] = await qb
      .skip(options.offset || 0)
      .take(options.limit || 20)
      .getManyAndCount();

    return { items, total };
  }

  /**
   * Auto-detect column mapping from CSV headers
   */
  async detectColumnMapping(
    fileBuffer: Buffer,
    targetSchema: string,
  ): Promise<ColumnMappingDto> {
    const rows = await this.csvParser.parseCsv(fileBuffer, { columns: true });
    
    if (rows.length === 0) {
      throw new BadRequestException('CSV file is empty');
    }

    const headers = Object.keys(rows[0]);
    return this.schemaMapper.autoDetectMapping(headers, targetSchema);
  }

  /**
   * Save custom schema mapping for reuse
   */
  async saveSchemaMapping(
    tenantId: string,
    name: string,
    mapping: ColumnMappingDto,
  ): Promise<SchemaMapping> {
    const existing = await this.mappingRepo.findOne({
      where: { tenantId, name },
    });

    if (existing) {
      existing.mapping = mapping;
      return this.mappingRepo.save(existing);
    }

    const schemaMapping = this.mappingRepo.create({
      tenantId,
      name,
      mapping,
    });
    return this.mappingRepo.save(schemaMapping);
  }

  /**
   * Get saved schema mappings
   */
  async getSchemaMappings(tenantId: string): Promise<SchemaMapping[]> {
    return this.mappingRepo.find({
      where: { tenantId },
      order: { name: 'ASC' },
    });
  }
}
