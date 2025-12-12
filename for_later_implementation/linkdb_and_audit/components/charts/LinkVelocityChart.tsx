/**
 * LinkVelocityChart Component
 * 
 * Line chart showing link velocity over time.
 * Uses Recharts with gradient fills and trend lines.
 * 
 * @component
 * @example
 * ```tsx
 * <LinkVelocityChart
 *   data={[
 *     { month: 'Jan', links: 24, trend: 22 },
 *     { month: 'Feb', links: 32, trend: 28 },
 *     { month: 'Mar', links: 42, trend: 34 }
 *   ]}
 * />
 * ```
 */

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from 'recharts';

interface LinkVelocityChartProps {
  /** Chart data */
  data: {
    month: string;
    links: number;
    trend?: number;
  }[];
  
  /** Chart height in pixels */
  height?: number;
  
  /** Whether dark mode is active */
  isDarkMode?: boolean;
}

export default function LinkVelocityChart({
  data,
  height = 400,
  isDarkMode = false,
}: LinkVelocityChartProps) {
  // Colors
  const lineColor = isDarkMode ? '#60A5FA' : '#3B82F6'; // Blue
  const trendColor = isDarkMode ? '#9CA3AF' : '#6B7280'; // Gray
  const gridColor = isDarkMode ? '#374151' : '#E5E7EB';
  const textColor = isDarkMode ? '#D1D5DB' : '#374151';

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3">
          <p className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {label}
          </p>
          {payload.map((entry: any, index: number) => (
            <p
              key={index}
              className="text-sm text-gray-600 dark:text-gray-400"
              style={{ color: entry.color }}
            >
              {entry.name}: <span className="font-medium">{entry.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart
        data={data}
        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
      >
        {/* Grid */}
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        
        {/* Axes */}
        <XAxis
          dataKey="month"
          stroke={textColor}
          style={{ fontSize: '12px' }}
        />
        <YAxis
          stroke={textColor}
          style={{ fontSize: '12px' }}
        />
        
        {/* Tooltip */}
        <Tooltip content={<CustomTooltip />} />
        
        {/* Legend */}
        <Legend
          wrapperStyle={{ fontSize: '14px', color: textColor }}
        />
        
        {/* Trend line (dashed) */}
        {data.some(d => d.trend !== undefined) && (
          <Line
            type="monotone"
            dataKey="trend"
            stroke={trendColor}
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
            name="Trend"
          />
        )}
        
        {/* Main line with dots */}
        <Line
          type="monotone"
          dataKey="links"
          stroke={lineColor}
          strokeWidth={3}
          dot={{
            fill: lineColor,
            strokeWidth: 2,
            r: 4,
            stroke: isDarkMode ? '#1F2937' : '#FFFFFF',
          }}
          activeDot={{
            r: 6,
            stroke: lineColor,
            strokeWidth: 2,
            fill: isDarkMode ? '#1F2937' : '#FFFFFF',
          }}
          name="Links"
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/**
 * Helper to calculate trend line using linear regression
 */
export function calculateTrendLine(data: { month: string; links: number }[]): number[] {
  const n = data.length;
  const xValues = data.map((_, i) => i);
  const yValues = data.map(d => d.links);

  const sumX = xValues.reduce((a, b) => a + b, 0);
  const sumY = yValues.reduce((a, b) => a + b, 0);
  const sumXY = xValues.reduce((sum, x, i) => sum + x * yValues[i], 0);
  const sumXX = xValues.reduce((sum, x) => sum + x * x, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  return xValues.map(x => Math.round(slope * x + intercept));
}

/**
 * Format data with trend line
 */
export function addTrendLine(data: { month: string; links: number }[]) {
  const trendValues = calculateTrendLine(data);
  return data.map((item, index) => ({
    ...item,
    trend: trendValues[index],
  }));
}
