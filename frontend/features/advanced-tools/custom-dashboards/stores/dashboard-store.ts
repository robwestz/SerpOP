/**
 * Dashboard Store
 * Zustand store for dashboard builder state management
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import {
  Dashboard,
  DashboardWidget,
  BuilderMode,
  BuilderState,
  DashboardSnapshot,
} from '../types';

// ============================================================================
// Store Interface
// ============================================================================

interface DashboardStore extends BuilderState {
  // Actions: Mode
  setMode: (mode: BuilderMode) => void;
  togglePreview: () => void;

  // Actions: Selection
  setSelectedWidget: (widgetId: string | undefined) => void;
  setSelectedWidgets: (widgetIds: string[]) => void;
  toggleWidgetSelection: (widgetId: string) => void;
  clearSelection: () => void;

  // Actions: Grid
  toggleGrid: () => void;
  toggleSnapToGrid: () => void;
  setShowGrid: (show: boolean) => void;
  setSnapToGrid: (snap: boolean) => void;

  // Actions: Breakpoint
  setBreakpoint: (breakpoint: 'desktop' | 'tablet' | 'mobile') => void;

  // Actions: Drag/Resize
  setDragging: (isDragging: boolean) => void;
  setResizing: (isResizing: boolean) => void;

  // Actions: Zoom
  setZoom: (level: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;

  // Actions: Clipboard
  copy: (widgets: DashboardWidget[]) => void;
  paste: () => DashboardWidget[] | undefined;
  cut: (widgets: DashboardWidget[]) => void;

  // Actions: History
  addToHistory: (dashboard: Dashboard) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  clearHistory: () => void;

  // Actions: Reset
  reset: () => void;
}

// ============================================================================
// Initial State
// ============================================================================

const initialHistory = {
  past: [],
  present: {
    dashboard: {} as Dashboard,
    timestamp: Date.now(),
  },
  future: [],
  maxSize: 10,
};

const initialState: BuilderState = {
  mode: 'edit',
  selectedWidgetId: undefined,
  selectedWidgets: [],
  clipboard: undefined,
  history: initialHistory,
  preview: false,
  showGrid: true,
  snapToGrid: true,
  currentBreakpoint: 'desktop',
  isDragging: false,
  isResizing: false,
  zoomLevel: 100,
};

// ============================================================================
// Store
// ============================================================================

export const useDashboardStore = create<DashboardStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // ============================================================================
        // Mode Actions
        // ============================================================================

        setMode: (mode) =>
          set(
            { mode },
            false,
            'setMode'
          ),

        togglePreview: () =>
          set(
            (state) => ({
              preview: !state.preview,
              mode: !state.preview ? 'preview' : 'edit',
            }),
            false,
            'togglePreview'
          ),

        // ============================================================================
        // Selection Actions
        // ============================================================================

        setSelectedWidget: (widgetId) =>
          set(
            {
              selectedWidgetId: widgetId,
              selectedWidgets: widgetId ? [widgetId] : [],
            },
            false,
            'setSelectedWidget'
          ),

        setSelectedWidgets: (widgetIds) =>
          set(
            {
              selectedWidgets: widgetIds,
              selectedWidgetId: widgetIds.length === 1 ? widgetIds[0] : undefined,
            },
            false,
            'setSelectedWidgets'
          ),

        toggleWidgetSelection: (widgetId) =>
          set(
            (state) => {
              const isSelected = state.selectedWidgets.includes(widgetId);
              const selectedWidgets = isSelected
                ? state.selectedWidgets.filter((id) => id !== widgetId)
                : [...state.selectedWidgets, widgetId];

              return {
                selectedWidgets,
                selectedWidgetId:
                  selectedWidgets.length === 1 ? selectedWidgets[0] : undefined,
              };
            },
            false,
            'toggleWidgetSelection'
          ),

        clearSelection: () =>
          set(
            {
              selectedWidgetId: undefined,
              selectedWidgets: [],
            },
            false,
            'clearSelection'
          ),

        // ============================================================================
        // Grid Actions
        // ============================================================================

        toggleGrid: () =>
          set(
            (state) => ({ showGrid: !state.showGrid }),
            false,
            'toggleGrid'
          ),

        toggleSnapToGrid: () =>
          set(
            (state) => ({ snapToGrid: !state.snapToGrid }),
            false,
            'toggleSnapToGrid'
          ),

        setShowGrid: (show) =>
          set({ showGrid: show }, false, 'setShowGrid'),

        setSnapToGrid: (snap) =>
          set({ snapToGrid: snap }, false, 'setSnapToGrid'),

        // ============================================================================
        // Breakpoint Actions
        // ============================================================================

        setBreakpoint: (breakpoint) =>
          set(
            { currentBreakpoint: breakpoint },
            false,
            'setBreakpoint'
          ),

        // ============================================================================
        // Drag/Resize Actions
        // ============================================================================

        setDragging: (isDragging) =>
          set({ isDragging }, false, 'setDragging'),

        setResizing: (isResizing) =>
          set({ isResizing }, false, 'setResizing'),

        // ============================================================================
        // Zoom Actions
        // ============================================================================

        setZoom: (level) => {
          const clampedLevel = Math.max(25, Math.min(200, level));
          set({ zoomLevel: clampedLevel }, false, 'setZoom');
        },

        zoomIn: () => {
          const currentZoom = get().zoomLevel;
          const newZoom = Math.min(200, currentZoom + 10);
          set({ zoomLevel: newZoom }, false, 'zoomIn');
        },

        zoomOut: () => {
          const currentZoom = get().zoomLevel;
          const newZoom = Math.max(25, currentZoom - 10);
          set({ zoomLevel: newZoom }, false, 'zoomOut');
        },

        resetZoom: () =>
          set({ zoomLevel: 100 }, false, 'resetZoom'),

        // ============================================================================
        // Clipboard Actions
        // ============================================================================

        copy: (widgets) =>
          set(
            { clipboard: widgets },
            false,
            'copy'
          ),

        paste: () => {
          const { clipboard } = get();
          return clipboard;
        },

        cut: (widgets) =>
          set(
            { clipboard: widgets },
            false,
            'cut'
          ),

        // ============================================================================
        // History Actions
        // ============================================================================

        addToHistory: (dashboard) =>
          set(
            (state) => {
              const { history } = state;
              const { past, present, maxSize } = history;

              // Create new snapshot
              const newSnapshot: DashboardSnapshot = {
                dashboard,
                timestamp: Date.now(),
              };

              // Add current present to past
              const newPast = [...past, present].slice(-maxSize);

              return {
                history: {
                  ...history,
                  past: newPast,
                  present: newSnapshot,
                  future: [], // Clear future when new action is added
                },
              };
            },
            false,
            'addToHistory'
          ),

        undo: () =>
          set(
            (state) => {
              const { history } = state;
              const { past, present, future } = history;

              if (past.length === 0) return state;

              // Get the previous snapshot
              const previous = past[past.length - 1];
              const newPast = past.slice(0, -1);

              return {
                history: {
                  ...history,
                  past: newPast,
                  present: previous,
                  future: [present, ...future],
                },
              };
            },
            false,
            'undo'
          ),

        redo: () =>
          set(
            (state) => {
              const { history } = state;
              const { past, present, future } = history;

              if (future.length === 0) return state;

              // Get the next snapshot
              const next = future[0];
              const newFuture = future.slice(1);

              return {
                history: {
                  ...history,
                  past: [...past, present],
                  present: next,
                  future: newFuture,
                },
              };
            },
            false,
            'redo'
          ),

        canUndo: get()?.history?.past?.length > 0,
        canRedo: get()?.history?.future?.length > 0,

        clearHistory: () =>
          set(
            {
              history: initialHistory,
            },
            false,
            'clearHistory'
          ),

        // ============================================================================
        // Reset Action
        // ============================================================================

        reset: () =>
          set(
            initialState,
            false,
            'reset'
          ),
      }),
      {
        name: 'dashboard-builder-store',
        partialize: (state) => ({
          // Only persist certain fields
          showGrid: state.showGrid,
          snapToGrid: state.snapToGrid,
          zoomLevel: state.zoomLevel,
        }),
      }
    ),
    {
      name: 'Dashboard Builder Store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
);

// ============================================================================
// Selectors
// ============================================================================

export const selectMode = (state: DashboardStore) => state.mode;
export const selectSelectedWidget = (state: DashboardStore) =>
  state.selectedWidgetId;
export const selectSelectedWidgets = (state: DashboardStore) =>
  state.selectedWidgets;
export const selectPreview = (state: DashboardStore) => state.preview;
export const selectShowGrid = (state: DashboardStore) => state.showGrid;
export const selectSnapToGrid = (state: DashboardStore) => state.snapToGrid;
export const selectBreakpoint = (state: DashboardStore) =>
  state.currentBreakpoint;
export const selectZoomLevel = (state: DashboardStore) => state.zoomLevel;
export const selectCanUndo = (state: DashboardStore) => state.canUndo;
export const selectCanRedo = (state: DashboardStore) => state.canRedo;
export const selectIsDragging = (state: DashboardStore) => state.isDragging;
export const selectIsResizing = (state: DashboardStore) => state.isResizing;
