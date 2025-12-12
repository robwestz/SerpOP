import React from 'react';
import { LoadingSpinner } from '@components/common';
import {
  DashboardMetrics,
  TopPublishersWidget,
  RecentActivityWidget,
  CustomerHealthWidget,
  GrowthChart,
} from '@components/dashboard';
import type { MetricData } from '@components/dashboard';
import { useDashboardMetrics } from '@hooks/useDashboard';
import { Users, Link, Globe, Server } from 'lucide-react';

/**
 * Dashboard Page
 * 
 * Overview page showing key metrics and widgets
 * 
 * Layout:
 * - 4 KPI metric cards
 * - Growth chart (full width)
 * - 3 widgets in a row:
 *   - Top Publishers
 *   - Recent Activity
 *   - Customer Health
 */
export const Dashboard: React.FC = () => {
  const { data: metricsData, isLoading } = useDashboardMetrics();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  // Prepare metrics for DashboardMetrics component
  const metrics: MetricData[] = metricsData
    ? [
        {
          label: 'Total Customers',
          value: metricsData.total_customers,
          icon: Users,
          iconColor: 'text-blue-600 dark:text-blue-400',
          iconBgColor: 'bg-blue-100 dark:bg-blue-900/20',
          trend: {
            value: 12.5,
            isPositive: true,
          },
          format: 'number',
        },
        {
          label: 'Total Links',
          value: metricsData.total_links,
          icon: Link,
          iconColor: 'text-green-600 dark:text-green-400',
          iconBgColor: 'bg-green-100 dark:bg-green-900/20',
          trend: {
            value: 8.3,
            isPositive: true,
          },
          format: 'number',
        },
        {
          label: 'Publishers',
          value: metricsData.total_publishers,
          icon: Globe,
          iconColor: 'text-purple-600 dark:text-purple-400',
          iconBgColor: 'bg-purple-100 dark:bg-purple-900/20',
          trend: {
            value: 5.7,
            isPositive: true,
          },
          format: 'number',
        },
        {
          label: 'Domains',
          value: metricsData.total_domains,
          icon: Server,
          iconColor: 'text-orange-600 dark:text-orange-400',
          iconBgColor: 'bg-orange-100 dark:bg-orange-900/20',
          trend: {
            value: 3.2,
            isPositive: false,
          },
          format: 'number',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Overview of your backlink analytics
        </p>
      </div>

      {/* KPI Metrics - 4 columns */}
      {metricsData && <DashboardMetrics metrics={metrics} columns={4} />}

      {/* Growth Chart - Full width */}
      <GrowthChart />

      {/* Widgets - 3 columns on desktop, stack on mobile */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Top Publishers */}
        <TopPublishersWidget />

        {/* Recent Activity */}
        <RecentActivityWidget />

        {/* Customer Health */}
        <CustomerHealthWidget />
      </div>
    </div>
  );
};
