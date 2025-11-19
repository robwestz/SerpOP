/**
 * ReportCanvas Component
 *
 * The main canvas area for the report builder with grid layout and drag-and-drop.
 */

'use client';

import React, { useCallback, useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import type { Report, Widget, WidgetLayout } from '../../types';
import { ReportWidget } from './ReportWidget';

// ============================================================================
// TYPES
// ============================================================================

interface ReportCanvasProps {
  report: Report;
  selectedWidgetId: string | null;
  zoom: number;
  isPreviewMode: boolean;
  onWidgetSelect: (widgetId: string | null) => void;
  onWidgetUpdate: (widgetId: string, updates: Partial<Widget>) => void;
  onWidgetDelete: (widgetId: string) => void;
  onWidgetDuplicate: (widgetId: string) => void;
  onWidgetLayoutUpdate: (widgetId: string, layout: Partial<WidgetLayout>) => void;
  onBatchLayoutUpdate: (updates: Array<{ widgetId: string; layout: Partial<WidgetLayout> }>) => void;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function ReportCanvas({
  report,
  selectedWidgetId,
  zoom,
  isPreviewMode,
  onWidgetSelect,
  onWidgetUpdate,
  onWidgetDelete,
  onWidgetDuplicate,
  onWidgetLayoutUpdate,
  onBatchLayoutUpdate,
}: ReportCanvasProps) {
  const { setNodeRef } = useDroppable({
    id: 'report-canvas',
    data: {
      type: 'canvas',
    },
  });

  // Calculate canvas dimensions
  const canvasStyle = useMemo(() => {
    const { layout } = report;
    const scale = zoom / 100;

    return {
      transform: `scale(${scale})`,
      transformOrigin: 'top left',
      width: '100%',
      minHeight: '100%',
      padding: `${layout.padding}px`,
      gap: `${layout.gap}px`,
      backgroundColor: layout.backgroundColor || 'transparent',
      backgroundImage: layout.backgroundImage
        ? `url(${layout.backgroundImage})`
        : undefined,
    };
  }, [report.layout, zoom]);

  // Calculate grid template
  const gridStyle = useMemo(() => {
    const { layout } = report;

    return {
      display: 'grid',
      gridTemplateColumns: `repeat(${layout.columns}, 1fr)`,
      gridAutoRows: `${layout.rowHeight}px`,
      gap: `${layout.gap}px`,
      position: 'relative' as const,
    };
  }, [report.layout]);

  // Handle widget position change
  const handleWidgetMove = useCallback(
    (widgetId: string, newLayout: Partial<WidgetLayout>) => {
      onWidgetLayoutUpdate(widgetId, newLayout);
    },
    [onWidgetLayoutUpdate]
  );

  // Handle widget resize
  const handleWidgetResize = useCallback(
    (widgetId: string, newLayout: Partial<WidgetLayout>) => {
      onWidgetLayoutUpdate(widgetId, newLayout);
    },
    [onWidgetLayoutUpdate]
  );

  // Sort widgets by position (top to bottom, left to right)
  const sortedWidgets = useMemo(() => {
    return [...report.widgets].sort((a, b) => {
      if (a.layout.y === b.layout.y) {
        return a.layout.x - b.layout.x;
      }
      return a.layout.y - b.layout.y;
    });
  }, [report.widgets]);

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'report-canvas transition-transform',
        isPreviewMode ? 'cursor-default' : 'cursor-crosshair'
      )}
      style={canvasStyle}
    >
      {/* Grid Background (only in edit mode) */}
      {!isPreviewMode && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `
              linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px),
              linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)
            `,
            backgroundSize: `${100 / report.layout.columns}% ${report.layout.rowHeight}px`,
          }}
        />
      )}

      {/* Widgets Grid */}
      <div style={gridStyle}>
        {sortedWidgets.map((widget) => (
          <ReportWidget
            key={widget.id}
            widget={widget}
            reportId={report.id}
            isSelected={selectedWidgetId === widget.id}
            isPreviewMode={isPreviewMode}
            onSelect={() => onWidgetSelect(widget.id)}
            onUpdate={(updates) => onWidgetUpdate(widget.id, updates)}
            onDelete={() => onWidgetDelete(widget.id)}
            onDuplicate={() => onWidgetDuplicate(widget.id)}
            onMove={handleWidgetMove}
            onResize={handleWidgetResize}
          />
        ))}

        {/* Empty State */}
        {report.widgets.length === 0 && (
          <div className="col-span-full flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <p className="text-lg font-medium text-muted-foreground">
                Your report canvas is empty
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Drag widgets from the library to get started
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
