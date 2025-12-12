import React from 'react';
import { Card, LoadingSpinner } from '@components/common';
import { useGrowthData } from '@hooks/useDashboard';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

/**
 * Custom tooltip for chart
 */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
          {label}
        </p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-xs text-gray-600 dark:text-gray-400">
            <span className="font-medium" style={{ color: entry.color }}>
              {entry.name}:
            </span>{' '}
            {entry.value.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

/**
 * GrowthChart Component
 * 
 * Shows link growth over time using Recharts
 */
export const GrowthChart: React.FC = () => {
  const { data: growthData, isLoading } = useGrowthData({ months: 12 });

  return (
    <Card title="Link Growth" subtitle="Monthly link acquisition trend">
      {isLoading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="md" text="Loading chart data..." />
        </div>
      ) : growthData && growthData.length > 0 ? (
        <div className="w-full h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={growthData}
              margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                className="stroke-gray-200 dark:stroke-gray-700"
              />
              <XAxis
                dataKey="month"
                className="text-xs text-gray-600 dark:text-gray-400"
                stroke="currentColor"
              />
              <YAxis
                className="text-xs text-gray-600 dark:text-gray-400"
                stroke="currentColor"
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{
                  paddingTop: '20px',
                }}
                iconType="line"
              />
              <Line
                type="monotone"
                dataKey="new_links"
                name="New Links"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ fill: '#3B82F6', r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="cumulative"
                name="Total Links"
                stroke="#10B981"
                strokeWidth={2}
                dot={{ fill: '#10B981', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex justify-center items-center h-80 text-gray-500 dark:text-gray-400">
          <p>No growth data available</p>
        </div>
      )}
    </Card>
  );
};
