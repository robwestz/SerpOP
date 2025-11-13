/**
 * useReportBuilder Hook
 *
 * Comprehensive state management for the report builder interface.
 * Handles layout, widgets, drag-and-drop, and builder UI state.
 */

import { useCallback, useState, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type {
  Report,
  Widget,
  WidgetLayout,
  ReportLayout,
  ReportSettings,
  ReportFilter,
  DateRange,
  WidgetType,
} from '../types';
import { DEFAULT_WIDGET_LAYOUT, DEFAULT_REPORT_LAYOUT } from '../types';
import { useUpdateReport } from './use-reports';
import { reportAPIService } from '../services/report-api.service';

// ============================================================================
// TYPES
// ============================================================================

interface BuilderState {
  selectedWidgetId: string | null;
  isConfigPanelOpen: boolean;
  isWidgetLibraryOpen: boolean;
  isPreviewMode: boolean;
  isDirty: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  zoom: number;
}

interface HistoryState {
  past: Report[];
  present: Report | null;
  future: Report[];
}

// ============================================================================
// MAIN HOOK
// ============================================================================

export function useReportBuilder(initialReport?: Report) {
  const queryClient = useQueryClient();
  const updateReport = useUpdateReport();

  // Builder UI state
  const [builderState, setBuilderState] = useState<BuilderState>({
    selectedWidgetId: null,
    isConfigPanelOpen: false,
    isWidgetLibraryOpen: true,
    isPreviewMode: false,
    isDirty: false,
    isSaving: false,
    lastSaved: null,
    zoom: 100,
  });

  // Report state with undo/redo
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initialReport || null,
    future: [],
  });

  const report = history.present;

  // Update report when initialReport changes
  useEffect(() => {
    if (initialReport && initialReport.id !== report?.id) {
      setHistory({
        past: [],
        present: initialReport,
        future: [],
      });
      setBuilderState((prev) => ({ ...prev, isDirty: false }));
    }
  }, [initialReport, report?.id]);

  // ============================================================================
  // HISTORY MANAGEMENT
  // ============================================================================

  const addToHistory = useCallback((newReport: Report) => {
    setHistory((prev) => ({
      past: prev.present ? [...prev.past, prev.present] : prev.past,
      present: newReport,
      future: [], // Clear future on new action
    }));
    setBuilderState((prev) => ({ ...prev, isDirty: true }));
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const newPast = [...prev.past];
      const newPresent = newPast.pop()!;
      return {
        past: newPast,
        present: newPresent,
        future: prev.present ? [prev.present, ...prev.future] : prev.future,
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const newFuture = [...prev.future];
      const newPresent = newFuture.shift()!;
      return {
        past: prev.present ? [...prev.past, prev.present] : prev.past,
        present: newPresent,
        future: newFuture,
      };
    });
  }, []);

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  // ============================================================================
  // WIDGET OPERATIONS
  // ============================================================================

  const addWidget = useCallback(
    (widgetType: WidgetType, position?: { x: number; y: number }) => {
      if (!report) return;

      const newWidget: Widget = {
        id: `widget-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: widgetType,
        name: `New ${widgetType}`,
        layout: {
          ...DEFAULT_WIDGET_LAYOUT,
          x: position?.x ?? 0,
          y: position?.y ?? 0,
        },
        config: {},
        isVisible: true,
      };

      const updatedReport: Report = {
        ...report,
        widgets: [...report.widgets, newWidget],
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
      setBuilderState((prev) => ({ ...prev, selectedWidgetId: newWidget.id }));

      return newWidget;
    },
    [report, addToHistory]
  );

  const updateWidget = useCallback(
    (widgetId: string, updates: Partial<Widget>) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        widgets: report.widgets.map((w) =>
          w.id === widgetId ? { ...w, ...updates } : w
        ),
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  const deleteWidget = useCallback(
    (widgetId: string) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        widgets: report.widgets.filter((w) => w.id !== widgetId),
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);

      if (builderState.selectedWidgetId === widgetId) {
        setBuilderState((prev) => ({ ...prev, selectedWidgetId: null }));
      }
    },
    [report, addToHistory, builderState.selectedWidgetId]
  );

  const duplicateWidget = useCallback(
    (widgetId: string) => {
      if (!report) return;

      const widgetToDuplicate = report.widgets.find((w) => w.id === widgetId);
      if (!widgetToDuplicate) return;

      const newWidget: Widget = {
        ...widgetToDuplicate,
        id: `widget-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: `${widgetToDuplicate.name} (Copy)`,
        layout: {
          ...widgetToDuplicate.layout,
          x: widgetToDuplicate.layout.x + 1,
          y: widgetToDuplicate.layout.y + 1,
        },
      };

      const updatedReport: Report = {
        ...report,
        widgets: [...report.widgets, newWidget],
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
      setBuilderState((prev) => ({ ...prev, selectedWidgetId: newWidget.id }));

      return newWidget;
    },
    [report, addToHistory]
  );

  const updateWidgetLayout = useCallback(
    (widgetId: string, layout: Partial<WidgetLayout>) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        widgets: report.widgets.map((w) =>
          w.id === widgetId
            ? { ...w, layout: { ...w.layout, ...layout } }
            : w
        ),
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  const batchUpdateWidgetLayouts = useCallback(
    (updates: Array<{ widgetId: string; layout: Partial<WidgetLayout> }>) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        widgets: report.widgets.map((widget) => {
          const update = updates.find((u) => u.widgetId === widget.id);
          if (update) {
            return {
              ...widget,
              layout: { ...widget.layout, ...update.layout },
            };
          }
          return widget;
        }),
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  // ============================================================================
  // LAYOUT OPERATIONS
  // ============================================================================

  const updateReportLayout = useCallback(
    (layout: Partial<ReportLayout>) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        layout: { ...report.layout, ...layout },
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  const updateReportSettings = useCallback(
    (settings: Partial<ReportSettings>) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        settings: { ...report.settings, ...settings },
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  const updateFilters = useCallback(
    (filters: ReportFilter[]) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        filters,
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  const updateDateRange = useCallback(
    (dateRange: DateRange) => {
      if (!report) return;

      const updatedReport: Report = {
        ...report,
        dateRange,
        updatedAt: new Date().toISOString(),
      };

      addToHistory(updatedReport);
    },
    [report, addToHistory]
  );

  // ============================================================================
  // BUILDER UI STATE
  // ============================================================================

  const selectWidget = useCallback((widgetId: string | null) => {
    setBuilderState((prev) => ({
      ...prev,
      selectedWidgetId: widgetId,
      isConfigPanelOpen: widgetId !== null,
    }));
  }, []);

  const toggleConfigPanel = useCallback(() => {
    setBuilderState((prev) => ({
      ...prev,
      isConfigPanelOpen: !prev.isConfigPanelOpen,
    }));
  }, []);

  const toggleWidgetLibrary = useCallback(() => {
    setBuilderState((prev) => ({
      ...prev,
      isWidgetLibraryOpen: !prev.isWidgetLibraryOpen,
    }));
  }, []);

  const togglePreviewMode = useCallback(() => {
    setBuilderState((prev) => ({
      ...prev,
      isPreviewMode: !prev.isPreviewMode,
    }));
  }, []);

  const setZoom = useCallback((zoom: number) => {
    setBuilderState((prev) => ({
      ...prev,
      zoom: Math.max(25, Math.min(200, zoom)),
    }));
  }, []);

  // ============================================================================
  // SAVE OPERATIONS
  // ============================================================================

  const saveReport = useCallback(async () => {
    if (!report || !builderState.isDirty) return;

    setBuilderState((prev) => ({ ...prev, isSaving: true }));

    try {
      await updateReport.mutateAsync({
        reportId: report.id,
        data: {
          name: report.name,
          description: report.description,
          type: report.type,
          layout: report.layout,
          widgets: report.widgets,
          settings: report.settings,
          filters: report.filters,
          dateRange: report.dateRange,
          tags: report.tags,
          version: report.version,
        },
      });

      setBuilderState((prev) => ({
        ...prev,
        isDirty: false,
        isSaving: false,
        lastSaved: new Date(),
      }));

      return true;
    } catch (error) {
      setBuilderState((prev) => ({ ...prev, isSaving: false }));
      throw error;
    }
  }, [report, builderState.isDirty, updateReport]);

  // Auto-save functionality
  useEffect(() => {
    if (!builderState.isDirty || builderState.isSaving) return;

    const autoSaveTimer = setTimeout(() => {
      saveReport();
    }, 30000); // Auto-save after 30 seconds of inactivity

    return () => clearTimeout(autoSaveTimer);
  }, [builderState.isDirty, builderState.isSaving, saveReport]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Z: Undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }

      // Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y: Redo
      if (
        ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) ||
        ((e.ctrlKey || e.metaKey) && e.key === 'y')
      ) {
        e.preventDefault();
        redo();
      }

      // Ctrl/Cmd + S: Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveReport();
      }

      // Delete/Backspace: Delete selected widget
      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        builderState.selectedWidgetId &&
        !(e.target as HTMLElement).isContentEditable &&
        !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        deleteWidget(builderState.selectedWidgetId);
      }

      // Escape: Deselect widget
      if (e.key === 'Escape') {
        selectWidget(null);
      }
    };

    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [
    undo,
    redo,
    saveReport,
    deleteWidget,
    selectWidget,
    builderState.selectedWidgetId,
  ]);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================

  const selectedWidget = useMemo(() => {
    if (!report || !builderState.selectedWidgetId) return null;
    return report.widgets.find((w) => w.id === builderState.selectedWidgetId) || null;
  }, [report, builderState.selectedWidgetId]);

  const widgetCount = report?.widgets.length || 0;

  // ============================================================================
  // RETURN API
  // ============================================================================

  return {
    // Report state
    report,
    selectedWidget,
    widgetCount,

    // Widget operations
    addWidget,
    updateWidget,
    deleteWidget,
    duplicateWidget,
    updateWidgetLayout,
    batchUpdateWidgetLayouts,

    // Layout operations
    updateReportLayout,
    updateReportSettings,
    updateFilters,
    updateDateRange,

    // Selection
    selectWidget,
    selectedWidgetId: builderState.selectedWidgetId,

    // UI state
    isConfigPanelOpen: builderState.isConfigPanelOpen,
    isWidgetLibraryOpen: builderState.isWidgetLibraryOpen,
    isPreviewMode: builderState.isPreviewMode,
    zoom: builderState.zoom,

    // UI actions
    toggleConfigPanel,
    toggleWidgetLibrary,
    togglePreviewMode,
    setZoom,

    // History
    undo,
    redo,
    canUndo,
    canRedo,

    // Save state
    isDirty: builderState.isDirty,
    isSaving: builderState.isSaving,
    lastSaved: builderState.lastSaved,
    saveReport,
  };
}
