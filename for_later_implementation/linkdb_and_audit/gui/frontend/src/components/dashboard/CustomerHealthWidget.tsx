import React from 'react';
import { Card, LoadingSpinner, EmptyState, Button } from '@components/common';
import { useCustomerHealth } from '@hooks/useDashboard';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react';

/**
 * Health status colors
 */
const healthColors = {
  excellent: {
    bg: 'bg-green-100 dark:bg-green-900/20',
    text: 'text-green-800 dark:text-green-400',
    badge: 'bg-green-500',
  },
  good: {
    bg: 'bg-blue-100 dark:bg-blue-900/20',
    text: 'text-blue-800 dark:text-blue-400',
    badge: 'bg-blue-500',
  },
  fair: {
    bg: 'bg-yellow-100 dark:bg-yellow-900/20',
    text: 'text-yellow-800 dark:text-yellow-400',
    badge: 'bg-yellow-500',
  },
  poor: {
    bg: 'bg-red-100 dark:bg-red-900/20',
    text: 'text-red-800 dark:text-red-400',
    badge: 'bg-red-500',
  },
};

/**
 * Trend icons
 */
const getTrendIcon = (trend: string) => {
  switch (trend) {
    case 'up':
      return <TrendingUp size={16} className="text-green-600 dark:text-green-400" />;
    case 'down':
      return <TrendingDown size={16} className="text-red-600 dark:text-red-400" />;
    default:
      return <Minus size={16} className="text-gray-600 dark:text-gray-400" />;
  }
};

/**
 * CustomerHealthWidget Component
 * 
 * Shows customer health scores and growth trends
 */
export const CustomerHealthWidget: React.FC = () => {
  const navigate = useNavigate();
  const { data: healthData, isLoading } = useCustomerHealth({ limit: 5 });

  return (
    <Card
      title="Customer Health"
      subtitle="Top performing customers"
      headerAction={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/customers')}
        >
          View All
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-8">
          <LoadingSpinner size="md" />
        </div>
      ) : healthData && healthData.length > 0 ? (
        <div className="space-y-4">
          {healthData.map((customer) => {
            const colors = healthColors[customer.health_status];

            return (
              <div
                key={customer.customer_id}
                className="group cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 p-3 rounded-lg transition-colors"
                onClick={() => navigate(`/customers/${customer.customer_id}`)}
              >
                <div className="flex items-start justify-between">
                  {/* Customer info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      {/* Health badge */}
                      <div className={`w-2 h-2 rounded-full ${colors.badge}`} />
                      
                      {/* Brand name */}
                      <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {customer.brand}
                      </h4>
                    </div>

                    {/* Stats row */}
                    <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                      <span>{customer.total_links} links</span>
                      <span>•</span>
                      <span>{customer.growth_rate > 0 ? '+' : ''}{customer.growth_rate}% growth</span>
                    </div>
                  </div>

                  {/* Health score and trend */}
                  <div className="flex-shrink-0 ml-4 text-right">
                    <div className="flex items-center justify-end space-x-2 mb-1">
                      <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {customer.health_score}
                      </span>
                      {getTrendIcon(customer.trend)}
                    </div>
                    <div className={`text-xs font-medium px-2 py-0.5 rounded ${colors.bg} ${colors.text}`}>
                      {customer.health_status}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<AlertCircle className="h-12 w-12" />}
          title="No customer data"
          description="Add customers to see health metrics"
        />
      )}
    </Card>
  );
};
