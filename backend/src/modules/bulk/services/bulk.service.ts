import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImportHistory, ImportStatus, ImportType } from '../entities/import-history.entity';
import {
  ImportRequestDto,
  ValidateImportDto,
  ColumnMappingDto,
  RollbackImportDto,
} from '../dto/import-request.dto';
import {
  ImportResponseDto,
  ValidationResultDto,
  ColumnMappingResponseDto,
  ImportHistoryDto,
} from '../dto/import-response.dto';

@Injectable()
export class BulkService {
  constructor(
    @InjectRepository(ImportHistory)
    private readonly importHistoryRepository: Repository<ImportHistory>,
  ) {}

  /**
   * Calculate Levenshtein distance between two strings
   * Used for fuzzy column name matching
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const s1 = str1.toLowerCase();
    const s2 = str2.toLowerCase();
    const matrix: number[][] = [];

    for (let i = 0; i <= s2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= s1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= s2.length; i++) {
      for (let j = 1; j <= s1.length; j++) {
        if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1, // deletion
          );
        }
      }
    }

    return matrix[s2.length][s1.length];
  }

  /**
   * Calculate similarity between two strings (0-1)
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const distance = this.levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);
    return maxLength === 0 ? 1 : 1 - distance / maxLength;
  }

  /**
   * Get expected columns for import type
   */
  private getExpectedColumns(type: ImportType): {
    required: string[];
    optional: string[];
  } {
    const columnMappings = {
      [ImportType.KEYWORDS]: {
        required: ['keyword', 'search_volume'],
        optional: ['difficulty', 'cpc', 'url', 'position', 'traffic'],
      },
      [ImportType.BACKLINKS]: {
        required: ['source_url', 'target_url', 'anchor_text'],
        optional: ['domain_authority', 'page_authority', 'link_type', 'date_found'],
      },
      [ImportType.COMPETITORS]: {
        required: ['domain', 'name'],
        optional: ['description', 'estimated_traffic', 'keywords_count', 'backlinks_count'],
      },
      [ImportType.CONTENT]: {
        required: ['title', 'url'],
        optional: ['description', 'content', 'author', 'published_date', 'word_count'],
      },
      [ImportType.RANKINGS]: {
        required: ['keyword', 'url', 'position'],
        optional: ['search_volume', 'date', 'change', 'previous_position'],
      },
    };

    return columnMappings[type] || { required: [], optional: [] };
  }

  /**
   * Smart column mapping with Levenshtein distance
   */
  async suggestColumnMapping(dto: ColumnMappingDto): Promise<ColumnMappingResponseDto> {
    const { type, columns, useLevenshtein = true } = dto;
    const expectedColumns = this.getExpectedColumns(type);
    const allExpectedColumns = [...expectedColumns.required, ...expectedColumns.optional];

    const suggestedMapping: Record<string, string> = {};
    const confidence: Record<string, number> = {};
    const unmappedColumns: string[] = [];

    // Map each file column to expected column
    for (const fileColumn of columns) {
      let bestMatch: { column: string; similarity: number } | null = null;

      for (const expectedColumn of allExpectedColumns) {
        const similarity = useLevenshtein
          ? this.calculateSimilarity(fileColumn, expectedColumn)
          : fileColumn.toLowerCase() === expectedColumn.toLowerCase()
          ? 1
          : 0;

        if (!bestMatch || similarity > bestMatch.similarity) {
          bestMatch = { column: expectedColumn, similarity };
        }
      }

      // Only suggest mapping if confidence is above threshold
      if (bestMatch && bestMatch.similarity >= 0.6) {
        suggestedMapping[fileColumn] = bestMatch.column;
        confidence[fileColumn] = bestMatch.similarity;
      } else {
        unmappedColumns.push(fileColumn);
      }
    }

    // Generate sample data (mock - would come from actual file in production)
    const examples: Record<string, any> = {};
    for (const [fileCol, mappedCol] of Object.entries(suggestedMapping)) {
      examples[fileCol] = this.generateSampleData(mappedCol);
    }

    return {
      suggestedMapping,
      confidence,
      unmappedColumns,
      requiredFields: expectedColumns.required,
      optionalFields: expectedColumns.optional,
      examples,
    };
  }

  /**
   * Generate sample data for preview
   */
  private generateSampleData(column: string): any {
    const samples: Record<string, any> = {
      keyword: 'seo strategy',
      search_volume: 1200,
      difficulty: 45,
      cpc: 2.5,
      url: 'https://example.com/page',
      position: 3,
      traffic: 450,
      source_url: 'https://example.com/backlink',
      target_url: 'https://mysite.com',
      anchor_text: 'best seo tips',
      domain_authority: 65,
      page_authority: 58,
      link_type: 'editorial',
      domain: 'competitor.com',
      name: 'Competitor Name',
      title: 'Article Title',
      content: 'Article content here...',
      description: 'Brief description',
    };

    return samples[column] || 'sample value';
  }

  /**
   * Validate import data before processing
   */
  async validateImport(dto: ValidateImportDto): Promise<ValidationResultDto> {
    const { type, data, columnMapping } = dto;
    const expectedColumns = this.getExpectedColumns(type);

    const errors: ValidationResultDto['errors'] = [];
    const warnings: ValidationResultDto['warnings'] = [];
    let validRows = 0;

    // Validate each row
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      let rowValid = true;

      // Check required fields
      for (const requiredField of expectedColumns.required) {
        const fileColumn = this.findMappedColumn(requiredField, columnMapping);
        const value = row[fileColumn];

        if (!value || value === '' || value === null || value === undefined) {
          errors.push({
            row: i + 1,
            field: requiredField,
            value,
            error: `Required field '${requiredField}' is missing or empty`,
            severity: 'error',
          });
          rowValid = false;
        }
      }

      // Validate data types (basic validation)
      if (type === ImportType.KEYWORDS) {
        const volumeCol = this.findMappedColumn('search_volume', columnMapping);
        const volume = row[volumeCol];
        if (volume && isNaN(Number(volume))) {
          errors.push({
            row: i + 1,
            field: 'search_volume',
            value: volume,
            error: 'Search volume must be a number',
            severity: 'error',
          });
          rowValid = false;
        }
      }

      if (rowValid) {
        validRows++;
      }
    }

    const totalRows = data.length;
    const invalidRows = totalRows - validRows;
    const isValid = errors.filter((e) => e.severity === 'error').length === 0;
    const estimatedSuccessRate = totalRows > 0 ? validRows / totalRows : 0;

    const recommendations: string[] = [];
    if (invalidRows > totalRows * 0.1) {
      recommendations.push('More than 10% of rows have errors. Review your data before importing.');
    }
    if (invalidRows > 0 && invalidRows <= totalRows * 0.05) {
      recommendations.push('Only a few rows have errors. You can proceed and fix them later.');
    }
    if (validRows === totalRows) {
      recommendations.push('All rows are valid! Ready to import.');
    }

    return {
      isValid,
      totalRows,
      validRows,
      invalidRows,
      errors,
      warnings,
      summary: {
        canProceed: invalidRows < totalRows * 0.2, // Allow if < 20% errors
        estimatedSuccessRate,
        recommendations,
      },
    };
  }

  /**
   * Find mapped column name in mapping
   */
  private findMappedColumn(
    expectedColumn: string,
    mapping?: Record<string, string>,
  ): string {
    if (!mapping) return expectedColumn;

    // Find the file column that maps to this expected column
    for (const [fileColumn, mappedColumn] of Object.entries(mapping)) {
      if (mappedColumn === expectedColumn) {
        return fileColumn;
      }
    }

    return expectedColumn;
  }

  /**
   * Create import record
   */
  async createImport(
    dto: ImportRequestDto,
    userId: string,
    totalRows: number,
  ): Promise<ImportResponseDto> {
    const importRecord = this.importHistoryRepository.create({
      type: dto.type,
      status: ImportStatus.PENDING,
      fileName: dto.fileName,
      fileSize: dto.fileSize,
      originalFormat: dto.originalFormat,
      totalRows,
      processedRows: 0,
      successfulRows: 0,
      failedRows: 0,
      columnMapping: dto.columnMapping,
      validationRules: dto.validationRules,
      metadata: dto.metadata,
      progress: 0,
      userId,
    });

    const saved = await this.importHistoryRepository.save(importRecord);

    return this.mapToResponse(saved);
  }

  /**
   * Update import progress
   */
  async updateImportProgress(
    importId: string,
    processedRows: number,
    successfulRows: number,
    failedRows: number,
    errors?: any[],
  ): Promise<void> {
    const importRecord = await this.importHistoryRepository.findOne({
      where: { id: importId },
    });

    if (!importRecord) {
      throw new NotFoundException('Import record not found');
    }

    const progress = (processedRows / importRecord.totalRows) * 100;

    await this.importHistoryRepository.update(importId, {
      processedRows,
      successfulRows,
      failedRows,
      progress,
      errors: errors || importRecord.errors,
      status:
        processedRows === importRecord.totalRows
          ? ImportStatus.COMPLETED
          : ImportStatus.PROCESSING,
    });
  }

  /**
   * Complete import
   */
  async completeImport(importId: string, success: boolean, errorMessage?: string): Promise<void> {
    const importRecord = await this.importHistoryRepository.findOne({
      where: { id: importId },
    });

    if (!importRecord) {
      throw new NotFoundException('Import record not found');
    }

    const completedAt = new Date();
    const processingTimeMs = importRecord.startedAt
      ? completedAt.getTime() - importRecord.startedAt.getTime()
      : 0;

    await this.importHistoryRepository.update(importId, {
      status: success ? ImportStatus.COMPLETED : ImportStatus.FAILED,
      completedAt,
      processingTimeMs,
      errorMessage,
    });
  }

  /**
   * Get import by ID
   */
  async getImport(importId: string): Promise<ImportResponseDto> {
    const importRecord = await this.importHistoryRepository.findOne({
      where: { id: importId },
    });

    if (!importRecord) {
      throw new NotFoundException('Import record not found');
    }

    return this.mapToResponse(importRecord);
  }

  /**
   * Get import history with pagination and stats
   */
  async getImportHistory(
    userId: string,
    page = 1,
    pageSize = 50,
  ): Promise<ImportHistoryDto> {
    const [imports, total] = await this.importHistoryRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    // Calculate stats
    const allImports = await this.importHistoryRepository.find({
      where: { userId },
    });

    const stats = {
      totalImports: allImports.length,
      successfulImports: allImports.filter((i) => i.status === ImportStatus.COMPLETED).length,
      failedImports: allImports.filter((i) => i.status === ImportStatus.FAILED).length,
      totalRowsProcessed: allImports.reduce((sum, i) => sum + i.successfulRows, 0),
      averageProcessingTime:
        allImports.reduce((sum, i) => sum + (i.processingTimeMs || 0), 0) / allImports.length,
      importsByType: allImports.reduce((acc, i) => {
        acc[i.type] = (acc[i.type] || 0) + 1;
        return acc;
      }, {} as Record<ImportType, number>),
    };

    return {
      imports: imports.map((i) => this.mapToResponse(i)),
      total,
      page,
      pageSize,
      stats,
    };
  }

  /**
   * Rollback import
   */
  async rollbackImport(dto: RollbackImportDto, userId: string): Promise<ImportResponseDto> {
    const originalImport = await this.importHistoryRepository.findOne({
      where: { id: dto.importId, userId },
    });

    if (!originalImport) {
      throw new NotFoundException('Import record not found');
    }

    if (originalImport.status !== ImportStatus.COMPLETED) {
      throw new BadRequestException('Can only rollback completed imports');
    }

    // Create rollback record
    const rollbackRecord = this.importHistoryRepository.create({
      type: originalImport.type,
      status: ImportStatus.COMPLETED,
      fileName: `ROLLBACK_${originalImport.fileName}`,
      fileSize: 0,
      originalFormat: originalImport.originalFormat,
      totalRows: originalImport.successfulRows,
      processedRows: originalImport.successfulRows,
      successfulRows: originalImport.successfulRows,
      failedRows: 0,
      rollbackId: originalImport.id,
      metadata: {
        ...originalImport.metadata,
        isRollback: true,
        originalImportId: originalImport.id,
      },
      progress: 100,
      userId,
      startedAt: new Date(),
      completedAt: new Date(),
    });

    // In production, this would actually delete/revert the imported data
    // For now, we just create the rollback record

    const saved = await this.importHistoryRepository.save(rollbackRecord);

    return this.mapToResponse(saved);
  }

  /**
   * Delete import record
   */
  async deleteImport(importId: string, userId: string): Promise<void> {
    const importRecord = await this.importHistoryRepository.findOne({
      where: { id: importId, userId },
    });

    if (!importRecord) {
      throw new NotFoundException('Import record not found');
    }

    await this.importHistoryRepository.delete(importId);
  }

  /**
   * Map entity to response DTO
   */
  private mapToResponse(entity: ImportHistory): ImportResponseDto {
    return {
      id: entity.id,
      type: entity.type,
      status: entity.status,
      fileName: entity.fileName,
      totalRows: entity.totalRows,
      processedRows: entity.processedRows,
      successfulRows: entity.successfulRows,
      failedRows: entity.failedRows,
      progress: entity.progress,
      errors: entity.errors,
      processingTimeMs: entity.processingTimeMs,
      createdAt: entity.createdAt,
      completedAt: entity.completedAt,
    };
  }
}
