/**
 * Data Validators Utility
 * Validation rules and functions for bulk data
 */

import type {
  EntityField,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ValidationSeverity,
  ValidationOptions,
  BulkEntityType,
} from '../types';

/**
 * Validate single field value
 */
export const validateFieldValue = (
  value: any,
  field: EntityField
): { valid: boolean; error?: string } => {
  // Check required
  if (field.required && (value === null || value === undefined || value === '')) {
    return { valid: false, error: `${field.label} is required` };
  }

  // If optional and empty, it's valid
  if (!field.required && (value === null || value === undefined || value === '')) {
    return { valid: true };
  }

  // Type validation
  if (field.type === 'number') {
    const num = Number(value);
    if (isNaN(num)) {
      return { valid: false, error: `${field.label} must be a number` };
    }

    // Range validation
    if (field.validation?.min !== undefined && num < field.validation.min) {
      return {
        valid: false,
        error: `${field.label} must be at least ${field.validation.min}`,
      };
    }
    if (field.validation?.max !== undefined && num > field.validation.max) {
      return {
        valid: false,
        error: `${field.label} must be at most ${field.validation.max}`,
      };
    }
  }

  if (field.type === 'string') {
    const str = String(value);

    // Length validation
    if (
      field.validation?.minLength !== undefined &&
      str.length < field.validation.minLength
    ) {
      return {
        valid: false,
        error: `${field.label} must be at least ${field.validation.minLength} characters`,
      };
    }
    if (
      field.validation?.maxLength !== undefined &&
      str.length > field.validation.maxLength
    ) {
      return {
        valid: false,
        error: `${field.label} must be at most ${field.validation.maxLength} characters`,
      };
    }

    // Pattern validation
    if (field.validation?.pattern) {
      const regex = new RegExp(field.validation.pattern);
      if (!regex.test(str)) {
        return {
          valid: false,
          error: `${field.label} format is invalid`,
        };
      }
    }
  }

  if (field.type === 'date') {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return { valid: false, error: `${field.label} must be a valid date` };
    }
  }

  if (field.type === 'boolean') {
    const validBooleans = ['true', 'false', '1', '0', 'yes', 'no', true, false, 1, 0];
    const lowerValue = String(value).toLowerCase();
    if (!validBooleans.includes(lowerValue) && !validBooleans.includes(value)) {
      return { valid: false, error: `${field.label} must be a boolean value` };
    }
  }

  // Enum validation
  if (field.validation?.enum && !field.validation.enum.includes(value)) {
    return {
      valid: false,
      error: `${field.label} must be one of: ${field.validation.enum.join(', ')}`,
    };
  }

  // Custom validation
  if (field.validation?.custom) {
    const result = field.validation.custom(value);
    if (result !== true) {
      return { valid: false, error: typeof result === 'string' ? result : `${field.label} is invalid` };
    }
  }

  return { valid: true };
};

/**
 * Validate single row
 */
export const validateRow = (
  row: Record<string, any>,
  fields: EntityField[],
  rowIndex: number
): ValidationError[] => {
  const errors: ValidationError[] = [];

  fields.forEach((field) => {
    const value = row[field.name];
    const validation = validateFieldValue(value, field);

    if (!validation.valid) {
      errors.push({
        row: rowIndex,
        field: field.name,
        value,
        message: validation.error || 'Validation failed',
        severity: ValidationSeverity.ERROR,
      });
    }
  });

  return errors;
};

/**
 * Validate all rows
 */
export const validateAllRows = (
  rows: Record<string, any>[],
  fields: EntityField[],
  options?: ValidationOptions
): ValidationResult => {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  const stopOnFirstError = options?.stopOnFirstError || false;
  const maxErrors = options?.maxErrors || 1000;

  for (let i = 0; i < rows.length; i++) {
    if (stopOnFirstError && errors.length > 0) {
      break;
    }

    if (errors.length >= maxErrors) {
      warnings.push({
        row: i,
        message: `Maximum error limit (${maxErrors}) reached. Validation stopped.`,
      });
      break;
    }

    const rowErrors = validateRow(rows[i], fields, i);
    errors.push(...rowErrors);

    // Add warnings for empty optional fields
    fields
      .filter((f) => !f.required)
      .forEach((field) => {
        const value = rows[i][field.name];
        if (value === null || value === undefined || value === '') {
          warnings.push({
            row: i,
            field: field.name,
            message: `Optional field '${field.label}' is empty`,
          });
        }
      });
  }

  // Check for duplicates if enabled
  if (options?.checkDuplicates) {
    const duplicates = findDuplicates(rows, fields);
    duplicates.forEach((dup) => {
      warnings.push({
        row: dup.rowIndex,
        message: `Duplicate row found at row ${dup.duplicateRow}`,
        suggestion: 'Consider removing duplicate entries',
      });
    });
  }

  const validRows = rows.length - new Set(errors.map((e) => e.row)).size;

  return {
    isValid: errors.length === 0,
    totalRows: rows.length,
    validRows,
    invalidRows: rows.length - validRows,
    errors,
    warnings,
    summary: generateValidationSummary(errors, warnings),
  };
};

/**
 * Find duplicate rows
 */
const findDuplicates = (
  rows: Record<string, any>[],
  fields: EntityField[]
): Array<{ rowIndex: number; duplicateRow: number }> => {
  const duplicates: Array<{ rowIndex: number; duplicateRow: number }> = [];
  const seen = new Map<string, number>();

  rows.forEach((row, index) => {
    // Create a hash of the row using all fields
    const hash = fields.map((f) => row[f.name]).join('|');

    if (seen.has(hash)) {
      duplicates.push({
        rowIndex: index,
        duplicateRow: seen.get(hash)!,
      });
    } else {
      seen.set(hash, index);
    }
  });

  return duplicates;
};

/**
 * Generate validation summary
 */
const generateValidationSummary = (
  errors: ValidationError[],
  warnings: ValidationWarning[]
) => {
  const errorsByField: Record<string, number> = {};
  const errorMessages: Record<string, number> = {};

  errors.forEach((error) => {
    errorsByField[error.field] = (errorsByField[error.field] || 0) + 1;
    errorMessages[error.message] = (errorMessages[error.message] || 0) + 1;
  });

  const commonErrors = Object.entries(errorMessages)
    .map(([message, count]) => ({ message, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const criticalErrors = errors.filter(
    (e) => e.severity === ValidationSeverity.ERROR
  ).length;

  return {
    totalErrors: errors.length,
    totalWarnings: warnings.length,
    criticalErrors,
    errorsByField,
    commonErrors,
  };
};

/**
 * Validate URL
 */
export const validateURL = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Validate email
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate domain
 */
export const validateDomain = (domain: string): boolean => {
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
  return domainRegex.test(domain);
};

/**
 * Validate keyword (basic)
 */
export const validateKeyword = (keyword: string): boolean => {
  return keyword.length > 0 && keyword.length <= 500;
};

/**
 * Validate positive number
 */
export const validatePositiveNumber = (value: any): boolean => {
  const num = Number(value);
  return !isNaN(num) && num >= 0;
};

/**
 * Validate integer
 */
export const validateInteger = (value: any): boolean => {
  const num = Number(value);
  return !isNaN(num) && Number.isInteger(num);
};

/**
 * Validate date range
 */
export const validateDateRange = (
  startDate: Date,
  endDate: Date
): { valid: boolean; error?: string } => {
  if (startDate > endDate) {
    return { valid: false, error: 'Start date must be before end date' };
  }
  return { valid: true };
};

/**
 * Entity-specific validators
 */
export const entityValidators = {
  keywords: (row: Record<string, any>) => {
    const errors: string[] = [];

    if (!row.keyword || !validateKeyword(row.keyword)) {
      errors.push('Invalid keyword');
    }

    if (row.volume !== undefined && !validatePositiveNumber(row.volume)) {
      errors.push('Volume must be a positive number');
    }

    if (row.difficulty !== undefined) {
      const diff = Number(row.difficulty);
      if (isNaN(diff) || diff < 0 || diff > 100) {
        errors.push('Difficulty must be between 0 and 100');
      }
    }

    return errors;
  },

  domains: (row: Record<string, any>) => {
    const errors: string[] = [];

    if (!row.domain || !validateDomain(row.domain)) {
      errors.push('Invalid domain');
    }

    if (row.url && !validateURL(row.url)) {
      errors.push('Invalid URL');
    }

    return errors;
  },

  backlinks: (row: Record<string, any>) => {
    const errors: string[] = [];

    if (row.source_url && !validateURL(row.source_url)) {
      errors.push('Invalid source URL');
    }

    if (row.target_url && !validateURL(row.target_url)) {
      errors.push('Invalid target URL');
    }

    if (row.anchor_text && row.anchor_text.length > 500) {
      errors.push('Anchor text too long (max 500 characters)');
    }

    return errors;
  },

  rankings: (row: Record<string, any>) => {
    const errors: string[] = [];

    if (!row.keyword) {
      errors.push('Keyword is required');
    }

    if (row.position !== undefined && !validatePositiveNumber(row.position)) {
      errors.push('Position must be a positive number');
    }

    if (row.url && !validateURL(row.url)) {
      errors.push('Invalid URL');
    }

    return errors;
  },
};

/**
 * Validate by entity type
 */
export const validateByEntityType = (
  row: Record<string, any>,
  entityType: BulkEntityType
): string[] => {
  const validator = entityValidators[entityType as keyof typeof entityValidators];
  return validator ? validator(row) : [];
};

export default {
  validateFieldValue,
  validateRow,
  validateAllRows,
  validateURL,
  validateEmail,
  validateDomain,
  validateKeyword,
  validatePositiveNumber,
  validateInteger,
  validateDateRange,
  validateByEntityType,
};
