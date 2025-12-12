import React from 'react';
import clsx from 'clsx';
import { LoadingSpinner } from './LoadingSpinner';
import { EmptyState, DefaultEmptyIcon } from './EmptyState';

/**
 * Table column definition
 */
export interface Column<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  sortable?: boolean;
}

/**
 * Table props
 */
export interface TableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string | number;
  isLoading?: boolean;
  emptyMessage?: string;
  emptyDescription?: string;
  onRowClick?: (item: T) => void;
  className?: string;
  hoverable?: boolean;
}

/**
 * Generic Table component
 * 
 * Type-safe table that works with any data type
 * 
 * @example
 * <Table
 *   data={customers}
 *   columns={[
 *     { key: 'id', header: 'ID', render: (c) => c.customer_id },
 *     { key: 'brand', header: 'Brand', render: (c) => c.brand },
 *   ]}
 *   keyExtractor={(c) => c.customer_id}
 *   onRowClick={(c) => navigate(`/customers/${c.customer_id}`)}
 * />
 */
export function Table<T>({
  data,
  columns,
  keyExtractor,
  isLoading = false,
  emptyMessage = 'No data available',
  emptyDescription,
  onRowClick,
  className,
  hoverable = true,
}: TableProps<T>) {
  // Loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <LoadingSpinner size="lg" text="Loading data..." />
      </div>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={<DefaultEmptyIcon />}
        title={emptyMessage}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className={clsx('overflow-x-auto', className)}>
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        {/* Table Header */}
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={clsx(
                  'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
                  column.headerClassName
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
          {data.map((item) => (
            <tr
              key={keyExtractor(item)}
              onClick={() => onRowClick?.(item)}
              className={clsx(
                hoverable && 'hover:bg-gray-50 dark:hover:bg-gray-700',
                onRowClick && 'cursor-pointer',
                'transition-colors'
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={clsx(
                    'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100',
                    column.className
                  )}
                >
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
