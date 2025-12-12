import React, { useState } from 'react';
import { Button, LoadingSpinner, Pagination } from '@components/common';
import { CustomerFilters, CustomerTable } from '@components/customers';
import type { SortConfig } from '@components/customers';
import { useCustomers } from '@hooks/useCustomers';
import type { CustomerFilters as Filters } from '@types';
import { Plus, Download, Trash2 } from 'lucide-react';

/**
 * Customers Page
 * 
 * List of all customers with filters, sorting, and pagination
 * 
 * Features:
 * - Search and filter customers
 * - Sortable table
 * - Pagination
 * - Bulk actions
 * - Export functionality
 */
export const Customers: React.FC = () => {
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    column: 'brand',
    direction: 'asc',
  });
  const [selectedRows, setSelectedRows] = useState<number[]>([]);

  const itemsPerPage = 20;

  // Fetch customers with filters and pagination
  const { data, isLoading } = useCustomers(filters, page, itemsPerPage);

  // Handle sort
  const handleSort = (column: string) => {
    setSortConfig((prev) => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  // Handle clear filters
  const handleClearFilters = () => {
    setFilters({});
    setPage(1);
  };

  // Handle bulk delete
  const handleBulkDelete = () => {
    if (selectedRows.length === 0) return;
    
    // TODO: Implement bulk delete
    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedRows.length} customer(s)?`
    );
    
    if (confirmed) {
      console.log('Deleting customers:', selectedRows);
      // useBulkDeleteCustomers mutation would go here
      setSelectedRows([]);
    }
  };

  // Handle export
  const handleExport = () => {
    // TODO: Implement export
    console.log('Exporting customers...');
  };

  const customers = data?.customers || [];
  const totalCustomers = data?.total || 0;
  const totalPages = Math.ceil(totalCustomers / itemsPerPage);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Customers
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage all your customers and their backlink data
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Export Button */}
          <Button
            variant="secondary"
            size="md"
            onClick={handleExport}
            disabled={customers.length === 0}
          >
            <Download size={16} className="mr-2" />
            Export
          </Button>

          {/* Add Customer Button */}
          <Button variant="primary" size="md">
            <Plus size={16} className="mr-2" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Filters */}
      <CustomerFilters
        filters={filters}
        onFilterChange={(newFilters) => {
          setFilters(newFilters);
          setPage(1); // Reset to first page when filters change
        }}
        onClear={handleClearFilters}
      />

      {/* Bulk Actions Bar (shown when rows selected) */}
      {selectedRows.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                {selectedRows.length} customer(s) selected
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedRows([])}
              >
                Clear selection
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant="danger"
                size="sm"
                onClick={handleBulkDelete}
              >
                <Trash2 size={16} className="mr-2" />
                Delete Selected
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" text="Loading customers..." />
        </div>
      )}

      {/* Customer Table */}
      {!isLoading && (
        <>
          <CustomerTable
            customers={customers}
            sortConfig={sortConfig}
            onSort={handleSort}
            selectedRows={selectedRows}
            onSelectRows={setSelectedRows}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalCustomers}
              itemsPerPage={itemsPerPage}
              onPageChange={setPage}
            />
          )}

          {/* Results Summary */}
          {customers.length > 0 && (
            <div className="text-center text-sm text-gray-500 dark:text-gray-400">
              Showing {(page - 1) * itemsPerPage + 1} to{' '}
              {Math.min(page * itemsPerPage, totalCustomers)} of {totalCustomers} customers
            </div>
          )}
        </>
      )}
    </div>
  );
};
