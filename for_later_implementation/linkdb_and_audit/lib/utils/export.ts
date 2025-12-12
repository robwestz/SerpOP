/**
 * Export Utilities
 * 
 * Functions for exporting data to CSV format.
 * 
 * @module
 * @example
 * ```tsx
 * import { exportToCSV } from '@/lib/utils/export';
 * 
 * exportToCSV(links, 'links-export.csv', {
 *   columns: ['id', 'publishing_domain', 'anchor_text'],
 *   headers: ['ID', 'Domain', 'Anchor Text']
 * });
 * ```
 */

/**
 * Convert array of objects to CSV string
 */
export function arrayToCSV<T extends Record<string, any>>(
  data: T[],
  options?: {
    columns?: (keyof T)[];
    headers?: string[];
    delimiter?: string;
  }
): string {
  const {
    columns = Object.keys(data[0] || {}) as (keyof T)[],
    headers = columns.map(col => String(col)),
    delimiter = ',',
  } = options || {};

  // Create header row
  const headerRow = headers.map(header => escapeCSVValue(header)).join(delimiter);

  // Create data rows
  const dataRows = data.map(row => {
    return columns
      .map(col => {
        const value = row[col];
        return escapeCSVValue(value);
      })
      .join(delimiter);
  });

  return [headerRow, ...dataRows].join('\n');
}

/**
 * Escape CSV value (handle commas, quotes, newlines)
 */
function escapeCSVValue(value: any): string {
  if (value === null || value === undefined) {
    return '';
  }

  const stringValue = String(value);

  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
}

/**
 * Download CSV file
 */
export function downloadCSV(csvContent: string, filename: string): void {
  // Add BOM for Excel UTF-8 support
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up
  URL.revokeObjectURL(url);
}

/**
 * Export array of objects to CSV file
 */
export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  options?: {
    columns?: (keyof T)[];
    headers?: string[];
    delimiter?: string;
  }
): void {
  if (!data || data.length === 0) {
    throw new Error('No data to export');
  }

  const csvContent = arrayToCSV(data, options);
  downloadCSV(csvContent, filename);
}

/**
 * Format date for export
 */
export function formatDateForExport(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

/**
 * Format timestamp for export
 */
export function formatTimestampForExport(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString(); // Local date and time
}

/**
 * Preset export configurations
 */
export const exportPresets = {
  links: {
    columns: [
      'id',
      'publishing_domain',
      'target_url',
      'anchor_text',
      'published_date',
      'link_type',
      'notes',
    ],
    headers: [
      'ID',
      'Publishing Domain',
      'Target URL',
      'Anchor Text',
      'Published Date',
      'Link Type',
      'Notes',
    ],
  },
  customers: {
    columns: [
      'id',
      'customer_name',
      'brand_name',
      'website',
      'industry',
      'status',
      'created_at',
    ],
    headers: [
      'ID',
      'Customer Name',
      'Brand Name',
      'Website',
      'Industry',
      'Status',
      'Created At',
    ],
  },
  anchorAnalysis: {
    columns: ['anchor_text', 'count', 'percentage'],
    headers: ['Anchor Text', 'Count', 'Percentage'],
  },
  domainQuality: {
    columns: ['domain', 'authority_score', 'link_count', 'status'],
    headers: ['Domain', 'Authority Score', 'Link Count', 'Status'],
  },
} as const;

/**
 * Example usage:
 * 
 * // Export links
 * exportToCSV(links, 'links-export.csv', exportPresets.links);
 * 
 * // Export with custom columns
 * exportToCSV(customers, 'customers.csv', {
 *   columns: ['customer_name', 'website', 'status'],
 *   headers: ['Name', 'Website', 'Status']
 * });
 * 
 * // Export selected items
 * const selectedLinks = links.filter(link => selectedIds.includes(link.id));
 * exportToCSV(selectedLinks, 'selected-links.csv', exportPresets.links);
 */
