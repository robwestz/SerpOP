/**
 * use-dashboard-builder Hook
 * Custom hook for dashboard builder state and operations
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useDashboardStore } from '../stores/dashboard-store';
import {
  Dashboard,
  DashboardWidget,
  GridLayoutItem,
  BuilderMode,
  WidgetType,
} from '../types';
import { useToast } from '@/hooks/use-toast';

// ============================================================================
// Hook: Dashboard Builder
// ============================================================================

export function useDashboardBuilder(dashboard: Dashboard | undefined) {
  const { toast } = useToast();
  const autoSaveTimerRef = useRef<NodeJS.Timeout>();

  // Store state
  const {
    mode,
    selectedWidgetId,
    selectedWidgets,
    preview,
    showGrid,
    snapToGrid,
    currentBreakpoint,
    isDragging,
    isResizing,
    zoomLevel,
    history,
    setMode,
    setSelectedWidget,
    setSelectedWidgets,
    togglePreview,
    toggleGrid,
    toggleSnapToGrid,
    setBreakpoint,
    setDragging,
    setResizing,
    setZoom,
    undo,
    redo,
    canUndo,
    canRedo,
    addToHistory,
    clearSelection,
  } = useDashboardStore();

  // Local state
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ============================================================================
  // Widget Operations
  // ============================================================================

  /**
   * Add widget to dashboard
   */
  const addWidget = useCallback(
    (widgetType: WidgetType, position?: Partial<GridLayoutItem>) => {
      if (!dashboard) return;

      const newWidget: Partial<DashboardWidget> = {
        id: `widget-${Date.now()}`,
        type: widgetType,
        title: `New ${widgetType}`,
        position: {
          i: `widget-${Date.now()}`,
          x: position?.x || 0,
          y: position?.y || 0,
          w: position?.w || 4,
          h: position?.h || 3,
          ...position,
        },
        isLocked: false,
        isVisible: true,
      };

      // Add to dashboard widgets
      const updatedDashboard = {
        ...dashboard,
        widgets: [...dashboard.widgets, newWidget as DashboardWidget],
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);

      toast({
        title: 'Widget added',
        description: `${widgetType} widget has been added to your dashboard.`,
      });

      return newWidget;
    },
    [dashboard, addToHistory, toast]
  );

  /**
   * Remove widget from dashboard
   */
  const removeWidget = useCallback(
    (widgetId: string) => {
      if (!dashboard) return;

      const updatedDashboard = {
        ...dashboard,
        widgets: dashboard.widgets.filter((w) => w.id !== widgetId),
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);

      if (selectedWidgetId === widgetId) {
        clearSelection();
      }

      toast({
        title: 'Widget removed',
        description: 'Widget has been removed from your dashboard.',
      });
    },
    [dashboard, selectedWidgetId, addToHistory, clearSelection, toast]
  );

  /**
   * Update widget
   */
  const updateWidget = useCallback(
    (widgetId: string, updates: Partial<DashboardWidget>) => {
      if (!dashboard) return;

      const updatedDashboard = {
        ...dashboard,
        widgets: dashboard.widgets.map((w) =>
          w.id === widgetId ? { ...w, ...updates } : w
        ),
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);
    },
    [dashboard, addToHistory]
  );

  /**
   * Duplicate widget
   */
  const duplicateWidget = useCallback(
    (widgetId: string) => {
      if (!dashboard) return;

      const widget = dashboard.widgets.find((w) => w.id === widgetId);
      if (!widget) return;

      const newWidget = {
        ...widget,
        id: `widget-${Date.now()}`,
        title: `${widget.title} (Copy)`,
        position: {
          ...widget.position,
          i: `widget-${Date.now()}`,
          x: widget.position.x + 1,
          y: widget.position.y + 1,
        },
      };

      const updatedDashboard = {
        ...dashboard,
        widgets: [...dashboard.widgets, newWidget],
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);

      toast({
        title: 'Widget duplicated',
        description: 'Widget has been duplicated successfully.',
      });

      return newWidget;
    },
    [dashboard, addToHistory, toast]
  );

  /**
   * Lock/unlock widget
   */
  const toggleWidgetLock = useCallback(
    (widgetId: string) => {
      if (!dashboard) return;

      const updatedDashboard = {
        ...dashboard,
        widgets: dashboard.widgets.map((w) =>
          w.id === widgetId ? { ...w, isLocked: !w.isLocked } : w
        ),
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);
    },
    [dashboard, addToHistory]
  );

  /**
   * Show/hide widget
   */
  const toggleWidgetVisibility = useCallback(
    (widgetId: string) => {
      if (!dashboard) return;

      const updatedDashboard = {
        ...dashboard,
        widgets: dashboard.widgets.map((w) =>
          w.id === widgetId ? { ...w, isVisible: !w.isVisible } : w
        ),
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);
    },
    [dashboard, addToHistory]
  );

  // ============================================================================
  // Layout Operations
  // ============================================================================

  /**
   * Update layout
   */
  const updateLayout = useCallback(
    (newLayout: GridLayoutItem[]) => {
      if (!dashboard) return;

      const updatedDashboard = {
        ...dashboard,
        widgets: dashboard.widgets.map((widget) => {
          const layoutItem = newLayout.find((item) => item.i === widget.id);
          if (layoutItem) {
            return {
              ...widget,
              position: layoutItem,
            };
          }
          return widget;
        }),
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);
    },
    [dashboard, addToHistory]
  );

  /**
   * Align widgets
   */
  const alignWidgets = useCallback(
    (alignment: 'left' | 'right' | 'top' | 'bottom' | 'center') => {
      if (!dashboard || selectedWidgets.length === 0) return;

      const widgets = dashboard.widgets.filter((w) =>
        selectedWidgets.includes(w.id)
      );

      let updatedWidgets = [...dashboard.widgets];

      switch (alignment) {
        case 'left':
          const minX = Math.min(...widgets.map((w) => w.position.x));
          updatedWidgets = updatedWidgets.map((w) =>
            selectedWidgets.includes(w.id)
              ? { ...w, position: { ...w.position, x: minX } }
              : w
          );
          break;
        case 'top':
          const minY = Math.min(...widgets.map((w) => w.position.y));
          updatedWidgets = updatedWidgets.map((w) =>
            selectedWidgets.includes(w.id)
              ? { ...w, position: { ...w.position, y: minY } }
              : w
          );
          break;
        // Add more alignment cases as needed
      }

      const updatedDashboard = {
        ...dashboard,
        widgets: updatedWidgets,
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);
    },
    [dashboard, selectedWidgets, addToHistory]
  );

  /**
   * Distribute widgets
   */
  const distributeWidgets = useCallback(
    (direction: 'horizontal' | 'vertical') => {
      if (!dashboard || selectedWidgets.length < 3) return;

      const widgets = dashboard.widgets.filter((w) =>
        selectedWidgets.includes(w.id)
      );

      const sorted =
        direction === 'horizontal'
          ? [...widgets].sort((a, b) => a.position.x - b.position.x)
          : [...widgets].sort((a, b) => a.position.y - b.position.y);

      const totalSpace =
        direction === 'horizontal'
          ? sorted[sorted.length - 1].position.x - sorted[0].position.x
          : sorted[sorted.length - 1].position.y - sorted[0].position.y;

      const spacing = totalSpace / (sorted.length - 1);

      const updatedWidgets = dashboard.widgets.map((w) => {
        const index = sorted.findIndex((sw) => sw.id === w.id);
        if (index === -1 || index === 0 || index === sorted.length - 1) {
          return w;
        }

        return {
          ...w,
          position: {
            ...w.position,
            [direction === 'horizontal' ? 'x' : 'y']:
              sorted[0].position[direction === 'horizontal' ? 'x' : 'y'] +
              spacing * index,
          },
        };
      });

      const updatedDashboard = {
        ...dashboard,
        widgets: updatedWidgets,
      };

      addToHistory(updatedDashboard);
      setHasUnsavedChanges(true);
    },
    [dashboard, selectedWidgets, addToHistory]
  );

  // ============================================================================
  // Keyboard Shortcuts
  // ============================================================================

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo: Ctrl+Z / Cmd+Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      }

      // Redo: Ctrl+Y / Cmd+Shift+Z
      if (
        ((e.ctrlKey || e.metaKey) && e.key === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z')
      ) {
        e.preventDefault();
        if (canRedo) redo();
      }

      // Delete: Delete / Backspace
      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedWidgetId &&
        !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        removeWidget(selectedWidgetId);
      }

      // Select All: Ctrl+A
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        if (dashboard) {
          setSelectedWidgets(dashboard.widgets.map((w) => w.id));
        }
      }

      // Deselect: Escape
      if (e.key === 'Escape') {
        clearSelection();
      }

      // Toggle Preview: Ctrl+P
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        togglePreview();
      }

      // Toggle Grid: Ctrl+G
      if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
        e.preventDefault();
        toggleGrid();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    canUndo,
    canRedo,
    selectedWidgetId,
    dashboard,
    undo,
    redo,
    removeWidget,
    clearSelection,
    togglePreview,
    toggleGrid,
    setSelectedWidgets,
  ]);

  // ============================================================================
  // Auto-save
  // ============================================================================

  useEffect(() => {
    if (!dashboard?.settings.autoSave || !hasUnsavedChanges) return;

    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Set new timer
    autoSaveTimerRef.current = setTimeout(() => {
      // Trigger save here
      setHasUnsavedChanges(false);
    }, 3000); // 3 seconds debounce

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [dashboard, hasUnsavedChanges]);

  // ============================================================================
  // Return
  // ============================================================================

  return {
    // State
    mode,
    selectedWidgetId,
    selectedWidgets,
    preview,
    showGrid,
    snapToGrid,
    currentBreakpoint,
    isDragging,
    isResizing,
    zoomLevel,
    hasUnsavedChanges,
    isSaving,

    // Widget operations
    addWidget,
    removeWidget,
    updateWidget,
    duplicateWidget,
    toggleWidgetLock,
    toggleWidgetVisibility,

    // Layout operations
    updateLayout,
    alignWidgets,
    distributeWidgets,

    // Mode operations
    setMode,
    togglePreview,

    // Selection operations
    setSelectedWidget,
    setSelectedWidgets,
    clearSelection,

    // Grid operations
    toggleGrid,
    toggleSnapToGrid,

    // Breakpoint operations
    setBreakpoint,

    // Zoom operations
    setZoom,

    // History operations
    undo,
    redo,
    canUndo,
    canRedo,

    // Drag/resize
    setDragging,
    setResizing,
  };
}
