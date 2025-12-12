/**
 * Date Range Filter Component
 * 
 * Global date range filtering for Customer Analysis page.
 * Based on Guidelines.md Phase 16.
 * 
 * @component
 */

import { useState } from 'react';
import { Calendar } from 'lucide-react';
import Button from '../common/Button';

interface DateRangeFilterProps {
  /** Callback when filter is applied */
  onApply: (from: string, to: string) => void;
  
  /** Callback when filter is cleared */
  onClear: () => void;
}

export default function DateRangeFilter({ onApply, onClear }: DateRangeFilterProps) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [activeRange, setActiveRange] = useState<{ from: string; to: string } | null>(null);

  const handleApply = () => {
    if (fromDate && toDate) {
      onApply(fromDate, toDate);
      setIsActive(true);
      setActiveRange({ from: fromDate, to: toDate });
    }
  };

  const handleClear = () => {
    setFromDate('');
    setToDate('');
    setIsActive(false);
    setActiveRange(null);
    onClear();
  };

  // Format date for display (YYYY-MM-DD to "Mon YYYY")
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month] = dateStr.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = parseInt(month) - 1;
    return `${monthNames[monthIndex]} ${year}`;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Left side - Date inputs */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* From Date */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              From
            </label>
            <div className="relative">
              <input
                type="month"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-[150px] px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-400 outline-none"
                placeholder="YYYY-MM"
              />
            </div>
          </div>

          {/* Arrow */}
          <div className="text-gray-400 mt-5">
            →
          </div>

          {/* To Date */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              To
            </label>
            <div className="relative">
              <input
                type="month"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-[150px] px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-400 outline-none"
                placeholder="YYYY-MM"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-5">
            <Button
              variant="primary"
              onClick={handleApply}
              disabled={!fromDate || !toDate}
            >
              Apply Filter
            </Button>
            <Button
              variant="secondary"
              onClick={handleClear}
              disabled={!fromDate && !toDate}
            >
              Clear
            </Button>
          </div>
        </div>

        {/* Right side - Active filter indicator */}
        {isActive && activeRange && (
          <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md px-3 py-2">
            <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-sm text-blue-700 dark:text-blue-400">
              {formatDateDisplay(activeRange.from)} - {formatDateDisplay(activeRange.to)}
            </span>
            <button
              onClick={handleClear}
              className="ml-2 text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-200"
              title="Clear filter"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
