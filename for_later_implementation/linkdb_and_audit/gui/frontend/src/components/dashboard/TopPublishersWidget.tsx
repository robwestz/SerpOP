import React from 'react';
import { Card, LoadingSpinner, EmptyState } from '@components/common';
import { useTopPublishers } from '@hooks/useDashboard';
import { Globe } from 'lucide-react';

/**
 * TopPublishersWidget Component
 * 
 * Shows top publishers with link counts and percentages
 */
export const TopPublishersWidget: React.FC = () => {
  const { data: publishers, isLoading } = useTopPublishers({ limit: 10 });

  return (
    <Card title="Top Publishers" subtitle="Most frequent linking domains">
      {isLoading ? (
        <div className="flex justify-center py-8">
          <LoadingSpinner size="md" />
        </div>
      ) : publishers && publishers.length > 0 ? (
        <div className="space-y-3">
          {publishers.map((pub, index) => {
            // Calculate bar width (percentage of max)
            const maxCount = publishers[0].link_count;
            const barWidth = (pub.link_count / maxCount) * 100;

            return (
              <div key={pub.pub_domain} className="group">
                {/* Publisher info */}
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    {/* Rank badge */}
                    <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-medium">
                      {index + 1}
                    </span>

                    {/* Domain */}
                    <span className="text-sm text-gray-700 dark:text-gray-300 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {pub.pub_domain}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="flex-shrink-0 ml-4 text-right">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {pub.link_count.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {pub.percentage.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Globe className="h-12 w-12" />}
          title="No publishers yet"
          description="Publisher data will appear here once you add links"
        />
      )}
    </Card>
  );
};
