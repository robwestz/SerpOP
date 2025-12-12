import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button } from '@components/common';
import { ArrowUpDown, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react';
import type { Customer } from '@types';

/**
 * Sort configuration
 */
export interface SortConfig {
  column: string;
  direction: 'asc' | 'desc';
}

/**
 * CustomerTable Props
 */
interface CustomerTableProps {
  customers: Customer[];
  sortConfig?: SortConfig;
  onSort?: (column: string) => void;
  selectedRows?: number[];
  onSelectRows?: (ids: number[]) => void;
  isLoading?: boolean;
}

/**
 * CustomerTable Component
 * 
 * Sortable table of customers with selection
 * 
 * Features:
 * - Sortable columns
 * - Row selection (checkboxes)
 * - Click to navigate
 * - Status badges
 * - Link counts
 * 
 * @example
 * <CustomerTable
 *   customers={customers}
 *   sortConfig={{ column: 'brand', direction: 'asc' }}
 *   onSort={handleSort}
 *   selectedRows={selectedIds}
 *   onSelectRows={setSelectedIds}
 * />
 */
export const CustomerTable: React.FC<CustomerTableProps> = ({
  customers,
  sortConfig,
  onSort,
  selectedRows = [],
  onSelectRows,
  isLoading = false,
}) => {
  const navigate = useNavigate();

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (onSelectRows) {
      if (checked) {
        onSelectRows(customers.map((c) => c.customer_id));
      } else {
        onSelectRows([]);
      }
    }
  };

  // Handle select single row
  const handleSelectRow = (customerId: number, checked: boolean) => {
    if (onSelectRows) {
      if (checked) {
        onSelectRows([...selectedRows, customerId]);
      } else {
        onSelectRows(selectedRows.filter((id) => id !== customerId));
      }
    }
  };

  // Navigate to detail page
  const handleRowClick = (customer: Customer, e: React.MouseEvent) => {
    // Don't navigate if clicking checkbox or external link
    if ((e.target as HTMLElement).closest('input, button, a')) {
      return;
    }
    navigate(`/customers/${customer.customer_id}`);
  };

  // Render sort icon
  const renderSortIcon = (column: string) => {
    if (!sortConfig || sortConfig.column !== column) {
      return <ArrowUpDown size={14} className="opacity-30" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ArrowUp size={14} />
    ) : (
      <ArrowDown size={14} />
    );
  };

  // Check if all rows are selected
  const allSelected = customers.length > 0 && selectedRows.length === customers.length;
  const someSelected = selectedRows.length > 0 && selectedRows.length < customers.length;

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          Loading customers...
        </div>
      </div>
    );
  }

  if (customers.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          No customers found. Try adjusting your filters.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {/* Checkbox column */}
              {onSelectRows && (
                <th scope="col" className="w-12 px-6 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(input) => {
                      if (input) {
                        input.indeterminate = someSelected;
                      }
                    }}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                </th>
              )}

              {/* Brand */}
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={() => onSort?.('brand')}
              >
                <div className="flex items-center space-x-1">
                  <span>Brand</span>
                  {renderSortIcon('brand')}
                </div>
              </th>

              {/* Domain */}
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={() => onSort?.('domain')}
              >
                <div className="flex items-center space-x-1">
                  <span>Domain</span>
                  {renderSortIcon('domain')}
                </div>
              </th>

              {/* Total Links */}
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={() => onSort?.('total_links')}
              >
                <div className="flex items-center space-x-1">
                  <span>Links</span>
                  {renderSortIcon('total_links')}
                </div>
              </th>

              {/* Status */}
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
              >
                Status
              </th>

              {/* Last Updated */}
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={() => onSort?.('updated_at')}
              >
                <div className="flex items-center space-x-1">
                  <span>Last Updated</span>
                  {renderSortIcon('updated_at')}
                </div>
              </th>

              {/* Actions */}
              <th scope="col" className="relative px-6 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>

          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {customers.map((customer) => {
              const isSelected = selectedRows.includes(customer.customer_id);

              return (
                <tr
                  key={customer.customer_id}
                  onClick={(e) => handleRowClick(customer, e)}
                  className={`cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    isSelected ? 'bg-blue-50 dark:bg-blue-900/10' : ''
                  }`}
                >
                  {/* Checkbox */}
                  {onSelectRows && (
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleSelectRow(customer.customer_id, e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </td>
                  )}

                  {/* Brand */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {customer.brand}
                    </div>
                  </td>

                  {/* Domain */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {customer.domain}
                    </div>
                  </td>

                  {/* Total Links */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {customer.total_links?.toLocaleString() || 0}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge
                      variant={customer.status === 'active' ? 'success' : 'default'}
                    >
                      {customer.status || 'active'}
                    </Badge>
                  </td>

                  {/* Last Updated */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {customer.updated_at
                        ? new Date(customer.updated_at).toLocaleDateString()
                        : 'N/A'}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/customers/${customer.customer_id}`);
                      }}
                      title="View details"
                    >
                      <ExternalLink size={16} />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
