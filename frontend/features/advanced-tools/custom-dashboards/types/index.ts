/**
 * Custom Dashboard Builder Types
 * Comprehensive type definitions for dashboard builder with drag-and-drop
 */

import { ReactNode } from 'react';

// ============================================================================
// Dashboard Types
// ============================================================================

export interface Dashboard {
  id: string;
  name: string;
  description?: string;
  userId: string;
  projectId?: string;
  layout: DashboardLayout;
  widgets: DashboardWidget[];
  theme: DashboardTheme;
  settings: DashboardSettings;
  isPublic: boolean;
  isTemplate: boolean;
  shareToken?: string;
  permissions: DashboardPermission[];
  metadata: DashboardMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardLayout {
  id: string;
  type: 'grid' | 'freeform' | 'responsive';
  columns: number;
  rowHeight: number;
  breakpoints: LayoutBreakpoints;
  compactType?: 'vertical' | 'horizontal' | null;
  margin: [number, number];
  padding: [number, number];
  isDraggable: boolean;
  isResizable: boolean;
  autoSize: boolean;
}

export interface LayoutBreakpoints {
  desktop: BreakpointLayout;
  tablet: BreakpointLayout;
  mobile: BreakpointLayout;
}

export interface BreakpointLayout {
  breakpoint: number;
  cols: number;
  rowHeight: number;
  layouts: GridLayoutItem[];
}

export interface GridLayoutItem {
  i: string; // Widget ID
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  static?: boolean;
  isDraggable?: boolean;
  isResizable?: boolean;
}

export interface DashboardSettings {
  autoSave: boolean;
  autoRefresh: boolean;
  refreshInterval: number; // in seconds
  showGrid: boolean;
  snapToGrid: boolean;
  allowOverlap: boolean;
  preventCollision: boolean;
  timezone: string;
  dateFormat: string;
  numberFormat: string;
}

export interface DashboardMetadata {
  totalWidgets: number;
  lastEditedBy?: string;
  version: number;
  tags: string[];
  category?: DashboardCategory;
  views: number;
  favorites: number;
}

export interface DashboardPermission {
  userId: string;
  role: 'owner' | 'editor' | 'viewer';
  canShare: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export type DashboardCategory =
  | 'seo'
  | 'analytics'
  | 'marketing'
  | 'executive'
  | 'custom'
  | 'template';

// ============================================================================
// Widget Types (40+ Widget Types)
// ============================================================================

export interface DashboardWidget {
  id: string;
  type: WidgetType;
  title: string;
  description?: string;
  dataSource: DataSource;
  config: WidgetConfig;
  style: WidgetStyle;
  position: GridLayoutItem;
  refreshInterval?: number;
  isLocked: boolean;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WidgetType =
  // Metrics
  | 'metric-single'
  | 'metric-kpi'
  | 'metric-stat'
  | 'metric-comparison'
  | 'metric-sparkline'
  // Charts
  | 'chart-line'
  | 'chart-bar'
  | 'chart-pie'
  | 'chart-donut'
  | 'chart-area'
  | 'chart-scatter'
  | 'chart-gauge'
  | 'chart-radar'
  | 'chart-heatmap'
  | 'chart-treemap'
  // Tables
  | 'table-data'
  | 'table-leaderboard'
  | 'table-comparison'
  | 'table-pivot'
  // Text
  | 'text-heading'
  | 'text-paragraph'
  | 'text-markdown'
  | 'text-html'
  // SEO
  | 'seo-keywords'
  | 'seo-rankings'
  | 'seo-backlinks'
  | 'seo-traffic'
  | 'seo-opportunities'
  | 'seo-audit-score'
  // Analytics
  | 'analytics-traffic'
  | 'analytics-conversions'
  | 'analytics-funnel'
  | 'analytics-cohort'
  | 'analytics-retention'
  // Social
  | 'social-twitter'
  | 'social-metrics'
  | 'social-engagement'
  // Custom
  | 'custom-embed'
  | 'custom-image'
  | 'custom-video'
  | 'custom-iframe'
  | 'custom-api';

export interface WidgetConfig {
  metrics?: string[];
  dimensions?: string[];
  filters?: WidgetFilter[];
  sorting?: WidgetSort[];
  groupBy?: string[];
  calculations?: WidgetCalculation[];
  displayOptions: WidgetDisplayOptions;
  interactions?: WidgetInteraction[];
}

export interface DataSource {
  type: DataSourceType;
  endpoint?: string;
  query?: string;
  parameters?: Record<string, any>;
  transform?: DataTransform;
  cache?: boolean;
  cacheDuration?: number;
}

export type DataSourceType =
  | 'api'
  | 'graphql'
  | 'database'
  | 'static'
  | 'calculated'
  | 'integration';

export interface DataTransform {
  operations: TransformOperation[];
}

export interface TransformOperation {
  type: 'filter' | 'map' | 'reduce' | 'sort' | 'aggregate';
  config: Record<string, any>;
}

export interface WidgetFilter {
  field: string;
  operator: FilterOperator;
  value: any;
  condition?: 'and' | 'or';
}

export type FilterOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'
  | 'between'
  | 'in'
  | 'notIn';

export interface WidgetSort {
  field: string;
  direction: 'asc' | 'desc';
}

export interface WidgetCalculation {
  type: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'custom';
  field: string;
  formula?: string;
  label?: string;
}

export interface WidgetDisplayOptions {
  showTitle: boolean;
  showLegend: boolean;
  showTooltip: boolean;
  showLabels: boolean;
  showGrid: boolean;
  showAxes: boolean;
  orientation?: 'horizontal' | 'vertical';
  stacked?: boolean;
  animated?: boolean;
  responsive?: boolean;
  limit?: number;
  format?: string;
}

export interface WidgetInteraction {
  type: 'click' | 'hover' | 'select' | 'drill-down';
  action: InteractionAction;
}

export interface InteractionAction {
  type: 'navigate' | 'filter' | 'highlight' | 'custom';
  config: Record<string, any>;
}

export interface WidgetStyle {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  padding?: number;
  margin?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  color?: string;
  shadow?: string;
  opacity?: number;
  customCSS?: string;
}

// ============================================================================
// Theme Types
// ============================================================================

export interface DashboardTheme {
  id: string;
  name: string;
  colors: ThemeColors;
  typography: ThemeTypography;
  spacing: ThemeSpacing;
  effects: ThemeEffects;
}

export interface ThemeColors {
  primary: string;
  secondary: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  chartColors: string[];
}

export interface ThemeTypography {
  fontFamily: string;
  fontSize: {
    xs: string;
    sm: string;
    base: string;
    lg: string;
    xl: string;
    '2xl': string;
    '3xl': string;
  };
  fontWeight: {
    normal: number;
    medium: number;
    semibold: number;
    bold: number;
  };
  lineHeight: {
    tight: number;
    normal: number;
    relaxed: number;
  };
}

export interface ThemeSpacing {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  '2xl': number;
}

export interface ThemeEffects {
  shadow: {
    sm: string;
    md: string;
    lg: string;
  };
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
  };
  transition: {
    fast: string;
    normal: string;
    slow: string;
  };
}

// ============================================================================
// Template Types
// ============================================================================

export interface DashboardTemplate {
  id: string;
  name: string;
  description: string;
  category: DashboardCategory;
  thumbnail: string;
  preview: string[];
  layout: DashboardLayout;
  widgets: Partial<DashboardWidget>[];
  theme: DashboardTheme;
  tags: string[];
  featured: boolean;
  popularity: number;
  rating: number;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface TemplateCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  templates: DashboardTemplate[];
}

// ============================================================================
// Widget Library Types
// ============================================================================

export interface WidgetDefinition {
  type: WidgetType;
  name: string;
  description: string;
  category: WidgetCategory;
  icon: ReactNode | string;
  preview?: string;
  defaultConfig: Partial<WidgetConfig>;
  defaultStyle: Partial<WidgetStyle>;
  defaultSize: {
    w: number;
    h: number;
    minW?: number;
    minH?: number;
  };
  requiredDataFields?: string[];
  supportedDataSources?: DataSourceType[];
  customizable: boolean;
}

export type WidgetCategory =
  | 'metrics'
  | 'charts'
  | 'tables'
  | 'text'
  | 'seo'
  | 'analytics'
  | 'social'
  | 'custom';

export interface WidgetCategoryGroup {
  category: WidgetCategory;
  name: string;
  description: string;
  icon: string;
  widgets: WidgetDefinition[];
}

// ============================================================================
// Builder State Types
// ============================================================================

export interface BuilderState {
  mode: BuilderMode;
  selectedWidgetId?: string;
  selectedWidgets: string[];
  clipboard?: DashboardWidget[];
  history: HistoryState;
  preview: boolean;
  showGrid: boolean;
  snapToGrid: boolean;
  currentBreakpoint: 'desktop' | 'tablet' | 'mobile';
  isDragging: boolean;
  isResizing: boolean;
  zoomLevel: number;
}

export type BuilderMode = 'edit' | 'preview' | 'present';

export interface HistoryState {
  past: DashboardSnapshot[];
  present: DashboardSnapshot;
  future: DashboardSnapshot[];
  maxSize: number;
}

export interface DashboardSnapshot {
  dashboard: Dashboard;
  timestamp: number;
  description?: string;
}

// ============================================================================
// API Types
// ============================================================================

export interface DashboardCreateInput {
  name: string;
  description?: string;
  projectId?: string;
  layout?: Partial<DashboardLayout>;
  theme?: Partial<DashboardTheme>;
  settings?: Partial<DashboardSettings>;
  isPublic?: boolean;
  isTemplate?: boolean;
}

export interface DashboardUpdateInput {
  name?: string;
  description?: string;
  layout?: Partial<DashboardLayout>;
  widgets?: DashboardWidget[];
  theme?: Partial<DashboardTheme>;
  settings?: Partial<DashboardSettings>;
  isPublic?: boolean;
  permissions?: DashboardPermission[];
}

export interface WidgetCreateInput {
  type: WidgetType;
  title: string;
  description?: string;
  dataSource: DataSource;
  config?: Partial<WidgetConfig>;
  style?: Partial<WidgetStyle>;
  position: GridLayoutItem;
}

export interface WidgetUpdateInput {
  title?: string;
  description?: string;
  dataSource?: Partial<DataSource>;
  config?: Partial<WidgetConfig>;
  style?: Partial<WidgetStyle>;
  position?: Partial<GridLayoutItem>;
  isLocked?: boolean;
  isVisible?: boolean;
}

export interface ShareDashboardInput {
  dashboardId: string;
  isPublic: boolean;
  permissions?: Partial<DashboardPermission>[];
  expiresAt?: string;
}

export interface ExportDashboardInput {
  dashboardId: string;
  format: ExportFormat;
  includeData: boolean;
  dateRange?: {
    start: string;
    end: string;
  };
}

export type ExportFormat = 'pdf' | 'png' | 'json' | 'csv';

// ============================================================================
// Response Types
// ============================================================================

export interface DashboardResponse {
  dashboard: Dashboard;
  message?: string;
}

export interface DashboardListResponse {
  dashboards: Dashboard[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TemplateListResponse {
  templates: DashboardTemplate[];
  total: number;
  categories: TemplateCategory[];
}

export interface ShareLinkResponse {
  shareToken: string;
  shareUrl: string;
  embedCode: string;
}

export interface ExportResponse {
  url: string;
  filename: string;
  expiresAt: string;
}

// ============================================================================
// Error Types
// ============================================================================

export interface DashboardError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// ============================================================================
// Event Types
// ============================================================================

export interface DashboardEvent {
  type: DashboardEventType;
  payload: any;
  timestamp: number;
}

export type DashboardEventType =
  | 'widget-added'
  | 'widget-removed'
  | 'widget-updated'
  | 'widget-moved'
  | 'widget-resized'
  | 'layout-changed'
  | 'theme-changed'
  | 'dashboard-saved'
  | 'dashboard-exported'
  | 'dashboard-shared';
