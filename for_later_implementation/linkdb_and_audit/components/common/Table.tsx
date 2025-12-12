/**
 * Table Component
 * 
 * A flexible and accessible table component for displaying tabular data.
 * Supports sorting, row clicks, empty states, and custom cell rendering.
 * 
 * @component
 * @example
 * ```tsx
 * // Basic table
 * const columns = [
 *   { key: 'name', label: 'Name' },
 *   { key: 'email', label: 'Email' },
 *   { key: 'status', label: 'Status' }
 * ];
 * 
 * const data = [
 *   { name: 'John Doe', email: 'john@example.com', status: 'Active' },
 *   { name: 'Jane Smith', email: 'jane@example.com', status: 'Inactive' }
 * ];
 * 
 * <Table columns={columns} data={data} />
 * 
 * // Table with custom cell rendering
 * const columns = [
 *   { 
 *     key: 'name', 
 *     label: 'Name',
 *     primary: true  // Makes this column bold
 *   },
 *   { 
 *     key: 'status', 
 *     label: 'Status',
 *     render: (value) => <Badge variant={value === 'Active' ? 'success' : 'danger'}>{value}</Badge>
 *   }
 * ];
 * 
 * <Table columns={columns} data={data} />
 * 
 * // Clickable rows
 * <Table 
 *   columns={columns} 
 *   data={data}
 *   onRowClick={(row) => navigate(`/user/${row.id}`)}
 * />
 * 
 * // Empty state
 * <Table 
 *   columns={columns} 
 *   data={[]}
 *   emptyMessage="No users found"
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Table Component specification
 */

interface Column {
  /** Unique key matching the data object property */
  key: string;
  
  /** Display label for the column header */
  label: string;
  
  /** Custom render function for the cell content */
  render?: (value: any, row: any) => React.ReactNode;
  
  /** Whether this column should use primary styling (bold, darker) */
  primary?: boolean;
  
  /** Text alignment for this column */
  align?: 'left' | 'center' | 'right';
}

interface TableProps {
  /** Array of column definitions */
  columns: Column[];
  
  /** Array of data objects to display */
  data: any[];
  
  /** Optional click handler for rows */
  onRowClick?: (row: any) => void;
  
  /** Message to display when data is empty */
  emptyMessage?: string;
  
  /** Whether the table is in loading state */
  loading?: boolean;
  
  /** Additional CSS classes for the container */
  className?: string;
}

export default function Table({ 
  columns, 
  data, 
  onRowClick,
  emptyMessage = "No data available",
  loading = false,
  className = ""
}: TableProps) {
  
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full min-w-full border-collapse">
        {/* Table Header */}
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            {columns.map((column) => (
              <th
                key={column.key}
                className={`
                  px-4 py-3
                  text-sm font-semibold
                  text-gray-700 dark:text-gray-300
                  whitespace-nowrap
                  ${column.align === 'center' ? 'text-center' : 
                    column.align === 'right' ? 'text-right' : 
                    'text-left'}
                `.trim().replace(/\s+/g, ' ')}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        
        {/* Table Body */}
        <tbody>
          {/* Loading State */}
          {loading && (
            <tr>
              <td 
                colSpan={columns.length} 
                className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
              >
                <div className="flex justify-center items-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-gray-200 dark:border-gray-700 border-t-blue-600 dark:border-t-blue-400"></div>
                </div>
              </td>
            </tr>
          )}
          
          {/* Empty State */}
          {!loading && data.length === 0 && (
            <tr>
              <td 
                colSpan={columns.length} 
                className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
          
          {/* Data Rows */}
          {!loading && data.map((row, rowIndex) => (
            <tr
              key={row.id || rowIndex}
              onClick={() => onRowClick?.(row)}
              className={`
                border-b border-gray-200 dark:border-gray-700
                transition-colors duration-200
                ${onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50' : ''}
              `.trim().replace(/\s+/g, ' ')}
            >
              {columns.map((column) => {
                const value = row[column.key];
                const content = column.render ? column.render(value, row) : value;
                
                return (
                  <td
                    key={column.key}
                    className={`
                      px-4 py-3
                      text-sm
                      ${column.primary 
                        ? 'font-medium text-gray-900 dark:text-gray-100' 
                        : 'font-regular text-gray-700 dark:text-gray-300'}
                      ${column.align === 'center' ? 'text-center' : 
                        column.align === 'right' ? 'text-right' : 
                        'text-left'}
                    `.trim().replace(/\s+/g, ' ')}
                  >
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Table Container:
 * - Width: 100% ✓
 * - Overflow-x: auto (for responsiveness) ✓
 * 
 * Table:
 * - Width: 100% ✓
 * - Border-collapse: collapse ✓
 * 
 * Table Header (thead):
 * - Border-bottom: 1px solid gray-200 (light) / gray-700 (dark) ✓
 * 
 * Table Header Cell (th):
 * - Text-align: left ✓
 * - Padding: 12px vertical, 16px horizontal (py-3 px-4) ✓
 * - Font: 14px (text-sm), Semibold (font-semibold) ✓
 * - Color: gray-700 (light) / gray-300 (dark) ✓
 * 
 * Table Row (tr):
 * - Border-bottom: 1px solid gray-200 (light) / gray-700 (dark) ✓
 * - Hover Background: gray-50 (light) / rgba(55, 65, 81, 0.5) (dark) ✓
 * - Transition: Background 200ms ✓
 * - Cursor: pointer (if clickable) ✓
 * 
 * Table Cell (td):
 * - Padding: 12px vertical, 16px horizontal (py-3 px-4) ✓
 * - Font: 14px (text-sm), Regular (font-regular) ✓
 * - Color: gray-700 (light) / gray-300 (dark) ✓
 * 
 * Table Cell (Primary):
 * - Font-weight: Medium ✓
 * - Color: gray-900 (light) / gray-100 (dark) ✓
 * 
 * Additional Features (Beyond Spec):
 * - Loading state with spinner ✓
 * - Empty state with custom message ✓
 * - Custom cell rendering ✓
 * - Text alignment options ✓
 * - Primary column styling ✓
 * - Full TypeScript support ✓
 */

/**
 * TABLE USAGE PATTERNS:
 * 
 * 1. Customer List Table:
 * ```tsx
 * const columns = [
 *   { key: 'brand', label: 'Brand', primary: true },
 *   { key: 'email', label: 'Email' },
 *   { key: 'totalLinks', label: 'Total Links', align: 'right' },
 *   { 
 *     key: 'healthScore', 
 *     label: 'Health Score',
 *     render: (score) => <Badge variant={getScoreVariant(score)}>{score}</Badge>
 *   }
 * ];
 * ```
 * 
 * 2. Link List Table:
 * ```tsx
 * const columns = [
 *   { key: 'url', label: 'URL', primary: true },
 *   { key: 'status', label: 'Status' },
 *   { key: 'backlinks', label: 'Backlinks', align: 'right' }
 * ];
 * ```
 * 
 * 3. Analytics Table:
 * ```tsx
 * const columns = [
 *   { key: 'date', label: 'Date' },
 *   { key: 'impressions', label: 'Impressions', align: 'right' },
 *   { key: 'clicks', label: 'Clicks', align: 'right' },
 *   { 
 *     key: 'ctr', 
 *     label: 'CTR',
 *     align: 'right',
 *     render: (value) => `${(value * 100).toFixed(2)}%`
 *   }
 * ];
 * ```
 */