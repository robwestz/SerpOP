import React from 'react';
import { Card, Button, Badge } from '@components/common';
import { Link, Globe, Calendar, TrendingUp, ExternalLink } from 'lucide-react';
import type { Customer, CustomerStats } from '@types';

/**
 * OverviewTab Props
 */
interface OverviewTabProps {
  customer: Customer;
  stats?: CustomerStats;
  isLoadingStats?: boolean;
}

/**
 * OverviewTab Component
 * 
 * Overview tab content for customer detail page
 * 
 * Features:
 * - KPI cards (4 columns)
 * - Customer info summary
 * - Quick actions
 * - Recent links preview
 * 
 * @example
 * <OverviewTab
 *   customer={customer}
 *   stats={stats}
 *   isLoadingStats={false}
 * />
 */
export const OverviewTab: React.FC<OverviewTabProps> = ({
  customer,
  stats,
  isLoadingStats = false,
}) => {
  // Mock recent links for now
  const recentLinks = [
    {
      id: 1,
      publisher_domain: 'techcrunch.com',
      anchor_text: 'innovative solution',
      published_date: '2024-01-15',
    },
    {
      id: 2,
      publisher_domain: 'forbes.com',
      anchor_text: 'leading provider',
      published_date: '2024-01-14',
    },
    {
      id: 3,
      publisher_domain: 'wired.com',
      anchor_text: 'industry expert',
      published_date: '2024-01-13',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Customer Info Card */}
      <Card>
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {customer.brand}
              </h2>
              <p className="mt-1 text-lg text-gray-500 dark:text-gray-400 flex items-center">
                <Globe className="h-5 w-5 mr-2" />
                {customer.domain || customer.canonical_root}
              </p>
              
              <div className="mt-4 flex items-center space-x-4">
                <Badge variant={customer.status === 'active' ? 'success' : 'default'}>
                  {customer.status || 'active'}
                </Badge>
                
                {customer.created_at && (
                  <span className="text-sm text-gray-500 dark:text-gray-400 flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    Customer since {new Date(customer.created_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>

            <div className="flex space-x-2">
              <Button variant="secondary" size="sm">
                Edit
              </Button>
              <Button variant="primary" size="sm">
                <Link className="h-4 w-4 mr-2" />
                Add Link
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Links */}
        <Card>
          <div className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Link className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Total Links
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {isLoadingStats ? '...' : (stats?.total_links || customer.total_links || 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Publishers */}
        <Card>
          <div className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                  <Globe className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Publishers
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {isLoadingStats ? '...' : (stats?.total_publishers || 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Domains */}
        <Card>
          <div className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <Globe className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Domains
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {isLoadingStats ? '...' : (stats?.total_domains || 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Growth Rate */}
        <Card>
          <div className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Growth Rate
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {isLoadingStats ? '...' : `${stats?.growth_rate || 0}%`}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Links */}
      <Card>
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Recent Links
            </h3>
            <Button variant="ghost" size="sm">
              View All
              <ExternalLink className="h-4 w-4 ml-2" />
            </Button>
          </div>

          <div className="space-y-3">
            {recentLinks.map((link) => (
              <div
                key={link.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {link.publisher_domain}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    "{link.anchor_text}"
                  </p>
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {new Date(link.published_date).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>

          {recentLinks.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No recent links found
            </div>
          )}
        </div>
      </Card>

      {/* Quick Stats */}
      {stats?.date_range && (
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Date Range
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">First Link</p>
                <p className="text-base font-medium text-gray-900 dark:text-gray-100">
                  {new Date(stats.date_range.first_published).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Latest Link</p>
                <p className="text-base font-medium text-gray-900 dark:text-gray-100">
                  {new Date(stats.date_range.last_published).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
