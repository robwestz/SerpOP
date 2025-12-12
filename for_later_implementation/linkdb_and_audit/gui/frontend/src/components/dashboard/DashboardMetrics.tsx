import React from 'react';
import { Card } from '@components/common';
import { LucideIcon } from 'lucide-react';

/**
 * Metric card data
 */
export interface MetricData {
  label: string;
  value: number | string;
  icon: LucideIcon;
  iconColor: string;
  iconBgColor: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  format?: 'number' | 'currency' | 'percentage';
}

/**
 * Single metric card props
 */
interface MetricCardProps {
  data: MetricData;
}

/**
 * Single Metric Card Component
 */
const MetricCard: React.FC<MetricCardProps> = ({ data }) => {
  const Icon = data.icon;

  const formatValue = (value: number | string): string => {
    if (typeof value === 'string') return value;

    switch (data.format) {
      case 'number':
        return value.toLocaleString();
      case 'currency':
        return `$${value.toLocaleString()}`;
      case 'percentage':
        return `${value.toFixed(1)}%`;
      default:
        return value.toLocaleString();
    }
  };

  return (
    <Card padding="md">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            {data.label}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {formatValue(data.value)}
          </p>
          
          {/* Trend indicator */}
          {data.trend && (
            <div className="flex items-center mt-2">
              <span
                className={`text-sm font-medium ${
                  data.trend.isPositive
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {data.trend.isPositive ? '↗' : '↘'} {Math.abs(data.trend.value)}%
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                vs last month
              </span>
            </div>
          )}
        </div>

        {/* Icon */}
        <div className="flex-shrink-0 ml-4">
          <div className={`w-12 h-12 ${data.iconBgColor} rounded-lg flex items-center justify-center`}>
            <Icon className={data.iconColor} size={24} />
          </div>
        </div>
      </div>
    </Card>
  );
};

/**
 * Dashboard Metrics Props
 */
interface DashboardMetricsProps {
  metrics: MetricData[];
  columns?: 1 | 2 | 3 | 4;
}

/**
 * DashboardMetrics Component
 * 
 * Displays a grid of metric cards
 * 
 * @example
 * <DashboardMetrics
 *   metrics={[
 *     { label: 'Total Customers', value: 147, icon: Users, ... },
 *     { label: 'Total Links', value: 12534, icon: Link, ... },
 *   ]}
 *   columns={4}
 * />
 */
export const DashboardMetrics: React.FC<DashboardMetricsProps> = ({
  metrics,
  columns = 4,
}) => {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-6`}>
      {metrics.map((metric, index) => (
        <MetricCard key={index} data={metric} />
      ))}
    </div>
  );
};
