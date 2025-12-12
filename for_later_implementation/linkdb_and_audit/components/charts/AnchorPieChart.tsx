/**
 * AnchorPieChart Component
 * 
 * Pie chart showing anchor text distribution.
 * Uses Recharts library with full dark mode support.
 * 
 * @component
 * @example
 * ```tsx
 * <AnchorPieChart
 *   data={[
 *     { name: 'Brand Name', value: 45, color: '#3B82F6' },
 *     { name: 'Exact Match', value: 25, color: '#8B5CF6' },
 *     { name: 'Generic', value: 30, color: '#10B981' }
 *   ]}
 * />
 * ```
 */

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface AnchorPieChartProps {
  /** Chart data */
  data: {
    name: string;
    value: number;
    color: string;
  }[];
  
  /** Chart height in pixels */
  height?: number;
  
  /** Whether dark mode is active */
  isDarkMode?: boolean;
}

export default function AnchorPieChart({
  data,
  height = 300,
  isDarkMode = false,
}: AnchorPieChartProps) {
  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const percentage = ((data.value / data.payload.total) * 100).toFixed(1);
      
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3">
          <p className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
            {data.name}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Count: <span className="font-medium text-gray-900 dark:text-gray-100">{data.value}</span>
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Percentage: <span className="font-medium text-gray-900 dark:text-gray-100">{percentage}%</span>
          </p>
        </div>
      );
    }
    return null;
  };

  // Calculate total for percentage
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const dataWithTotal = data.map(item => ({ ...item, total }));

  // Legend style
  const legendStyle = {
    fontSize: '14px',
    color: isDarkMode ? '#D1D5DB' : '#374151',
  };

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={dataWithTotal}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {dataWithTotal.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          verticalAlign="bottom"
          height={36}
          wrapperStyle={legendStyle}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

/**
 * Default color palette for anchor types
 */
export const anchorColors = {
  brandName: '#3B82F6',      // Blue
  exactMatch: '#8B5CF6',     // Purple
  partialMatch: '#10B981',   // Green
  generic: '#F59E0B',        // Amber
  naked: '#EF4444',          // Red
  image: '#EC4899',          // Pink
  other: '#6B7280',          // Gray
};

/**
 * Helper function to categorize anchor text
 */
export function categorizeAnchorText(
  anchorText: string,
  brandName: string,
  targetKeywords: string[]
): keyof typeof anchorColors {
  const lower = anchorText.toLowerCase().trim();
  const brandLower = brandName.toLowerCase();

  // Brand name
  if (lower.includes(brandLower)) {
    return 'brandName';
  }

  // Exact match with target keywords
  if (targetKeywords.some(keyword => lower === keyword.toLowerCase())) {
    return 'exactMatch';
  }

  // Partial match with target keywords
  if (targetKeywords.some(keyword => lower.includes(keyword.toLowerCase()))) {
    return 'partialMatch';
  }

  // Generic anchors
  const genericAnchors = ['click here', 'read more', 'learn more', 'here', 'this', 'website', 'link'];
  if (genericAnchors.some(generic => lower === generic)) {
    return 'generic';
  }

  // Naked URL
  if (lower.startsWith('http') || lower.includes('.com') || lower.includes('.net')) {
    return 'naked';
  }

  // Image anchor
  if (lower.includes('<img') || lower === 'image' || lower === 'photo') {
    return 'image';
  }

  return 'other';
}
