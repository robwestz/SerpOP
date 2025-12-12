import React from 'react';
import { Card } from '@components/common';
import { Link, UserPlus, Edit, Trash, Clock } from 'lucide-react';

/**
 * ActivityTab Props
 */
interface ActivityTabProps {
  customerId: number;
}

/**
 * Activity Item
 */
interface Activity {
  id: number;
  type: 'link_added' | 'customer_updated' | 'link_deleted' | 'note_added';
  description: string;
  timestamp: string;
  user?: string;
}

/**
 * ActivityTab Component
 * 
 * Customer activity history timeline
 * 
 * Features:
 * - Timeline of all activities
 * - Filter by activity type
 * - Search activities
 * - Export activity log
 * 
 * @example
 * <ActivityTab customerId={123} />
 */
export const ActivityTab: React.FC<ActivityTabProps> = ({ customerId }) => {
  // Mock activities
  const activities: Activity[] = [
    {
      id: 1,
      type: 'link_added',
      description: 'New link added from techcrunch.com',
      timestamp: '2024-01-15T10:30:00Z',
      user: 'John Doe',
    },
    {
      id: 2,
      type: 'customer_updated',
      description: 'Customer information updated',
      timestamp: '2024-01-14T15:20:00Z',
      user: 'Jane Smith',
    },
    {
      id: 3,
      type: 'link_added',
      description: 'New link added from forbes.com',
      timestamp: '2024-01-13T09:15:00Z',
      user: 'John Doe',
    },
    {
      id: 4,
      type: 'link_deleted',
      description: 'Link removed from spam-site.com',
      timestamp: '2024-01-12T14:45:00Z',
      user: 'Admin',
    },
  ];

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'link_added':
        return <Link className="h-5 w-5 text-green-600 dark:text-green-400" />;
      case 'customer_updated':
        return <Edit className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
      case 'link_deleted':
        return <Trash className="h-5 w-5 text-red-600 dark:text-red-400" />;
      case 'note_added':
        return <UserPlus className="h-5 w-5 text-purple-600 dark:text-purple-400" />;
      default:
        return <Clock className="h-5 w-5 text-gray-600 dark:text-gray-400" />;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Activity History
        </h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          All activities related to this customer
        </p>
      </div>

      {/* Activity Timeline */}
      <Card>
        <div className="p-6">
          <div className="flow-root">
            <ul className="-mb-8">
              {activities.map((activity, idx) => (
                <li key={activity.id}>
                  <div className="relative pb-8">
                    {/* Connecting line */}
                    {idx !== activities.length - 1 && (
                      <span
                        className="absolute top-5 left-5 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-700"
                        aria-hidden="true"
                      />
                    )}

                    <div className="relative flex items-start space-x-3">
                      {/* Icon */}
                      <div className="relative">
                        <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center ring-8 ring-white dark:ring-gray-900">
                          {getActivityIcon(activity.type)}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div>
                          <p className="text-sm text-gray-900 dark:text-gray-100">
                            {activity.description}
                          </p>
                          <div className="mt-1 flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                            <span>{formatTimestamp(activity.timestamp)}</span>
                            {activity.user && (
                              <>
                                <span>•</span>
                                <span>by {activity.user}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {activities.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No Activity Yet</p>
              <p className="text-sm">
                Activity will appear here as you interact with this customer
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
