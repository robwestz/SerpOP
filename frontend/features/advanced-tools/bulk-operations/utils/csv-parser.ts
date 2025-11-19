/**
 * CSV Parser Utility
 * Handles CSV file parsing with papaparse
 */

import Papa from 'papaparse';
import type { ParsedFile, ParseError, FileFormat } from '../types';

/**
 * CSV parsing configuration
 */
interface CSVParseConfig {
  delimiter?: string;
  newline?: string;
  skipEmptyLines?: boolean;
  header?: boolean;
  dynamicTyping?: boolean;
  preview?: number;
  encoding?: string;
}

/**
 * Parse CSV file
 */
export const parseCSV = async (
  file: File | string,
  config?: CSVParseConfig
): Promise<ParsedFile> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false, // Keep as strings for better control
      delimiter: config?.delimiter || '',
      newline: config?.newline || '',
      encoding: config?.encoding || 'utf-8',
      preview: config?.preview || 0,
      complete: (results) => {
        try {
          const headers = results.meta.fields || [];
          const rows = results.data as Record<string, any>[];
          const parseErrors: ParseError[] = results.errors.map((err) => ({
            row: err.row || 0,
            message: err.message,
            code: err.code,
          }));

          // Get preview (first 10 rows)
          const preview = rows.slice(0, 10);

          // Detect types
          const detectedTypes = detectColumnTypes(rows, headers);

          resolve({
            headers,
            rows,
            totalRows: rows.length,
            preview,
            detectedTypes,
            parseErrors,
          });
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      },
    });
  });
};

/**
 * Parse CSV from text content
 */
export const parseCSVText = (
  text: string,
  config?: CSVParseConfig
): ParsedFile => {
  const results = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    delimiter: config?.delimiter || '',
    newline: config?.newline || '',
  });

  const headers = results.meta.fields || [];
  const rows = results.data as Record<string, any>[];
  const parseErrors: ParseError[] = results.errors.map((err) => ({
    row: err.row || 0,
    message: err.message,
  }));

  const preview = rows.slice(0, 10);
  const detectedTypes = detectColumnTypes(rows, headers);

  return {
    headers,
    rows,
    totalRows: rows.length,
    preview,
    detectedTypes,
    parseErrors,
  };
};

/**
 * Detect column data types
 */
export const detectColumnTypes = (
  rows: Record<string, any>[],
  headers: string[]
): Record<string, string> => {
  const types: Record<string, string> = {};

  headers.forEach((header) => {
    const samples = rows
      .slice(0, 100) // Sample first 100 rows
      .map((row) => row[header])
      .filter((val) => val !== null && val !== undefined && val !== '');

    if (samples.length === 0) {
      types[header] = 'string';
      return;
    }

    // Check if all values are numbers
    const allNumbers = samples.every((val) => !isNaN(Number(val)));
    if (allNumbers) {
      types[header] = 'number';
      return;
    }

    // Check if all values are booleans
    const allBooleans = samples.every(
      (val) =>
        val.toLowerCase() === 'true' ||
        val.toLowerCase() === 'false' ||
        val === '0' ||
        val === '1'
    );
    if (allBooleans) {
      types[header] = 'boolean';
      return;
    }

    // Check if all values are dates
    const allDates = samples.every((val) => !isNaN(Date.parse(val)));
    if (allDates) {
      types[header] = 'date';
      return;
    }

    // Default to string
    types[header] = 'string';
  });

  return types;
};

/**
 * Export data to CSV
 */
export const exportToCSV = (
  data: Record<string, any>[],
  filename: string,
  options?: {
    delimiter?: string;
    newline?: string;
    quotes?: boolean;
    header?: boolean;
  }
): void => {
  const csv = Papa.unparse(data, {
    delimiter: options?.delimiter || ',',
    newline: options?.newline || '\r\n',
    quotes: options?.quotes !== false,
    header: options?.header !== false,
  });

  downloadCSV(csv, filename);
};

/**
 * Download CSV content as file
 */
export const downloadCSV = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

/**
 * Validate CSV structure
 */
export const validateCSVStructure = (
  parsed: ParsedFile,
  requiredHeaders: string[]
): { valid: boolean; missingHeaders: string[]; errors: string[] } => {
  const errors: string[] = [];
  const missingHeaders: string[] = [];

  // Check for missing headers
  requiredHeaders.forEach((required) => {
    if (!parsed.headers.includes(required)) {
      missingHeaders.push(required);
      errors.push(`Missing required header: ${required}`);
    }
  });

  // Check for empty file
  if (parsed.rows.length === 0) {
    errors.push('CSV file is empty');
  }

  // Check for duplicate headers
  const headerSet = new Set(parsed.headers);
  if (headerSet.size !== parsed.headers.length) {
    errors.push('CSV contains duplicate headers');
  }

  return {
    valid: errors.length === 0,
    missingHeaders,
    errors,
  };
};

/**
 * Clean CSV data
 */
export const cleanCSVData = (
  rows: Record<string, any>[]
): Record<string, any>[] => {
  return rows.map((row) => {
    const cleaned: Record<string, any> = {};

    Object.keys(row).forEach((key) => {
      let value = row[key];

      // Trim strings
      if (typeof value === 'string') {
        value = value.trim();
      }

      // Convert empty strings to null
      if (value === '') {
        value = null;
      }

      cleaned[key] = value;
    });

    return cleaned;
  });
};

/**
 * Detect CSV delimiter
 */
export const detectDelimiter = (content: string): string => {
  const delimiters = [',', ';', '\t', '|'];
  const firstLine = content.split('\n')[0];

  let maxCount = 0;
  let bestDelimiter = ',';

  delimiters.forEach((delimiter) => {
    const count = firstLine.split(delimiter).length;
    if (count > maxCount) {
      maxCount = count;
      bestDelimiter = delimiter;
    }
  });

  return bestDelimiter;
};

/**
 * Convert CSV to JSON
 */
export const csvToJSON = (csvContent: string): Record<string, any>[] => {
  const parsed = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  return parsed.data as Record<string, any>[];
};

/**
 * Convert JSON to CSV
 */
export const jsonToCSV = (data: Record<string, any>[]): string => {
  return Papa.unparse(data);
};

/**
 * Merge CSV files
 */
export const mergeCSVFiles = async (
  files: File[]
): Promise<Record<string, any>[]> => {
  const allData: Record<string, any>[] = [];

  for (const file of files) {
    const parsed = await parseCSV(file);
    allData.push(...parsed.rows);
  }

  return allData;
};

/**
 * Split CSV into chunks
 */
export const splitCSVIntoChunks = (
  rows: Record<string, any>[],
  chunkSize: number
): Record<string, any>[][] => {
  const chunks: Record<string, any>[][] = [];

  for (let i = 0; i < rows.length; i += chunkSize) {
    chunks.push(rows.slice(i, i + chunkSize));
  }

  return chunks;
};

/**
 * Get CSV statistics
 */
export const getCSVStatistics = (
  parsed: ParsedFile
): {
  totalRows: number;
  totalColumns: number;
  emptyRows: number;
  nullValues: number;
  uniqueValues: Record<string, number>;
} => {
  const emptyRows = parsed.rows.filter((row) =>
    Object.values(row).every((val) => !val)
  ).length;

  let nullValues = 0;
  const uniqueValues: Record<string, Set<any>> = {};

  parsed.headers.forEach((header) => {
    uniqueValues[header] = new Set();
  });

  parsed.rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      const value = row[key];
      if (value === null || value === undefined || value === '') {
        nullValues++;
      } else {
        uniqueValues[key]?.add(value);
      }
    });
  });

  const uniqueCounts: Record<string, number> = {};
  Object.keys(uniqueValues).forEach((key) => {
    uniqueCounts[key] = uniqueValues[key].size;
  });

  return {
    totalRows: parsed.rows.length,
    totalColumns: parsed.headers.length,
    emptyRows,
    nullValues,
    uniqueValues: uniqueCounts,
  };
};

export default {
  parseCSV,
  parseCSVText,
  detectColumnTypes,
  exportToCSV,
  downloadCSV,
  validateCSVStructure,
  cleanCSVData,
  detectDelimiter,
  csvToJSON,
  jsonToCSV,
  mergeCSVFiles,
  splitCSVIntoChunks,
  getCSVStatistics,
};
