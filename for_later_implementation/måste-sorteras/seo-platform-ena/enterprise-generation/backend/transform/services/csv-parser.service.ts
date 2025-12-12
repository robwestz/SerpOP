/**
 * @fileoverview CSV Parser Service
 * 
 * High-performance streaming CSV parser for large SEO data exports.
 * Features:
 * - Streaming parsing for memory efficiency
 * - Auto-detection of delimiters and encodings
 * - Header normalization
 * - Error recovery for malformed rows
 */

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Readable } from 'stream';
import * as csv from 'csv-parse';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface ParseOptions {
  delimiter?: string;
  quote?: string;
  escape?: string;
  columns?: boolean | string[];
  skipRows?: number;
  maxRows?: number;
  encoding?: BufferEncoding;
  relaxColumnCount?: boolean;
  trimHeaders?: boolean;
}

export type ParsedRow = Record<string, string>;

export interface ParseResult {
  rows: ParsedRow[];
  headers: string[];
  totalRows: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class CsvParserService {
  private readonly logger = new Logger(CsvParserService.name);

  /**
   * Parse CSV buffer to array of objects
   */
  async parseCsv(
    buffer: Buffer,
    options: ParseOptions = {},
  ): Promise<ParsedRow[]> {
    const result = await this.parseWithMetadata(buffer, options);
    return result.rows;
  }

  /**
   * Parse CSV with full metadata
   */
  async parseWithMetadata(
    buffer: Buffer,
    options: ParseOptions = {},
  ): Promise<ParseResult> {
    // Auto-detect delimiter if not specified
    const delimiter = options.delimiter || this.detectDelimiter(buffer);
    
    // Convert buffer to string with encoding detection
    const content = this.decodeBuffer(buffer, options.encoding);
    
    const result: ParseResult = {
      rows: [],
      headers: [],
      totalRows: 0,
      errors: [],
    };

    return new Promise((resolve, reject) => {
      const parser = csv.parse({
        delimiter,
        quote: options.quote || '"',
        escape: options.escape || '"',
        columns: options.columns !== false,
        skip_empty_lines: true,
        relax_column_count: options.relaxColumnCount !== false,
        from_line: (options.skipRows || 0) + 1,
        to_line: options.maxRows ? (options.skipRows || 0) + options.maxRows : undefined,
        trim: true,
        skip_records_with_error: true,
        on_record: (record, context) => {
          // Capture headers on first data row
          if (context.lines === 1 && Array.isArray(options.columns)) {
            result.headers = options.columns;
          } else if (context.lines === 1 && typeof record === 'object') {
            result.headers = Object.keys(record);
          }
          
          result.totalRows++;
          return record;
        },
      });

      parser.on('readable', () => {
        let record;
        while ((record = parser.read()) !== null) {
          if (options.trimHeaders && typeof record === 'object') {
            record = this.trimObjectKeys(record);
          }
          result.rows.push(record);
        }
      });

      parser.on('error', (error) => {
        result.errors.push({
          row: result.totalRows,
          message: error.message,
        });
        // Don't reject - continue parsing
      });

      parser.on('end', () => {
        this.logger.debug(
          `Parsed ${result.rows.length} rows, ${result.errors.length} errors`
        );
        resolve(result);
      });

      // Write content to parser
      const readable = Readable.from([content]);
      readable.pipe(parser);
    });
  }

  /**
   * Stream parse for very large files
   */
  async *streamParse(
    buffer: Buffer,
    options: ParseOptions = {},
  ): AsyncGenerator<ParsedRow> {
    const delimiter = options.delimiter || this.detectDelimiter(buffer);
    const content = this.decodeBuffer(buffer, options.encoding);

    const parser = csv.parse({
      delimiter,
      quote: options.quote || '"',
      columns: options.columns !== false,
      skip_empty_lines: true,
      relax_column_count: options.relaxColumnCount !== false,
      from_line: (options.skipRows || 0) + 1,
      trim: true,
    });

    const readable = Readable.from([content]);
    readable.pipe(parser);

    for await (const record of parser) {
      yield record as ParsedRow;
    }
  }

  /**
   * Get headers from CSV without parsing entire file
   */
  async getHeaders(buffer: Buffer, options: ParseOptions = {}): Promise<string[]> {
    const delimiter = options.delimiter || this.detectDelimiter(buffer);
    const content = this.decodeBuffer(buffer, options.encoding);
    
    // Get first line
    const firstLine = content.split(/\r?\n/)[options.skipRows || 0];
    if (!firstLine) {
      throw new BadRequestException('CSV file is empty');
    }

    // Parse just the header line
    return new Promise((resolve, reject) => {
      csv.parse(firstLine, {
        delimiter,
        quote: options.quote || '"',
        trim: true,
      }, (err, records) => {
        if (err) {
          reject(new BadRequestException(`Invalid CSV header: ${err.message}`));
        } else if (records && records[0]) {
          resolve(records[0]);
        } else {
          reject(new BadRequestException('Could not parse CSV headers'));
        }
      });
    });
  }

  /**
   * Validate CSV structure
   */
  async validate(
    buffer: Buffer,
    expectedColumns?: string[],
  ): Promise<{
    valid: boolean;
    errors: string[];
    warnings: string[];
    rowCount: number;
    columnCount: number;
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];
    let rowCount = 0;
    let columnCount = 0;

    try {
      const headers = await this.getHeaders(buffer);
      columnCount = headers.length;

      if (columnCount === 0) {
        errors.push('No columns found in CSV');
      }

      // Check for expected columns
      if (expectedColumns) {
        const missingColumns = expectedColumns.filter(
          col => !headers.some(h => h.toLowerCase() === col.toLowerCase())
        );
        if (missingColumns.length > 0) {
          errors.push(`Missing required columns: ${missingColumns.join(', ')}`);
        }
      }

      // Check for duplicate headers
      const headerCounts = new Map<string, number>();
      for (const header of headers) {
        const lower = header.toLowerCase();
        headerCounts.set(lower, (headerCounts.get(lower) || 0) + 1);
      }
      for (const [header, count] of headerCounts) {
        if (count > 1) {
          warnings.push(`Duplicate column header: ${header}`);
        }
      }

      // Count rows
      const result = await this.parseWithMetadata(buffer, { maxRows: 100000 });
      rowCount = result.totalRows;

      if (result.errors.length > 0) {
        warnings.push(`${result.errors.length} rows had parsing issues`);
      }

    } catch (error) {
      errors.push(error.message);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      rowCount,
      columnCount,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Auto-detect delimiter from content
   */
  private detectDelimiter(buffer: Buffer): string {
    const sample = buffer.slice(0, 10000).toString('utf-8');
    const firstLines = sample.split(/\r?\n/).slice(0, 5).join('\n');

    const delimiters = [',', ';', '\t', '|'];
    const counts = delimiters.map(d => ({
      delimiter: d,
      count: (firstLines.match(new RegExp(`\\${d}`, 'g')) || []).length,
    }));

    // Find delimiter with most consistent count per line
    const lines = firstLines.split(/\r?\n/).filter(l => l.trim());
    let bestDelimiter = ',';
    let bestScore = 0;

    for (const d of delimiters) {
      const countsPerLine = lines.map(line => 
        (line.match(new RegExp(`\\${d}`, 'g')) || []).length
      );
      
      if (countsPerLine.length === 0) continue;
      
      const allSame = countsPerLine.every(c => c === countsPerLine[0]);
      const score = allSame ? countsPerLine[0] * 2 : Math.max(...countsPerLine);
      
      if (score > bestScore) {
        bestScore = score;
        bestDelimiter = d;
      }
    }

    this.logger.debug(`Detected delimiter: "${bestDelimiter === '\t' ? 'TAB' : bestDelimiter}"`);
    return bestDelimiter;
  }

  /**
   * Decode buffer with encoding detection
   */
  private decodeBuffer(buffer: Buffer, encoding?: BufferEncoding): string {
    // Check for BOM to detect encoding
    if (buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
      // UTF-8 BOM
      return buffer.slice(3).toString('utf-8');
    }
    if (buffer[0] === 0xFF && buffer[1] === 0xFE) {
      // UTF-16 LE BOM
      return buffer.slice(2).toString('utf16le');
    }
    if (buffer[0] === 0xFE && buffer[1] === 0xFF) {
      // UTF-16 BE BOM - convert manually
      const utf16be = buffer.slice(2);
      const swapped = Buffer.alloc(utf16be.length);
      for (let i = 0; i < utf16be.length; i += 2) {
        swapped[i] = utf16be[i + 1];
        swapped[i + 1] = utf16be[i];
      }
      return swapped.toString('utf16le');
    }

    // Use provided encoding or default to utf-8
    return buffer.toString(encoding || 'utf-8');
  }

  /**
   * Trim whitespace from object keys
   */
  private trimObjectKeys(obj: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key.trim()] = value;
    }
    return result;
  }
}
