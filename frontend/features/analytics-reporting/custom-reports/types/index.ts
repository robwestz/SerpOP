/**
 * Custom Report Builder - Comprehensive Type Definitions
 *
 * Defines all types for the report builder system including:
 * - Report types and configurations
 * - Widget types and configurations
 * - Filter and data source types
 * - Template and scheduling types
 * - Layout and styling types
 */

// ============================================================================
// ENUMS AND CONSTANTS
// ============================================================================

export enum ReportType {
  SEO_OVERVIEW = 'seo_overview',
  KEYWORD_PERFORMANCE = 'keyword_performance',
  BACKLINK_ANALYSIS = 'backlink_analysis',
  TECHNICAL_AUDIT = 'technical_audit',
  COMPETITOR_ANALYSIS = 'competitor_analysis',
  RANK_TRACKING = 'rank_tracking',
  CONTENT_PERFORMANCE = 'content_performance',
  TRAFFIC_ANALYSIS = 'traffic_analysis',
  CONVERSION_REPORT = 'conversion_report',
  CUSTOM = 'custom',
}

export enum WidgetType {
  // Metric Widgets
  SINGLE_METRIC = 'single_metric',
  METRIC_CARD = 'metric_card',
  METRIC_COMPARISON = 'metric_comparison',
  METRIC_TREND = 'metric_trend',
  KPI_GRID = 'kpi_grid',

  // Chart Widgets
  LINE_CHART = 'line_chart',
  BAR_CHART = 'bar_chart',
  AREA_CHART = 'area_chart',
  PIE_CHART = 'pie_chart',
  DONUT_CHART = 'donut_chart',
  SCATTER_CHART = 'scatter_chart',
  HEATMAP = 'heatmap',
  FUNNEL_CHART = 'funnel_chart',
  RADAR_CHART = 'radar_chart',

  // Table Widgets
  DATA_TABLE = 'data_table',
  COMPARISON_TABLE = 'comparison_table',
  RANKING_TABLE = 'ranking_table',
  PIVOT_TABLE = 'pivot_table',

  // Text and Media Widgets
  TEXT_BLOCK = 'text_block',
  HEADING = 'heading',
  IMAGE = 'image',
  DIVIDER = 'divider',
  SPACER = 'spacer',

  // Advanced Widgets
  GAUGE = 'gauge',
  PROGRESS_BAR = 'progress_bar',
  TIMELINE = 'timeline',
  MAP = 'map',
  CUSTOM = 'custom',
}

export enum DataSourceType {
  KEYWORDS = 'keywords',
  RANKINGS = 'rankings',
  BACKLINKS = 'backlinks',
  TRAFFIC = 'traffic',
  CONVERSIONS = 'conversions',
  TECHNICAL_AUDIT = 'technical_audit',
  CONTENT = 'content',
  COMPETITORS = 'competitors',
  GOOGLE_SEARCH_CONSOLE = 'google_search_console',
  GOOGLE_ANALYTICS = 'google_analytics',
  CUSTOM_API = 'custom_api',
}

export enum FilterOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  CONTAINS = 'contains',
  NOT_CONTAINS = 'not_contains',
  STARTS_WITH = 'starts_with',
  ENDS_WITH = 'ends_with',
  GREATER_THAN = 'greater_than',
  GREATER_THAN_OR_EQUAL = 'greater_than_or_equal',
  LESS_THAN = 'less_than',
  LESS_THAN_OR_EQUAL = 'less_than_or_equal',
  IN = 'in',
  NOT_IN = 'not_in',
  IS_NULL = 'is_null',
  IS_NOT_NULL = 'is_not_null',
  BETWEEN = 'between',
}

export enum DateRangeType {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  LAST_7_DAYS = 'last_7_days',
  LAST_30_DAYS = 'last_30_days',
  LAST_90_DAYS = 'last_90_days',
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  THIS_QUARTER = 'this_quarter',
  LAST_QUARTER = 'last_quarter',
  THIS_YEAR = 'this_year',
  LAST_YEAR = 'last_year',
  CUSTOM = 'custom',
  ALL_TIME = 'all_time',
}

export enum ChartTypeOption {
  LINE = 'line',
  BAR = 'bar',
  AREA = 'area',
  PIE = 'pie',
  DONUT = 'donut',
  SCATTER = 'scatter',
  BUBBLE = 'bubble',
  RADAR = 'radar',
  POLAR = 'polar',
  TREEMAP = 'treemap',
  SANKEY = 'sankey',
  FUNNEL = 'funnel',
}

export enum AggregationType {
  SUM = 'sum',
  AVG = 'avg',
  MIN = 'min',
  MAX = 'max',
  COUNT = 'count',
  COUNT_DISTINCT = 'count_distinct',
  MEDIAN = 'median',
  PERCENTILE = 'percentile',
}

export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc',
}

export enum WidgetPosition {
  FIXED = 'fixed',
  RELATIVE = 'relative',
  ABSOLUTE = 'absolute',
}

// ============================================================================
// CORE TYPES
// ============================================================================

export interface Report {
  id: string;
  name: string;
  description?: string;
  type: ReportType;
  projectId: string;
  templateId?: string;
  layout: ReportLayout;
  widgets: Widget[];
  settings: ReportSettings;
  filters: ReportFilter[];
  dateRange: DateRange;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isTemplate: boolean;
  isPublic: boolean;
  tags: string[];
  version: number;
}

export interface ReportLayout {
  type: 'grid' | 'flex' | 'custom';
  columns: number;
  rowHeight: number;
  gap: number;
  padding: number;
  backgroundColor?: string;
  backgroundImage?: string;
}

export interface ReportSettings {
  name: string;
  description?: string;
  logo?: string;
  logoPosition?: 'left' | 'center' | 'right';
  headerText?: string;
  footerText?: string;
  showPageNumbers?: boolean;
  pageOrientation?: 'portrait' | 'landscape';
  pageSize?: 'a4' | 'letter' | 'legal' | 'tabloid';
  theme?: ReportTheme;
  customCSS?: string;
  metadata?: Record<string, any>;
}

export interface ReportTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: number;
  borderRadius: number;
  shadows: boolean;
}

// ============================================================================
// WIDGET TYPES
// ============================================================================

export interface Widget {
  id: string;
  type: WidgetType;
  name: string;
  description?: string;
  layout: WidgetLayout;
  config: WidgetConfig;
  dataSource?: WidgetDataSource;
  filters?: WidgetFilter[];
  styling?: WidgetStyling;
  conditions?: WidgetCondition[];
  refreshInterval?: number; // in seconds
  isVisible?: boolean;
}

export interface WidgetLayout {
  x: number;
  y: number;
  w: number; // width in grid units
  h: number; // height in grid units
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  isDraggable?: boolean;
  isResizable?: boolean;
  position?: WidgetPosition;
  zIndex?: number;
}

export interface WidgetConfig {
  // Generic config
  title?: string;
  subtitle?: string;
  showTitle?: boolean;
  showBorder?: boolean;
  showLegend?: boolean;

  // Metric config
  metric?: string;
  metricLabel?: string;
  metricFormat?: string;
  comparison?: {
    enabled: boolean;
    period: DateRangeType;
    showChange: boolean;
    showPercentage: boolean;
  };

  // Chart config
  chartType?: ChartTypeOption;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  series?: SeriesConfig[];
  colors?: string[];
  showDataLabels?: boolean;
  showGridLines?: boolean;

  // Table config
  columns?: TableColumn[];
  rowsPerPage?: number;
  sortable?: boolean;
  filterable?: boolean;
  searchable?: boolean;
  exportable?: boolean;

  // Text config
  content?: string;
  markdown?: boolean;
  alignment?: 'left' | 'center' | 'right' | 'justify';

  // Advanced config
  customOptions?: Record<string, any>;
}

export interface AxisConfig {
  label?: string;
  field: string;
  format?: string;
  scale?: 'linear' | 'logarithmic' | 'time' | 'category';
  min?: number;
  max?: number;
  showGrid?: boolean;
}

export interface SeriesConfig {
  name: string;
  field: string;
  type?: ChartTypeOption;
  color?: string;
  aggregation?: AggregationType;
  yAxisId?: string;
}

export interface TableColumn {
  id: string;
  label: string;
  field: string;
  width?: number;
  sortable?: boolean;
  filterable?: boolean;
  format?: string;
  aggregation?: AggregationType;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: any) => React.ReactNode;
}

export interface WidgetDataSource {
  type: DataSourceType;
  endpoint?: string;
  query?: string;
  parameters?: Record<string, any>;
  transform?: string; // JavaScript function as string
  cache?: {
    enabled: boolean;
    ttl: number; // in seconds
  };
}

export interface WidgetFilter {
  field: string;
  operator: FilterOperator;
  value: any;
  label?: string;
  isUserEditable?: boolean;
}

export interface WidgetStyling {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  padding?: number;
  margin?: number;
  shadow?: string;
  opacity?: number;
  customCSS?: string;
}

export interface WidgetCondition {
  field: string;
  operator: FilterOperator;
  value: any;
  action: 'show' | 'hide' | 'highlight' | 'alert';
  style?: WidgetStyling;
}

// ============================================================================
// FILTER TYPES
// ============================================================================

export interface ReportFilter {
  id: string;
  field: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'range';
  operator: FilterOperator;
  value: any;
  options?: FilterOption[];
  required?: boolean;
  visible?: boolean;
  applyToWidgets?: string[]; // widget IDs, empty = all widgets
}

export interface FilterOption {
  label: string;
  value: any;
}

export interface DateRange {
  type: DateRangeType;
  startDate?: string;
  endDate?: string;
  timezone?: string;
}

// ============================================================================
// TEMPLATE TYPES
// ============================================================================

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  type: ReportType;
  thumbnail?: string;
  preview?: string;
  layout: ReportLayout;
  widgets: Widget[];
  settings: ReportSettings;
  filters: ReportFilter[];
  tags: string[];
  rating?: number;
  usageCount?: number;
  isPublic: boolean;
  isPremium: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export enum TemplateCategory {
  SEO = 'seo',
  ANALYTICS = 'analytics',
  MARKETING = 'marketing',
  EXECUTIVE = 'executive',
  TECHNICAL = 'technical',
  COMPETITIVE = 'competitive',
  CUSTOM = 'custom',
}

// ============================================================================
// DATA TYPES
// ============================================================================

export interface WidgetData {
  widgetId: string;
  data: any[];
  metadata?: {
    totalRecords: number;
    page: number;
    pageSize: number;
    aggregations?: Record<string, any>;
  };
  error?: string;
  loading?: boolean;
  lastUpdated?: string;
}

export interface ReportData {
  reportId: string;
  widgets: WidgetData[];
  generatedAt: string;
  parameters: Record<string, any>;
}

// ============================================================================
// API TYPES
// ============================================================================

export interface CreateReportRequest {
  name: string;
  description?: string;
  type: ReportType;
  projectId: string;
  templateId?: string;
  layout?: Partial<ReportLayout>;
  widgets?: Widget[];
  settings?: Partial<ReportSettings>;
  filters?: ReportFilter[];
  dateRange?: DateRange;
  tags?: string[];
}

export interface UpdateReportRequest {
  name?: string;
  description?: string;
  type?: ReportType;
  layout?: Partial<ReportLayout>;
  widgets?: Widget[];
  settings?: Partial<ReportSettings>;
  filters?: ReportFilter[];
  dateRange?: DateRange;
  tags?: string[];
  version?: number; // for optimistic concurrency
}

export interface ListReportsRequest {
  projectId?: string;
  type?: ReportType;
  tags?: string[];
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortDirection?: SortDirection;
  includeTemplates?: boolean;
}

export interface ListReportsResponse {
  reports: Report[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ExecuteReportRequest {
  reportId: string;
  dateRange?: DateRange;
  filters?: Record<string, any>;
  format?: 'json' | 'pdf' | 'csv' | 'excel';
  options?: {
    includeCharts?: boolean;
    includeRawData?: boolean;
    compress?: boolean;
  };
}

export interface ExecuteReportResponse {
  reportId: string;
  data: ReportData;
  exportUrl?: string;
  generatedAt: string;
}

// ============================================================================
// DRAG AND DROP TYPES
// ============================================================================

export interface DragItem {
  id: string;
  type: 'widget' | 'layout-element';
  widgetType?: WidgetType;
  data?: any;
}

export interface DropResult {
  dropEffect: 'move' | 'copy';
  targetId?: string;
}

// ============================================================================
// VALIDATION TYPES
// ============================================================================

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ReportValidation {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type WidgetTypeMap = {
  [K in WidgetType]: Widget;
};

export type DataSourceTypeMap = {
  [K in DataSourceType]: WidgetDataSource;
};

// ============================================================================
// EXPORT HELPERS
// ============================================================================

export const DEFAULT_REPORT_LAYOUT: ReportLayout = {
  type: 'grid',
  columns: 12,
  rowHeight: 40,
  gap: 16,
  padding: 24,
};

export const DEFAULT_REPORT_SETTINGS: ReportSettings = {
  name: 'Untitled Report',
  showPageNumbers: true,
  pageOrientation: 'portrait',
  pageSize: 'a4',
  theme: {
    primaryColor: '#3b82f6',
    secondaryColor: '#8b5cf6',
    accentColor: '#10b981',
    backgroundColor: '#ffffff',
    textColor: '#1f2937',
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    borderRadius: 8,
    shadows: true,
  },
};

export const DEFAULT_WIDGET_LAYOUT: WidgetLayout = {
  x: 0,
  y: 0,
  w: 4,
  h: 4,
  minW: 2,
  minH: 2,
  isDraggable: true,
  isResizable: true,
};

export const WIDGET_CATEGORIES = {
  metrics: [
    WidgetType.SINGLE_METRIC,
    WidgetType.METRIC_CARD,
    WidgetType.METRIC_COMPARISON,
    WidgetType.METRIC_TREND,
    WidgetType.KPI_GRID,
  ],
  charts: [
    WidgetType.LINE_CHART,
    WidgetType.BAR_CHART,
    WidgetType.AREA_CHART,
    WidgetType.PIE_CHART,
    WidgetType.DONUT_CHART,
    WidgetType.SCATTER_CHART,
    WidgetType.HEATMAP,
    WidgetType.FUNNEL_CHART,
    WidgetType.RADAR_CHART,
  ],
  tables: [
    WidgetType.DATA_TABLE,
    WidgetType.COMPARISON_TABLE,
    WidgetType.RANKING_TABLE,
    WidgetType.PIVOT_TABLE,
  ],
  text: [
    WidgetType.TEXT_BLOCK,
    WidgetType.HEADING,
    WidgetType.IMAGE,
    WidgetType.DIVIDER,
    WidgetType.SPACER,
  ],
  advanced: [
    WidgetType.GAUGE,
    WidgetType.PROGRESS_BAR,
    WidgetType.TIMELINE,
    WidgetType.MAP,
    WidgetType.CUSTOM,
  ],
};
