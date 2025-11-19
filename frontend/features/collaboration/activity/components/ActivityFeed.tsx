/**
 * ActivityFeed Component
 * Real-time activity stream with infinite scroll
 * LOC Target: 400
 */

'use client';

import React, { useMemo, useCallback } from 'react';
import { FeatureErrorBoundary } from '@/components/FeatureErrorBoundary';
import { useInfiniteActivityFeed, useActivityStats } from '../hooks/use-activity-feed';
import { getActivityMetadata, formatActivityTime, type Activity, type ActivityType } from '../types';

interface ActivityFeedProps {
  teamId: string;
  limit?: number;
  filterTypes?: ActivityType[];
}

const ActivityItem: React.FC<{ activity: Activity }> = ({ activity }) => {
  const metadata = getActivityMetadata(activity.type);

  return (
    <div className="flex gap-3 p-4 hover:bg-gray-50 border-b">
      <div className={`w-10 h-10 rounded-full bg-${metadata.color}-100 flex items-center justify-center flex-shrink-0`}>
        <span className="text-sm">{metadata.icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <img
            src={activity.userAvatar || '/default-avatar.png'}
            alt={activity.userName}
            className="w-6 h-6 rounded-full"
          />
          <span className="font-medium text-gray-900">{activity.userName}</span>
          <span className="text-sm text-gray-500">{formatActivityTime(activity.timestamp)}</span>
        </div>
        <p className="text-sm text-gray-900 mt-1">{activity.title}</p>
        <p className="text-sm text-gray-600 mt-0.5">{activity.description}</p>
      </div>
    </div>
  );
};

const ActivityFeedContent: React.FC<ActivityFeedProps> = ({ teamId, limit = 50, filterTypes }) => {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteActivityFeed(teamId, { limit, type: filterTypes });

  const { data: stats } = useActivityStats(teamId);

  const activities = useMemo(() => {
    return data?.pages.flatMap((page) => page.activities) || [];
  }, [data]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b">
        <h2 className="text-xl font-semibold">Activity Feed</h2>
        {stats && (
          <div className="flex gap-4 mt-2 text-sm text-gray-600">
            <span>Today: {stats.stats.today}</span>
            <span>This Week: {stats.stats.thisWeek}</span>
            <span>This Month: {stats.stats.thisMonth}</span>
          </div>
        )}
      </div>

      <div className="max-h-[600px] overflow-y-auto">
        {activities.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No activities yet</div>
        ) : (
          <>
            {activities.map((activity) => (
              <ActivityItem key={activity.id} activity={activity} />
            ))}
            {hasNextPage && (
              <div className="p-4 text-center">
                <button
                  onClick={handleLoadMore}
                  disabled={isFetchingNextPage}
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {isFetchingNextPage ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// Export wrapped with error boundary
const ActivityFeed: React.FC<ActivityFeedProps> = (props) => {
  return (
    <FeatureErrorBoundary featureName="Activity Feed">
      <ActivityFeedContent {...props} />
    </FeatureErrorBoundary>
  );
};

export default ActivityFeed;
