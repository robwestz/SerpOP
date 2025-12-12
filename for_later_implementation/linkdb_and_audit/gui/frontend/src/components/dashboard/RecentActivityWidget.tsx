import React from 'react';
import { Card, LoadingSpinner, EmptyState } from '@components/common';
import { useRecentActivity } from '@hooks/useDashboard';
import { Link, Calendar, TrendingUp } from 'lucide-react';

/**
 * Activity type icons
 */
const activityIcons = {
  link_added: Link,
  customer_added: TrendingUp,
  milestone: Calendar,
};

/**
 * Activity type colors
 */
const activityColors = {
  link_added: {
    bg: 'bg-blue-100 dark:bg-blue-900/20',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-200 dark:border-blue-800',
  },
  customer_added: {
    bg: 'bg-green-100 dark:bg-green-900/20',
    text: 'text-green-600 dark:text-green-400',
    border: 'border-green-200 dark:border-green-800',
  },
  milestone: {
    bg: 'bg-purple-100 dark:bg-purple-900/20',
    text: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-200 dark:border-purple-800',
  },
};

/**
 * Format relative time
 */
const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

/**
 * RecentActivityWidget Component
 * 
 * Shows recent activity timeline
 */
export const RecentActivityWidget: React.FC = () => {
  const { data: activities, isLoading } = useRecentActivity({ limit: 8 });

  return (
    <Card title="Recent Activity" subtitle="Latest updates across all customers">
      {isLoading ? (
        <div className="flex justify-center py-8">
          <LoadingSpinner size="md" />
        </div>
      ) : activities && activities.length > 0 ? (
        <div className="flow-root">
          <ul className="-mb-8">
            {activities.map((activity, index) => {
              const Icon = activityIcons[activity.type] || Link;
              const colors = activityColors[activity.type] || activityColors.link_added;
              const isLast = index === activities.length - 1;

              return (
                <li key={activity.id}>
                  <div className="relative pb-8">
                    {/* Connecting line */}
                    {!isLast && (
                      <span
                        className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-700"
                        aria-hidden="true"
                      />
                    )}

                    <div className="relative flex space-x-3">
                      {/* Icon */}
                      <div>
                        <span className={`h-8 w-8 rounded-full ${colors.bg} flex items-center justify-center ring-4 ring-white dark:ring-gray-800`}>
                          <Icon className={colors.text} size={16} />
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-gray-900 dark:text-gray-100">
                            {activity.description}
                          </p>
                          {activity.metadata && (
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              {activity.metadata}
                            </p>
                          )}
                        </div>
                        <div className="whitespace-nowrap text-right text-xs text-gray-500 dark:text-gray-400">
                          {formatRelativeTime(activity.timestamp)}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <EmptyState
          icon={<Calendar className="h-12 w-12" />}
          title="No recent activity"
          description="Activity will appear here as you add links and customers"
        />
      )}
    </Card>
  );
};
