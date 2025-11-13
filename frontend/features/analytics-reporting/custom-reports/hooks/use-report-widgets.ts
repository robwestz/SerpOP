/**
 * useReportWidgets Hook
 *
 * Specialized hooks for widget operations, validation, and management.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { reportAPIService } from '../services/report-api.service';
import type { Widget, WidgetLayout } from '../types';
import { reportKeys } from './use-reports';

// ============================================================================
// WIDGET CRUD HOOKS
// ============================================================================

/**
 * Hook to add a widget to a report
 */
export function useAddWidget(reportId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (widget: Omit<Widget, 'id'>) =>
      reportAPIService.addWidget(reportId, widget),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.detail(reportId) });
    },
  });
}

/**
 * Hook to update a widget
 */
export function useUpdateWidget(reportId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ widgetId, widget }: { widgetId: string; widget: Partial<Widget> }) =>
      reportAPIService.updateWidget(reportId, widgetId, widget),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.detail(reportId) });
    },
  });
}

/**
 * Hook to delete a widget
 */
export function useDeleteWidget(reportId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (widgetId: string) => reportAPIService.deleteWidget(reportId, widgetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.detail(reportId) });
    },
  });
}

/**
 * Hook to reorder widgets
 */
export function useReorderWidgets(reportId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (widgetOrder: string[]) =>
      reportAPIService.reorderWidgets(reportId, widgetOrder),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.detail(reportId) });
    },
  });
}

/**
 * Hook to update widget positions in bulk
 */
export function useUpdateWidgetPositions(reportId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      positions: Array<{ widgetId: string; x: number; y: number; w: number; h: number }>
    ) => reportAPIService.updateWidgetPositions(reportId, positions),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.detail(reportId) });
    },
  });
}

// ============================================================================
// WIDGET VALIDATION
// ============================================================================

/**
 * Hook to validate widget configuration
 */
export function useValidateWidget() {
  return useMutation({
    mutationFn: (widget: Partial<Widget>) => reportAPIService.validateWidget(widget),
  });
}

/**
 * Custom hook for widget validation logic
 */
export function useWidgetValidator() {
  const validateWidget = useCallback((widget: Partial<Widget>): string[] => {
    const errors: string[] = [];

    // Validate name
    if (!widget.name || widget.name.trim().length === 0) {
      errors.push('Widget name is required');
    }

    // Validate layout
    if (widget.layout) {
      if (widget.layout.w <= 0) {
        errors.push('Widget width must be greater than 0');
      }
      if (widget.layout.h <= 0) {
        errors.push('Widget height must be greater than 0');
      }
      if (widget.layout.x < 0) {
        errors.push('Widget x position cannot be negative');
      }
      if (widget.layout.y < 0) {
        errors.push('Widget y position cannot be negative');
      }
    }

    // Validate config based on widget type
    if (widget.config) {
      // Chart validation
      if (
        widget.type &&
        [
          'line_chart',
          'bar_chart',
          'area_chart',
          'pie_chart',
          'donut_chart',
        ].includes(widget.type)
      ) {
        if (!widget.config.xAxis?.field) {
          errors.push('Chart must have an X axis field');
        }
        if (!widget.config.series || widget.config.series.length === 0) {
          errors.push('Chart must have at least one data series');
        }
      }

      // Table validation
      if (widget.type && ['data_table', 'comparison_table'].includes(widget.type)) {
        if (!widget.config.columns || widget.config.columns.length === 0) {
          errors.push('Table must have at least one column');
        }
      }

      // Metric validation
      if (widget.type && widget.type.includes('metric')) {
        if (!widget.config.metric) {
          errors.push('Metric widget must have a metric field');
        }
      }
    }

    return errors;
  }, []);

  return { validateWidget };
}

// ============================================================================
// WIDGET HELPERS
// ============================================================================

/**
 * Hook for widget layout calculations
 */
export function useWidgetLayoutHelper() {
  const calculateOptimalLayout = useCallback(
    (widgetCount: number, gridColumns: number): WidgetLayout[] => {
      const layouts: WidgetLayout[] = [];
      const defaultWidth = Math.floor(gridColumns / 3); // 3 widgets per row by default
      const defaultHeight = 4;

      for (let i = 0; i < widgetCount; i++) {
        const row = Math.floor(i / 3);
        const col = i % 3;

        layouts.push({
          x: col * defaultWidth,
          y: row * defaultHeight,
          w: defaultWidth,
          h: defaultHeight,
          minW: 2,
          minH: 2,
          isDraggable: true,
          isResizable: true,
        });
      }

      return layouts;
    },
    []
  );

  const checkCollision = useCallback(
    (layout1: WidgetLayout, layout2: WidgetLayout): boolean => {
      return !(
        layout1.x + layout1.w <= layout2.x ||
        layout2.x + layout2.w <= layout1.x ||
        layout1.y + layout1.h <= layout2.y ||
        layout2.y + layout2.h <= layout1.y
      );
    },
    []
  );

  const findNextAvailablePosition = useCallback(
    (
      existingLayouts: WidgetLayout[],
      newWidget: { w: number; h: number },
      gridColumns: number
    ): { x: number; y: number } => {
      let y = 0;
      let found = false;
      let position = { x: 0, y: 0 };

      while (!found) {
        for (let x = 0; x <= gridColumns - newWidget.w; x++) {
          const testLayout: WidgetLayout = {
            x,
            y,
            w: newWidget.w,
            h: newWidget.h,
          };

          const hasCollision = existingLayouts.some((layout) =>
            checkCollision(testLayout, layout)
          );

          if (!hasCollision) {
            position = { x, y };
            found = true;
            break;
          }
        }

        if (!found) {
          y++;
        }

        // Safety check to prevent infinite loop
        if (y > 1000) {
          break;
        }
      }

      return position;
    },
    [checkCollision]
  );

  const compactLayout = useCallback((layouts: WidgetLayout[]): WidgetLayout[] => {
    // Sort widgets by y position, then x
    const sortedLayouts = [...layouts].sort((a, b) => {
      if (a.y === b.y) {
        return a.x - b.x;
      }
      return a.y - b.y;
    });

    const compacted: WidgetLayout[] = [];

    sortedLayouts.forEach((layout) => {
      let targetY = 0;

      // Try to move widget as far up as possible
      while (targetY < layout.y) {
        const testLayout = { ...layout, y: targetY };
        const hasCollision = compacted.some((l) => checkCollision(testLayout, l));

        if (hasCollision) {
          targetY++;
        } else {
          break;
        }
      }

      compacted.push({ ...layout, y: targetY });
    });

    return compacted;
  }, [checkCollision]);

  return {
    calculateOptimalLayout,
    checkCollision,
    findNextAvailablePosition,
    compactLayout,
  };
}

/**
 * Hook for widget snap-to-grid functionality
 */
export function useWidgetSnapping(gridSize: number = 40) {
  const snapToGrid = useCallback(
    (value: number): number => {
      return Math.round(value / gridSize) * gridSize;
    },
    [gridSize]
  );

  const snapPosition = useCallback(
    (x: number, y: number): { x: number; y: number } => {
      return {
        x: snapToGrid(x),
        y: snapToGrid(y),
      };
    },
    [snapToGrid]
  );

  const snapSize = useCallback(
    (width: number, height: number): { width: number; height: number } => {
      return {
        width: Math.max(gridSize, snapToGrid(width)),
        height: Math.max(gridSize, snapToGrid(height)),
      };
    },
    [gridSize, snapToGrid]
  );

  return {
    snapToGrid,
    snapPosition,
    snapSize,
  };
}

/**
 * Hook for widget keyboard navigation
 */
export function useWidgetKeyboardNavigation(
  widgets: Widget[],
  selectedWidgetId: string | null,
  onSelectWidget: (widgetId: string | null) => void,
  onDeleteWidget?: (widgetId: string) => void
) {
  const navigateWidgets = useCallback(
    (direction: 'next' | 'prev') => {
      if (widgets.length === 0) return;

      const currentIndex = selectedWidgetId
        ? widgets.findIndex((w) => w.id === selectedWidgetId)
        : -1;

      let nextIndex: number;

      if (direction === 'next') {
        nextIndex = currentIndex + 1 >= widgets.length ? 0 : currentIndex + 1;
      } else {
        nextIndex = currentIndex - 1 < 0 ? widgets.length - 1 : currentIndex - 1;
      }

      onSelectWidget(widgets[nextIndex].id);
    },
    [widgets, selectedWidgetId, onSelectWidget]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Tab: Navigate to next widget
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        navigateWidgets('next');
      }

      // Shift + Tab: Navigate to previous widget
      if (e.key === 'Tab' && e.shiftKey) {
        e.preventDefault();
        navigateWidgets('prev');
      }

      // Delete: Delete selected widget
      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedWidgetId &&
        onDeleteWidget &&
        !(e.target as HTMLElement).isContentEditable &&
        !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        onDeleteWidget(selectedWidgetId);
      }
    },
    [navigateWidgets, selectedWidgetId, onDeleteWidget]
  );

  return {
    navigateWidgets,
    handleKeyDown,
  };
}
