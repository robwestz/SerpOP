import { ImportStatus, ImportType } from '../entities/import-history.entity';

export class ImportResponseDto {
  id: string;
  type: ImportType;
  status: ImportStatus;
  fileName: string;
  totalRows: number;
  processedRows: number;
  successfulRows: number;
  failedRows: number;
  progress: number;
  errors?: Array<{
    row: number;
    field: string;
    value: any;
    error: string;
  }>;
  processingTimeMs?: number;
  createdAt: Date;
  completedAt?: Date;
}

export class ValidationResultDto {
  isValid: boolean;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  errors: Array<{
    row: number;
    field: string;
    value: any;
    error: string;
    severity: 'error' | 'warning';
  }>;
  warnings: Array<{
    row: number;
    field: string;
    value: any;
    warning: string;
  }>;
  summary: {
    canProceed: boolean;
    estimatedSuccessRate: number;
    recommendations: string[];
  };
}

export class ColumnMappingResponseDto {
  suggestedMapping: Record<string, string>;
  confidence: Record<string, number>; // 0-1 confidence for each mapping
  unmappedColumns: string[];
  requiredFields: string[];
  optionalFields: string[];
  examples: Record<string, any>; // Sample data for preview
}

export class ImportHistoryDto {
  imports: ImportResponseDto[];
  total: number;
  page: number;
  pageSize: number;
  stats: {
    totalImports: number;
    successfulImports: number;
    failedImports: number;
    totalRowsProcessed: number;
    averageProcessingTime: number;
    importsByType: Record<ImportType, number>;
  };
}
