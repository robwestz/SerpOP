import React, { useState } from 'react';
import { Button, Input } from './';
import { Calendar, X } from 'lucide-react';

/**
 * Date range
 */
export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

/**
 * DateRangePicker Props
 */
interface DateRangePickerProps {
  value?: DateRange;
  onChange: (range: DateRange | undefined) => void;
  placeholder?: string;
}

/**
 * DateRangePicker Component
 * 
 * Date range picker with from/to inputs
 * 
 * Features:
 * - Two date inputs (from, to)
 * - Clear button
 * - Validation (to >= from)
 * - Display active range
 * - Dark mode support
 * 
 * @example
 * const [dateRange, setDateRange] = useState<DateRange>();
 * 
 * <DateRangePicker
 *   value={dateRange}
 *   onChange={setDateRange}
 * />
 */
export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date range',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [from, setFrom] = useState(value?.from || '');
  const [to, setTo] = useState(value?.to || '');

  const handleApply = () => {
    if (from && to) {
      // Validate: to >= from
      if (new Date(to) < new Date(from)) {
        alert('End date must be after start date');
        return;
      }
      onChange({ from, to });
      setIsOpen(false);
    }
  };

  const handleClear = () => {
    setFrom('');
    setTo('');
    onChange(undefined);
    setIsOpen(false);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <div className="relative">
        <Button
          variant="secondary"
          size="md"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full justify-start text-left"
        >
          <Calendar className="h-4 w-4 mr-2" />
          {value ? (
            <span>
              {formatDate(value.from)} - {formatDate(value.to)}
            </span>
          ) : (
            <span className="text-gray-500 dark:text-gray-400">{placeholder}</span>
          )}
        </Button>

        {/* Clear button (when value exists) */}
        {value && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Picker Panel */}
          <div className="absolute z-20 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4">
            <div className="space-y-4">
              {/* From Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  From
                </label>
                <Input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  max={to || undefined}
                />
              </div>

              {/* To Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  To
                </label>
                <Input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  min={from || undefined}
                />
              </div>

              {/* Quick Presets */}
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Quick Select
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const lastWeek = new Date(today);
                      lastWeek.setDate(today.getDate() - 7);
                      setFrom(lastWeek.toISOString().split('T')[0]);
                      setTo(today.toISOString().split('T')[0]);
                    }}
                  >
                    Last 7 days
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const lastMonth = new Date(today);
                      lastMonth.setMonth(today.getMonth() - 1);
                      setFrom(lastMonth.toISOString().split('T')[0]);
                      setTo(today.toISOString().split('T')[0]);
                    }}
                  >
                    Last 30 days
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const lastQuarter = new Date(today);
                      lastQuarter.setMonth(today.getMonth() - 3);
                      setFrom(lastQuarter.toISOString().split('T')[0]);
                      setTo(today.toISOString().split('T')[0]);
                    }}
                  >
                    Last 3 months
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const lastYear = new Date(today);
                      lastYear.setFullYear(today.getFullYear() - 1);
                      setFrom(lastYear.toISOString().split('T')[0]);
                      setTo(today.toISOString().split('T')[0]);
                    }}
                  >
                    Last year
                  </Button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleClear}
                  className="flex-1"
                >
                  Clear
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleApply}
                  disabled={!from || !to}
                  className="flex-1"
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
