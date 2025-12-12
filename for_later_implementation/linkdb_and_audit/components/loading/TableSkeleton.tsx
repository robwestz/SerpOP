/**
 * Table Skeleton Loader
 * 
 * Skeleton loading state for tables.
 * Displays placeholder rows while table data is loading.
 * 
 * @component
 * @example
 * ```tsx
 * {isLoading ? <TableSkeleton rows={5} columns={4} /> : <Table data={data} />}
 * ```
 */

import SkeletonLoader from './SkeletonLoader';

interface TableSkeletonProps {
  /** Number of rows to display */
  rows?: number;
  /** Number of columns to display */
  columns?: number;
  /** Show header row */
  showHeader?: boolean;
}

export default function TableSkeleton({ 
  rows = 5, 
  columns = 4,
  showHeader = true 
}: TableSkeletonProps) {
  return (
    <div className="w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
      <table className="w-full">
        {showHeader && (
          <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <tr>
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index} className="px-6 py-4">
                  <SkeletonLoader height="16px" width={index === 0 ? '120px' : '80px'} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }).map((_, colIndex) => (
                <td key={colIndex} className="px-6 py-4">
                  <SkeletonLoader 
                    height="16px" 
                    width={
                      colIndex === 0 ? '140px' : 
                      colIndex === columns - 1 ? '60px' : 
                      '100px'
                    } 
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
