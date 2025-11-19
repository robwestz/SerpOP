/**
 * Custom Dashboards Feature
 * Comprehensive dashboard builder with drag-and-drop functionality
 *
 * Exports:
 * - Components: Main dashboard components
 * - Widgets: Pre-built widget components
 * - Hooks: Custom React hooks
 * - Types: TypeScript type definitions
 * - Services: API service layer
 * - Store: Zustand state management
 */

// Components
export { DashboardBuilder } from './components/DashboardBuilder';
export { WidgetLibrary } from './components/WidgetLibrary';
export { WidgetConfigurator } from './components/WidgetConfigurator';
export { DashboardTemplates } from './components/DashboardTemplates';
export { DashboardSharing } from './components/DashboardSharing';
export { DragDropEditor } from './components/DragDropEditor';

// Widgets
export {
  MetricWidget,
  ChartWidget,
  TableWidget,
  TextWidget,
} from './widgets';

// Hooks
export {
  useDashboards,
  useDashboard,
  useDashboardByToken,
  useRecentDashboards,
  useFavoriteDashboards,
  useDashboardAnalytics,
  useCreateDashboard,
  useUpdateDashboard,
  useDeleteDashboard,
  useDuplicateDashboard,
  useSaveDashboardLayout,
  useToggleFavorite,
  useExportDashboard,
  useImportDashboard,
  useTrackDashboardView,
} from './hooks/use-dashboards';

export {
  useWidgets,
  useWidget,
  useWidgetData,
  useCreateWidget,
  useUpdateWidget,
  useDeleteWidget,
  useDuplicateWidget,
  useUpdateWidgetPositions,
  useRefreshWidgetData,
  useExportWidgetToCSV,
} from './hooks/use-widgets';

export { useDashboardBuilder } from './hooks/use-dashboard-builder';

// Types
export type {
  Dashboard,
  DashboardWidget,
  DashboardLayout,
  DashboardTemplate,
  WidgetType,
  WidgetCategory,
  WidgetDefinition,
  GridLayoutItem,
  BuilderMode,
  DashboardCreateInput,
  DashboardUpdateInput,
  WidgetCreateInput,
  WidgetUpdateInput,
  ShareDashboardInput,
  ExportDashboardInput,
  ExportFormat,
} from './types';

// Services
export { dashboardAPI } from './services/dashboard-api.service';

// Store
export {
  useDashboardStore,
  selectMode,
  selectSelectedWidget,
  selectSelectedWidgets,
  selectPreview,
  selectShowGrid,
  selectSnapToGrid,
  selectBreakpoint,
  selectZoomLevel,
  selectCanUndo,
  selectCanRedo,
  selectIsDragging,
  selectIsResizing,
} from './stores/dashboard-store';
