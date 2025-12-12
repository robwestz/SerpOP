import React, { useState } from 'react';
import { Button, Input } from '@components/common';
import { Search, X, Filter } from 'lucide-react';
import type { CustomerFilters as Filters } from '@types';

/**
 * CustomerFilters Props
 */
interface CustomerFiltersProps {
  filters: Filters;
  onFilterChange: (filters: Filters) => void;
  onClear: () => void;
}

/**
 * CustomerFilters Component
 * 
 * Search bar and filter controls for customer list
 * 
 * Features:
 * - Search by brand/domain
 * - Filter by status (all, active, inactive)
 * - Clear all filters
 * 
 * @example
 * <CustomerFilters
 *   filters={filters}
 *   onFilterChange={setFilters}
 *   onClear={() => setFilters({})}
 * />
 */
export const CustomerFilters: React.FC<CustomerFiltersProps> = ({
  filters,
  onFilterChange,
  onClear,
}) => {
  const [searchTerm, setSearchTerm] = useState(filters.search || '');

  // Handle search input change (debounced effect in parent)
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Update filters immediately
    onFilterChange({ ...filters, search: value });
  };

  // Handle status filter change
  const handleStatusChange = (status: string) => {
    if (status === 'all') {
      const { status: _, ...rest } = filters;
      onFilterChange(rest);
    } else {
      onFilterChange({ ...filters, status });
    }
  };

  // Clear search
  const handleClearSearch = () => {
    setSearchTerm('');
    const { search, ...rest } = filters;
    onFilterChange(rest);
  };

  // Check if any filters are active
  const hasActiveFilters = Object.keys(filters).length > 0;

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="flex flex-wrap items-center gap-4">
        {/* Search Input */}
        <div className="flex-1 min-w-[300px]">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search by brand or domain..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="pl-10 pr-10"
            />
            {searchTerm && (
              <button
                onClick={handleClearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex items-center space-x-2">
          <Filter className="h-5 w-5 text-gray-400" />
          <select
            value={filters.status || 'all'}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-gray-600 dark:text-gray-400"
          >
            <X className="h-4 w-4 mr-1" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Active filters:
          </span>
          
          {filters.search && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400">
              Search: "{filters.search}"
            </span>
          )}
          
          {filters.status && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400">
              Status: {filters.status}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
