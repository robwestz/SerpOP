import { IsEnum, IsNotEmpty, IsOptional, IsObject, IsBoolean, IsNumber } from 'class-validator';
import { ImportType } from '../entities/import-history.entity';

export class ImportRequestDto {
  @IsEnum(ImportType)
  @IsNotEmpty()
  type: ImportType;

  @IsNotEmpty()
  fileName: string;

  @IsNumber()
  fileSize: number;

  @IsNotEmpty()
  originalFormat: string; // csv, xlsx, json

  @IsObject()
  @IsOptional()
  columnMapping?: Record<string, string>;

  @IsBoolean()
  @IsOptional()
  autoDetectMapping?: boolean;

  @IsBoolean()
  @IsOptional()
  validateBeforeImport?: boolean;

  @IsObject()
  @IsOptional()
  validationRules?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class ValidateImportDto {
  @IsEnum(ImportType)
  @IsNotEmpty()
  type: ImportType;

  @IsNotEmpty()
  data: any[]; // Parsed data rows

  @IsObject()
  @IsOptional()
  columnMapping?: Record<string, string>;

  @IsObject()
  @IsOptional()
  validationRules?: Record<string, any>;
}

export class ColumnMappingDto {
  @IsEnum(ImportType)
  @IsNotEmpty()
  type: ImportType;

  @IsNotEmpty()
  columns: string[]; // Columns from uploaded file

  @IsBoolean()
  @IsOptional()
  useLevenshtein?: boolean; // Use fuzzy matching
}

export class RollbackImportDto {
  @IsNotEmpty()
  importId: string;
}
