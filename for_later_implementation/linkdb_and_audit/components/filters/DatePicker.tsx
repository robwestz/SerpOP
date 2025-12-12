import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface DatePickerProps {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/**
 * DatePicker Component
 * 
 * Month/Year picker with dropdown selection
 * Format: YYYY-MM
 * 
 * @component
 * @example
 * ```tsx
 * <DatePicker 
 *   label="From"
 *   value="2024-01"
 *   onChange={(value) => setFromDate(value)}
 * />
 * ```
 */
export default function DatePicker({ 
  label, 
  value, 
  onChange, 
  placeholder = "Select month",
  className = "" 
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState(() => {
    if (value) {
      return parseInt(value.split('-')[0]);
    }
    return new Date().getFullYear();
  });

  const months = [
    'Jan', 'Feb', 'Mar', 
    'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 
    'Oct', 'Nov', 'Dec'
  ];

  const handleMonthSelect = (monthIndex: number) => {
    const month = (monthIndex + 1).toString().padStart(2, '0');
    const dateValue = `${selectedYear}-${month}`;
    onChange(dateValue);
    setIsOpen(false);
  };

  const handleYearChange = (direction: 'prev' | 'next') => {
    setSelectedYear(prev => direction === 'prev' ? prev - 1 : prev + 1);
  };

  // Format display value
  const displayValue = value ? value : null;

  // Parse selected month from value
  const selectedMonth = value ? parseInt(value.split('-')[1]) - 1 : null;

  return (
    <div className={`relative ${className}`}>
      {/* Label */}
      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>

      {/* Input Field */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-10 px-3 pr-10 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-gray-100 text-left transition-colors hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      >
        {displayValue || <span className="text-gray-400 dark:text-gray-500">{placeholder}</span>}
        
        {/* Chevron Icon */}
        <ChevronDown 
          className={`absolute right-3 top-[34px] w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown Panel */}
          <div className="absolute z-20 mt-2 w-[280px] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl">
            {/* Year Selector Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={() => handleYearChange('prev')}
                className="p-2 -m-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>

              <span className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {selectedYear}
              </span>

              <button
                type="button"
                onClick={() => handleYearChange('next')}
                className="p-2 -m-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>

            {/* Month Grid */}
            <div className="p-4">
              <div className="grid grid-cols-3 gap-2">
                {months.map((month, index) => {
                  const isSelected = selectedMonth === index && 
                                   value?.startsWith(selectedYear.toString());
                  
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => handleMonthSelect(index)}
                      className={`
                        h-9 rounded-md text-sm font-medium transition-colors
                        ${isSelected 
                          ? 'bg-blue-600 dark:bg-blue-500 text-white' 
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }
                      `}
                    >
                      {month}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
