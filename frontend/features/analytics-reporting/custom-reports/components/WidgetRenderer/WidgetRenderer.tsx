/**
 * WidgetRenderer Component
 *
 * Dynamic widget renderer that delegates to specific widget type components.
 */

'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Widget } from '../../types';
import { useWidgetData } from '../../hooks/use-report-data';

// ============================================================================
// TYPES
// ============================================================================

interface WidgetRendererProps {
  widget: Widget;
  reportId: string;
}

// ============================================================================
// WIDGET TYPE COMPONENTS (Placeholders - expand as needed)
// ============================================================================

function MetricWidget({ widget, data }: { widget: Widget; data: any }) {
  const value = data?.data?.[0]?.[widget.config.metric || ''] || 0;
  const change = widget.config.comparison?.showChange
    ? data?.data?.[0]?.change
    : null;

  return (
    <div className="flex flex-col items-center justify-center h-full p-4">
      {widget.config.title && (
        <h3 className="text-sm font-medium text-muted-foreground mb-2">
          {widget.config.title}
        </h3>
      )}
      <div className="text-4xl font-bold">{value.toLocaleString()}</div>
      {change !== null && (
        <div className={`text-sm mt-2 ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {change >= 0 ? '+' : ''}
          {change}%
        </div>
      )}
      {widget.config.metricLabel && (
        <div className="text-xs text-muted-foreground mt-1">
          {widget.config.metricLabel}
        </div>
      )}
    </div>
  );
}

function ChartWidget({ widget, data }: { widget: Widget; data: any }) {
  return (
    <div className="flex flex-col h-full p-4">
      {widget.config.showTitle && widget.config.title && (
        <h3 className="text-sm font-semibold mb-4">{widget.config.title}</h3>
      )}
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        Chart: {widget.type}
        <br />
        <small>(Integrate with Recharts)</small>
      </div>
    </div>
  );
}

function TableWidget({ widget, data }: { widget: Widget; data: any }) {
  const rows = data?.data || [];
  const columns = widget.config.columns || [];

  return (
    <div className="h-full overflow-auto">
      {widget.config.showTitle && widget.config.title && (
        <div className="px-4 py-3 border-b">
          <h3 className="text-sm font-semibold">{widget.config.title}</h3>
        </div>
      )}
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>
            {columns.map((col: any) => (
              <th key={col.id} className="px-4 py-2 text-left font-medium">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, widget.config.rowsPerPage || 10).map((row: any, idx: number) => (
            <tr key={idx} className="border-b">
              {columns.map((col: any) => (
                <td key={col.id} className="px-4 py-2">
                  {row[col.field]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="flex items-center justify-center h-32 text-muted-foreground">
          No data available
        </div>
      )}
    </div>
  );
}

function TextWidget({ widget }: { widget: Widget }) {
  if (widget.type === 'heading') {
    return (
      <div className="p-4">
        <h2 className="text-2xl font-bold" style={{ textAlign: widget.config.alignment }}>
          {widget.config.content || widget.name}
        </h2>
      </div>
    );
  }

  if (widget.type === 'divider') {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-full border-t" />
      </div>
    );
  }

  if (widget.type === 'spacer') {
    return <div className="h-full" />;
  }

  return (
    <div className="p-4">
      <div
        className="prose prose-sm max-w-none"
        style={{ textAlign: widget.config.alignment }}
      >
        {widget.config.markdown ? (
          <div dangerouslySetInnerHTML={{ __html: widget.config.content || '' }} />
        ) : (
          <p>{widget.config.content || 'Enter text content...'}</p>
        )}
      </div>
    </div>
  );
}

function AdvancedWidget({ widget, data }: { widget: Widget; data: any }) {
  if (widget.type === 'gauge') {
    const value = data?.data?.[0]?.[widget.config.metric || ''] || 0;
    const max = widget.config.yAxis?.max || 100;
    const percentage = (value / max) * 100;

    return (
      <div className="flex flex-col items-center justify-center h-full p-4">
        {widget.config.title && (
          <h3 className="text-sm font-medium mb-4">{widget.config.title}</h3>
        )}
        <div className="relative w-32 h-32">
          <svg viewBox="0 0 100 100" className="transform -rotate-90">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="8"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="8"
              strokeDasharray={`${percentage * 2.51} 251`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold">{value}</span>
          </div>
        </div>
      </div>
    );
  }

  if (widget.type === 'progress_bar') {
    const value = data?.data?.[0]?.[widget.config.metric || ''] || 0;
    const max = widget.config.yAxis?.max || 100;
    const percentage = (value / max) * 100;

    return (
      <div className="flex flex-col justify-center h-full p-4">
        {widget.config.title && (
          <h3 className="text-sm font-medium mb-2">{widget.config.title}</h3>
        )}
        <div className="w-full bg-muted rounded-full h-4">
          <div
            className="bg-primary h-4 rounded-full transition-all"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="text-sm text-muted-foreground mt-2 text-center">
          {value} / {max}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center h-full text-muted-foreground">
      {widget.type} widget
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function WidgetRenderer({ widget, reportId }: WidgetRendererProps) {
  // Fetch widget data
  const { data, isLoading, error } = useWidgetData(reportId, widget.id);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <AlertDescription>
            Failed to load widget data: {error.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Render based on widget type
  const widgetType = widget.type;

  // Metric widgets
  if (
    [
      'single_metric',
      'metric_card',
      'metric_comparison',
      'metric_trend',
    ].includes(widgetType)
  ) {
    return <MetricWidget widget={widget} data={data} />;
  }

  // Chart widgets
  if (
    [
      'line_chart',
      'bar_chart',
      'area_chart',
      'pie_chart',
      'donut_chart',
      'scatter_chart',
      'heatmap',
      'funnel_chart',
      'radar_chart',
    ].includes(widgetType)
  ) {
    return <ChartWidget widget={widget} data={data} />;
  }

  // Table widgets
  if (
    [
      'data_table',
      'comparison_table',
      'ranking_table',
      'pivot_table',
    ].includes(widgetType)
  ) {
    return <TableWidget widget={widget} data={data} />;
  }

  // Text widgets
  if (
    ['text_block', 'heading', 'divider', 'spacer', 'image'].includes(widgetType)
  ) {
    return <TextWidget widget={widget} />;
  }

  // Advanced widgets
  if (
    ['gauge', 'progress_bar', 'timeline', 'map', 'kpi_grid'].includes(widgetType)
  ) {
    return <AdvancedWidget widget={widget} data={data} />;
  }

  // Fallback
  return (
    <div className="flex items-center justify-center h-full text-muted-foreground">
      <div className="text-center">
        <p className="font-medium">{widget.name}</p>
        <p className="text-sm mt-1">Widget type: {widgetType}</p>
      </div>
    </div>
  );
}
