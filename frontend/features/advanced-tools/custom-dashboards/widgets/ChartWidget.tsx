/**
 * ChartWidget Component
 * Pre-built widget for displaying charts (Line, Bar, Pie, Area, etc.)
 */

'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { DashboardWidget } from '../types';
import { useWidgetData } from '../hooks/use-widgets';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface ChartWidgetProps {
  dashboardId: string;
  widget: DashboardWidget;
  className?: string;
}

const COLORS = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
];

export const ChartWidget: React.FC<ChartWidgetProps> = ({
  dashboardId,
  widget,
  className,
}) => {
  const { data, isLoading } = useWidgetData(dashboardId, widget.id);
  const { displayOptions } = widget.config;

  if (isLoading) {
    return (
      <Card className={cn('h-full', className)}>
        <CardContent className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </CardContent>
      </Card>
    );
  }

  const chartData = data?.data || [];
  const chartType = widget.type.replace('chart-', '');

  const renderChart = () => {
    const commonProps = {
      data: chartData,
      margin: { top: 5, right: 5, left: 5, bottom: 5 },
    };

    switch (chartType) {
      case 'line':
        return (
          <LineChart {...commonProps}>
            {displayOptions.showGrid && <CartesianGrid strokeDasharray="3 3" />}
            {displayOptions.showAxes && <XAxis dataKey="name" />}
            {displayOptions.showAxes && <YAxis />}
            {displayOptions.showTooltip && <Tooltip />}
            {displayOptions.showLegend && <Legend />}
            <Line
              type="monotone"
              dataKey="value"
              stroke={COLORS[0]}
              strokeWidth={2}
              dot={displayOptions.showLabels}
              animationDuration={displayOptions.animated ? 800 : 0}
            />
          </LineChart>
        );

      case 'bar':
        return (
          <BarChart {...commonProps}>
            {displayOptions.showGrid && <CartesianGrid strokeDasharray="3 3" />}
            {displayOptions.showAxes && <XAxis dataKey="name" />}
            {displayOptions.showAxes && <YAxis />}
            {displayOptions.showTooltip && <Tooltip />}
            {displayOptions.showLegend && <Legend />}
            <Bar
              dataKey="value"
              fill={COLORS[0]}
              animationDuration={displayOptions.animated ? 800 : 0}
            >
              {chartData.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        );

      case 'pie':
        return (
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              label={displayOptions.showLabels}
              animationDuration={displayOptions.animated ? 800 : 0}
            >
              {chartData.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            {displayOptions.showTooltip && <Tooltip />}
            {displayOptions.showLegend && <Legend />}
          </PieChart>
        );

      case 'area':
        return (
          <AreaChart {...commonProps}>
            {displayOptions.showGrid && <CartesianGrid strokeDasharray="3 3" />}
            {displayOptions.showAxes && <XAxis dataKey="name" />}
            {displayOptions.showAxes && <YAxis />}
            {displayOptions.showTooltip && <Tooltip />}
            {displayOptions.showLegend && <Legend />}
            <Area
              type="monotone"
              dataKey="value"
              stroke={COLORS[0]}
              fill={COLORS[0]}
              fillOpacity={0.3}
              animationDuration={displayOptions.animated ? 800 : 0}
            />
          </AreaChart>
        );

      default:
        return (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p>Chart type not supported</p>
          </div>
        );
    }
  };

  return (
    <Card className={cn('h-full', className)} style={widget.style}>
      {displayOptions.showTitle && (
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">{widget.title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="h-[calc(100%-4rem)]">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p className="text-sm">No data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ChartWidget;
