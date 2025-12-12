/**
 * Export Utilities
 * 
 * Functions for exporting data to CSV/Excel
 */

/**
 * Convert array of objects to CSV string
 * 
 * @param data - Array of objects
 * @param columns - Column definitions (optional)
 * @returns CSV string
 * 
 * @example
 * const data = [
 *   { name: 'John', age: 30 },
 *   { name: 'Jane', age: 25 },
 * ];
 * const csv = arrayToCSV(data);
 */
export function arrayToCSV<T extends Record<string, any>>(
  data: T[],
  columns?: { key: keyof T; label: string }[]
): string {
  if (data.length === 0) return '';

  // If no columns specified, use all keys from first object
  const cols = columns || Object.keys(data[0]).map((key) => ({ key, label: key }));

  // Header row
  const header = cols.map((col) => escapeCSVValue(col.label)).join(',');

  // Data rows
  const rows = data.map((row) =>
    cols
      .map((col) => {
        const value = row[col.key];
        return escapeCSVValue(value);
      })
      .join(',')
  );

  return [header, ...rows].join('\n');
}

/**
 * Escape CSV value (handle commas, quotes, newlines)
 */
function escapeCSVValue(value: any): string {
  if (value === null || value === undefined) return '';
  
  const str = String(value);
  
  // If value contains comma, quote, or newline, wrap in quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  
  return str;
}

/**
 * Download CSV file
 * 
 * @param csv - CSV string
 * @param filename - Filename (without .csv extension)
 * 
 * @example
 * const csv = arrayToCSV(data);
 * downloadCSV(csv, 'customers');
 */
export function downloadCSV(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

/**
 * Export array to CSV and download
 * 
 * @param data - Array of objects to export
 * @param filename - Filename (without .csv)
 * @param columns - Column definitions (optional)
 * 
 * @example
 * exportToCSV(customers, 'customers', [
 *   { key: 'brand', label: 'Brand Name' },
 *   { key: 'domain', label: 'Domain' },
 *   { key: 'total_links', label: 'Total Links' },
 * ]);
 */
export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  columns?: { key: keyof T; label: string }[]
): void {
  const csv = arrayToCSV(data, columns);
  downloadCSV(csv, filename);
}

/**
 * Format date for export
 */
export function formatDateForExport(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

/**
 * Format number for export
 */
export function formatNumberForExport(num: number, decimals: number = 2): string {
  return num.toFixed(decimals);
}
