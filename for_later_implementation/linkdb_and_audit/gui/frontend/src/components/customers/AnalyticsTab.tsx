import React from 'react';
import { Card } from '@components/common';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

/**
 * AnalyticsTab Props
 */
interface AnalyticsTabProps {
  customerId: number;
}

/**
 * AnalyticsTab Component
 * 
 * Analytics tab with charts and metrics
 * 
 * Features:
 * - Link growth chart (line chart)
 * - Publisher distribution (pie chart)
 * - Anchor text analysis
 * - Domain quality metrics
 * 
 * @example
 * <AnalyticsTab customerId={123} />
 */
export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ customerId }) => {
  // Mock data for growth chart
  const growthData = [
    { month: 'Jan', links: 85 },
    { month: 'Feb', links: 92 },
    { month: 'Mar', links: 108 },
    { month: 'Apr', links: 125 },
    { month: 'May', links: 142 },
    { month: 'Jun', links: 158 },
  ];

  // Mock data for publisher distribution
  const publisherData = [
    { name: 'News Sites', value: 45, color: '#3B82F6' },
    { name: 'Blogs', value: 30, color: '#8B5CF6' },
    { name: 'Forums', value: 15, color: '#10B981' },
    { name: 'Social', value: 10, color: '#F59E0B' },
  ];

  // Mock top anchors
  const topAnchors = [
    { text: 'innovative solution', count: 45, percentage: 15.2 },
    { text: 'leading provider', count: 38, percentage: 12.8 },
    { text: 'industry expert', count: 32, percentage: 10.8 },
    { text: 'best service', count: 28, percentage: 9.5 },
    { text: 'trusted partner', count: 24, percentage: 8.1 },
  ];

  return (
    <div className="space-y-6">
      {/* Link Growth Chart */}
      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Link Growth (Last 6 Months)
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                <XAxis
                  dataKey="month"
                  className="text-gray-600 dark:text-gray-400"
                  tick={{ fill: 'currentColor' }}
                />
                <YAxis
                  className="text-gray-600 dark:text-gray-400"
                  tick={{ fill: 'currentColor' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--tooltip-bg)',
                    border: '1px solid var(--tooltip-border)',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'var(--tooltip-text)' }}
                />
                <Line
                  type="monotone"
                  dataKey="links"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ fill: '#3B82F6', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Publisher Distribution */}
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Publisher Distribution
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={publisherData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {publisherData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        {/* Top Anchor Texts */}
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Top Anchor Texts
            </h3>
            <div className="space-y-4">
              {topAnchors.map((anchor, index) => (
                <div key={index}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {anchor.text}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {anchor.count} ({anchor.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all"
                      style={{ width: `${anchor.percentage * 6.5}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Domain Quality Metrics */}
      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Domain Quality Metrics
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Average DA</p>
              <div className="flex items-baseline">
                <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">68</p>
                <p className="ml-2 text-sm text-green-600 dark:text-green-400">+5</p>
              </div>
              <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div className="bg-green-600 dark:bg-green-500 h-2 rounded-full" style={{ width: '68%' }} />
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Average DR</p>
              <div className="flex items-baseline">
                <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">72</p>
                <p className="ml-2 text-sm text-green-600 dark:text-green-400">+3</p>
              </div>
              <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full" style={{ width: '72%' }} />
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Link Quality Score</p>
              <div className="flex items-baseline">
                <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">8.5</p>
                <p className="ml-2 text-sm text-gray-500 dark:text-gray-400">/ 10</p>
              </div>
              <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div className="bg-purple-600 dark:bg-purple-500 h-2 rounded-full" style={{ width: '85%' }} />
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
