/**
 * Data Mapper Utility
 * Handles column mapping and data transformation
 */

import type {
  ColumnMapping,
  MappingConfiguration,
  EntityField,
  TransformationType,
  AutoDetectionResult,
  ColumnSuggestion,
  BulkEntityType,
} from '../types';

/**
 * String similarity calculation using Levenshtein distance
 */
const levenshteinDistance = (str1: string, str2: string): number => {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]) + 1;
      }
    }
  }

  return dp[m][n];
};

/**
 * Calculate similarity score between two strings
 */
export const calculateSimilarity = (str1: string, str2: string): number => {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  if (s1 === s2) return 1.0;

  const distance = levenshteinDistance(s1, s2);
  const maxLength = Math.max(s1.length, s2.length);

  return 1 - distance / maxLength;
};

/**
 * Auto-detect column mapping based on field names
 */
export const autoDetectMapping = (
  sourceColumns: string[],
  targetFields: EntityField[],
  entityType: BulkEntityType
): AutoDetectionResult => {
  const mappings: ColumnMapping[] = [];
  const suggestions: ColumnSuggestion[] = [];
  let totalConfidence = 0;

  sourceColumns.forEach((sourceColumn) => {
    const matches = targetFields.map((field) => {
      // Calculate similarity scores
      const nameScore = calculateSimilarity(sourceColumn, field.name);
      const labelScore = calculateSimilarity(sourceColumn, field.label);

      // Check for common aliases
      const aliasScore = checkCommonAliases(sourceColumn, field.name);

      // Combined score
      const score = Math.max(nameScore, labelScore, aliasScore);

      return {
        field,
        score,
      };
    });

    // Sort by score descending
    matches.sort((a, b) => b.score - a.score);

    const bestMatch = matches[0];

    // If score is high enough, create mapping
    if (bestMatch.score >= 0.7) {
      mappings.push({
        sourceColumn,
        targetField: bestMatch.field.name,
        transformation: TransformationType.NONE,
        skipIfEmpty: !bestMatch.field.required,
      });

      totalConfidence += bestMatch.score;
    }

    // Add suggestions for all reasonable matches
    matches
      .filter((m) => m.score >= 0.5)
      .slice(0, 3)
      .forEach((match) => {
        suggestions.push({
          sourceColumn,
          suggestedField: match.field.name,
          confidence: match.score,
          reason: getSuggestionReason(match.score),
        });
      });
  });

  const overallConfidence =
    mappings.length > 0 ? totalConfidence / mappings.length : 0;

  return {
    mapping: {
      entityType,
      mappings,
      autoDetected: true,
      confidence: overallConfidence,
    },
    confidence: overallConfidence,
    suggestions,
  };
};

/**
 * Check common field aliases
 */
const checkCommonAliases = (sourceColumn: string, targetField: string): number => {
  const aliases: Record<string, string[]> = {
    keyword: ['kw', 'search_term', 'query', 'term', 'phrase'],
    url: ['link', 'page', 'address', 'uri'],
    domain: ['site', 'website', 'host'],
    title: ['page_title', 'heading', 'headline'],
    description: ['desc', 'meta_description', 'summary'],
    volume: ['search_volume', 'searches', 'traffic'],
    difficulty: ['kd', 'competition', 'competitiveness'],
    cpc: ['cost_per_click', 'ppc', 'bid'],
    rank: ['position', 'ranking', 'serp_position'],
    backlinks: ['links', 'inbound_links', 'referring_links'],
    anchor_text: ['anchor', 'link_text'],
    da: ['domain_authority', 'authority'],
    pa: ['page_authority'],
  };

  const source = sourceColumn.toLowerCase().replace(/[_\s-]/g, '');
  const target = targetField.toLowerCase().replace(/[_\s-]/g, '');

  if (aliases[target]) {
    const matchingAlias = aliases[target].find((alias) => {
      const normalizedAlias = alias.replace(/[_\s-]/g, '');
      return source === normalizedAlias || source.includes(normalizedAlias);
    });

    return matchingAlias ? 0.9 : 0;
  }

  return 0;
};

/**
 * Get suggestion reason based on confidence score
 */
const getSuggestionReason = (confidence: number): string => {
  if (confidence >= 0.9) return 'Exact or near-exact match';
  if (confidence >= 0.7) return 'Strong similarity';
  if (confidence >= 0.5) return 'Possible match';
  return 'Low confidence';
};

/**
 * Validate mapping configuration
 */
export const validateMappingConfiguration = (
  mapping: MappingConfiguration,
  requiredFields: EntityField[]
): { valid: boolean; errors: string[]; warnings: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check if all required fields are mapped
  const mappedFields = mapping.mappings.map((m) => m.targetField);
  const missingRequired = requiredFields
    .filter((f) => f.required)
    .filter((f) => !mappedFields.includes(f.name));

  if (missingRequired.length > 0) {
    errors.push(
      `Missing required fields: ${missingRequired.map((f) => f.label).join(', ')}`
    );
  }

  // Check for duplicate mappings
  const targetFieldCounts: Record<string, number> = {};
  mapping.mappings.forEach((m) => {
    targetFieldCounts[m.targetField] = (targetFieldCounts[m.targetField] || 0) + 1;
  });

  Object.entries(targetFieldCounts).forEach(([field, count]) => {
    if (count > 1) {
      errors.push(`Field '${field}' is mapped multiple times`);
    }
  });

  // Check for unmapped source columns
  const totalSourceColumns = mapping.mappings.length;
  if (totalSourceColumns < requiredFields.length) {
    warnings.push('Some fields are not mapped');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
};

/**
 * Apply transformation to value
 */
export const applyTransformation = (
  value: any,
  transformation: TransformationType,
  customTransform?: (value: any) => any
): any => {
  if (value === null || value === undefined) return value;

  if (customTransform) {
    return customTransform(value);
  }

  const strValue = String(value);

  switch (transformation) {
    case TransformationType.TRIM:
      return strValue.trim();

    case TransformationType.LOWERCASE:
      return strValue.toLowerCase();

    case TransformationType.UPPERCASE:
      return strValue.toUpperCase();

    case TransformationType.CAPITALIZE:
      return strValue.charAt(0).toUpperCase() + strValue.slice(1).toLowerCase();

    case TransformationType.REMOVE_SPACES:
      return strValue.replace(/\s+/g, '');

    case TransformationType.REMOVE_HTML:
      return strValue.replace(/<[^>]*>/g, '');

    case TransformationType.PARSE_DATE:
      const date = new Date(strValue);
      return isNaN(date.getTime()) ? null : date;

    case TransformationType.PARSE_NUMBER:
      const num = Number(strValue.replace(/,/g, ''));
      return isNaN(num) ? null : num;

    case TransformationType.PARSE_BOOLEAN:
      const lower = strValue.toLowerCase();
      if (lower === 'true' || lower === '1' || lower === 'yes') return true;
      if (lower === 'false' || lower === '0' || lower === 'no') return false;
      return null;

    case TransformationType.NONE:
    default:
      return value;
  }
};

/**
 * Map row data using mapping configuration
 */
export const mapRowData = (
  row: Record<string, any>,
  mapping: MappingConfiguration
): Record<string, any> => {
  const mappedRow: Record<string, any> = {};

  mapping.mappings.forEach((columnMapping) => {
    let value = row[columnMapping.sourceColumn];

    // Skip if empty and configured to do so
    if (
      columnMapping.skipIfEmpty &&
      (value === null || value === undefined || value === '')
    ) {
      return;
    }

    // Apply transformation
    if (columnMapping.transformation) {
      value = applyTransformation(
        value,
        columnMapping.transformation,
        columnMapping.customTransform
      );
    }

    // Use default value if still empty
    if (
      (value === null || value === undefined || value === '') &&
      columnMapping.defaultValue !== undefined
    ) {
      value = columnMapping.defaultValue;
    }

    mappedRow[columnMapping.targetField] = value;
  });

  return mappedRow;
};

/**
 * Map all rows using mapping configuration
 */
export const mapAllRows = (
  rows: Record<string, any>[],
  mapping: MappingConfiguration
): Record<string, any>[] => {
  return rows.map((row) => mapRowData(row, mapping));
};

/**
 * Get unmapped columns
 */
export const getUnmappedColumns = (
  sourceColumns: string[],
  mapping: MappingConfiguration
): string[] => {
  const mappedColumns = mapping.mappings.map((m) => m.sourceColumn);
  return sourceColumns.filter((col) => !mappedColumns.includes(col));
};

/**
 * Get unmapped fields
 */
export const getUnmappedFields = (
  targetFields: EntityField[],
  mapping: MappingConfiguration
): EntityField[] => {
  const mappedFields = mapping.mappings.map((m) => m.targetField);
  return targetFields.filter((field) => !mappedFields.includes(field.name));
};

/**
 * Create mapping from template
 */
export const createMappingFromTemplate = (
  sourceColumns: string[],
  template: Record<string, string>
): ColumnMapping[] => {
  return sourceColumns
    .filter((col) => template[col])
    .map((col) => ({
      sourceColumn: col,
      targetField: template[col],
      transformation: TransformationType.NONE,
      skipIfEmpty: false,
    }));
};

/**
 * Export mapping as template
 */
export const exportMappingAsTemplate = (
  mapping: MappingConfiguration
): Record<string, string> => {
  const template: Record<string, string> = {};
  mapping.mappings.forEach((m) => {
    template[m.sourceColumn] = m.targetField;
  });
  return template;
};

/**
 * Preview mapped data
 */
export const previewMappedData = (
  rows: Record<string, any>[],
  mapping: MappingConfiguration,
  limit: number = 5
): {
  original: Record<string, any>[];
  mapped: Record<string, any>[];
} => {
  const previewRows = rows.slice(0, limit);
  const mappedRows = mapAllRows(previewRows, mapping);

  return {
    original: previewRows,
    mapped: mappedRows,
  };
};

/**
 * Get mapping statistics
 */
export const getMappingStatistics = (
  mapping: MappingConfiguration,
  sourceColumns: string[],
  targetFields: EntityField[]
): {
  totalSourceColumns: number;
  totalTargetFields: number;
  mappedColumns: number;
  mappedFields: number;
  unmappedColumns: number;
  unmappedRequiredFields: number;
  mappingCompleteness: number;
} => {
  const mappedColumns = mapping.mappings.length;
  const mappedFieldNames = mapping.mappings.map((m) => m.targetField);
  const mappedFields = mappedFieldNames.length;

  const unmappedRequiredFields = targetFields.filter(
    (f) => f.required && !mappedFieldNames.includes(f.name)
  ).length;

  const mappingCompleteness = (mappedFields / targetFields.length) * 100;

  return {
    totalSourceColumns: sourceColumns.length,
    totalTargetFields: targetFields.length,
    mappedColumns,
    mappedFields,
    unmappedColumns: sourceColumns.length - mappedColumns,
    unmappedRequiredFields,
    mappingCompleteness: Math.round(mappingCompleteness),
  };
};

export default {
  calculateSimilarity,
  autoDetectMapping,
  validateMappingConfiguration,
  applyTransformation,
  mapRowData,
  mapAllRows,
  getUnmappedColumns,
  getUnmappedFields,
  createMappingFromTemplate,
  exportMappingAsTemplate,
  previewMappedData,
  getMappingStatistics,
};
