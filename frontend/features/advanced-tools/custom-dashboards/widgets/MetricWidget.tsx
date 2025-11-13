/**
 * MetricWidget Component
 * Pre-built widget for displaying single metrics and KPIs
 */

'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { DashboardWidget } from '../types';
import { useWidgetData } from '../hooks/use-widgets';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricWidgetProps {
  dashboardId: string;
  widget: DashboardWidget;
  className?: string;
}

export const MetricWidget: React.FC<MetricWidgetProps> = ({
  dashboardId,
  widget,
  className,
}) => {
  const { data, isLoading } = useWidgetData(dashboardId, widget.id);

  if (isLoading) {
    return (
      <Card className={cn('h-full', className)}>
        <CardContent className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </CardContent>
      </Card>
    );
  }

  const metricData = data?.data || {};
  const value = metricData.value || 0;
  const previousValue = metricData.previousValue || 0;
  const change = previousValue ? ((value - previousValue) / previousValue) * 100 : 0;
  const trend = change > 0 ? 'up' : change < 0 ? 'down' : 'neutral';

  return (
    <Card className={cn('h-full', className)} style={widget.style}>
      {widget.config.displayOptions.showTitle && (
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-gray-600">
            {widget.title}
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className="pt-4">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold">{value.toLocaleString()}</span>
            {trend !== 'neutral' && (
              <div
                className={cn(
                  'flex items-center gap-1 text-sm font-medium',
                  trend === 'up' && 'text-green-600',
                  trend === 'down' && 'text-red-600'
                )}
              >
                {trend === 'up' ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                {Math.abs(change).toFixed(1)}%
              </div>
            )}
          </div>
          {metricData.label && (
            <p className="text-xs text-gray-500">{metricData.label}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default MetricWidget;
