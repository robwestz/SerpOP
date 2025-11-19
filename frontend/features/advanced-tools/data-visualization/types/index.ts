/**
 * Advanced Data Visualization Library - Type Definitions
 * Comprehensive type system for all chart components
 */

// ============================================================================
// Base Types
// ============================================================================

export type ChartType =
  | 'heatmap'
  | 'treemap'
  | 'sankey'
  | 'network'
  | 'geomap'
  | 'funnel'
  | 'waterfall'
  | 'radar'
  | 'sparkline'
  | 'gauge';

export type ChartOrientation = 'horizontal' | 'vertical';
export type ChartVariant = 'line' | 'bar' | 'area' | 'filled' | 'outlined';
export type ColorScheme = 'default' | 'categorical' | 'sequential' | 'diverging' | 'custom';

// ============================================================================
// Chart Data Types
// ============================================================================

export interface BaseChartData {
  id: string | number;
  label?: string;
  value: number;
  metadata?: Record<string, any>;
}

export interface HeatMapCell {
  row: string | number;
  col: string | number;
  value: number;
  label?: string;
  color?: string;
}

export interface HeatMapData {
  cells: HeatMapCell[];
  rowLabels?: string[];
  colLabels?: string[];
  minValue?: number;
  maxValue?: number;
}

export interface TreeMapNode {
  id: string;
  name: string;
  value: number;
  children?: TreeMapNode[];
  color?: string;
  parent?: string;
  depth?: number;
  metadata?: Record<string, any>;
}

export interface TreeMapData {
  name: string;
  children: TreeMapNode[];
}

export interface SankeyNode {
  id: string;
  name: string;
  category?: string;
  color?: string;
  value?: number;
}

export interface SankeyLink {
  source: string | number;
  target: string | number;
  value: number;
  color?: string;
  label?: string;
}

export interface SankeyData {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export interface NetworkNode {
  id: string;
  name: string;
  group?: string | number;
  value?: number;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
  color?: string;
  size?: number;
}

export interface NetworkLink {
  source: string | NetworkNode;
  target: string | NetworkNode;
  value?: number;
  color?: string;
  label?: string;
}

export interface NetworkData {
  nodes: NetworkNode[];
  links: NetworkLink[];
}

export interface GeoFeature {
  id: string;
  name: string;
  value: number;
  coordinates?: [number, number];
  properties?: Record<string, any>;
}

export interface GeoMapData {
  features: GeoFeature[];
  topology?: any; // TopoJSON or GeoJSON
  projection?: string;
}

export interface FunnelStage {
  id: string;
  name: string;
  value: number;
  color?: string;
  dropOff?: number;
  percentage?: number;
}

export interface FunnelData {
  stages: FunnelStage[];
}

export interface WaterfallItem {
  id: string;
  name: string;
  value: number;
  type: 'start' | 'increase' | 'decrease' | 'total';
  color?: string;
  runningTotal?: number;
}

export interface WaterfallData {
  items: WaterfallItem[];
}

export interface RadarAxis {
  name: string;
  max?: number;
  min?: number;
}

export interface RadarDataPoint {
  axis: string;
  value: number;
}

export interface RadarSeries {
  name: string;
  data: RadarDataPoint[];
  color?: string;
  fill?: boolean;
}

export interface RadarData {
  axes: RadarAxis[];
  series: RadarSeries[];
}

export interface SparklineData {
  values: number[];
  labels?: string[];
  color?: string;
  variant?: 'line' | 'bar' | 'area' | 'winloss';
}

export interface GaugeData {
  value: number;
  min: number;
  max: number;
  zones?: GaugeZone[];
  label?: string;
}

export interface GaugeZone {
  min: number;
  max: number;
  color: string;
  label?: string;
}

// ============================================================================
// Configuration Types
// ============================================================================

export interface ChartDimensions {
  width: number;
  height: number;
  margin?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

export interface ChartColors {
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  text?: string;
  grid?: string;
  border?: string;
  palette?: string[];
}

export interface ChartAnimation {
  enabled: boolean;
  duration?: number;
  easing?: string;
  delay?: number;
}

export interface ChartLegend {
  enabled: boolean;
  position?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  orientation?: 'horizontal' | 'vertical';
}

export interface ChartTooltip {
  enabled: boolean;
  format?: (value: any) => string;
  className?: string;
  position?: 'fixed' | 'follow';
}

export interface ChartAxis {
  enabled: boolean;
  label?: string;
  format?: (value: any) => string;
  ticks?: number;
  tickFormat?: string;
  scale?: 'linear' | 'log' | 'sqrt' | 'time';
}

export interface ChartGrid {
  enabled: boolean;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

// ============================================================================
// Chart-Specific Configuration
// ============================================================================

export interface HeatMapConfig {
  colorScheme?: ColorScheme;
  colors?: string[];
  cellRadius?: number;
  showValues?: boolean;
  cellPadding?: number;
  variant?: 'matrix' | 'calendar';
  zoom?: boolean;
}

export interface TreeMapConfig {
  colorScheme?: ColorScheme;
  colors?: string[];
  paddingInner?: number;
  paddingOuter?: number;
  tile?: 'squarify' | 'binary' | 'slice' | 'dice';
  showLabels?: boolean;
  labelSize?: number;
  drillDown?: boolean;
}

export interface SankeyConfig {
  nodeWidth?: number;
  nodePadding?: number;
  nodeAlignment?: 'left' | 'right' | 'center' | 'justify';
  linkStyle?: 'curved' | 'straight';
  linkOpacity?: number;
  iterations?: number;
}

export interface NetworkConfig {
  forceStrength?: number;
  linkDistance?: number;
  chargeStrength?: number;
  collisionRadius?: number;
  centerForce?: number;
  nodeRadius?: number;
  linkWidth?: number;
  showLabels?: boolean;
  showArrows?: boolean;
  enableDrag?: boolean;
  enableZoom?: boolean;
  clustering?: boolean;
}

export interface GeoMapConfig {
  projection?: 'mercator' | 'albers' | 'natural' | 'orthographic';
  variant?: 'choropleth' | 'bubble' | 'point';
  colorScale?: string[];
  bubbleScale?: [number, number];
  enableZoom?: boolean;
  showBorders?: boolean;
  borderColor?: string;
  highlightOnHover?: boolean;
}

export interface FunnelConfig {
  orientation?: ChartOrientation;
  showLabels?: boolean;
  showPercentages?: boolean;
  showDropOff?: boolean;
  curved?: boolean;
  comparison?: boolean;
}

export interface WaterfallConfig {
  showConnectors?: boolean;
  showLabels?: boolean;
  showTotal?: boolean;
  colorPositive?: string;
  colorNegative?: string;
  colorTotal?: string;
  colorStart?: string;
}

export interface RadarConfig {
  levels?: number;
  maxValue?: number;
  labelFactor?: number;
  wrapWidth?: number;
  opacityArea?: number;
  dotRadius?: number;
  opacityCircles?: number;
  strokeWidth?: number;
  roundStrokes?: boolean;
}

export interface SparklineConfig {
  variant?: 'line' | 'bar' | 'area' | 'winloss';
  showPoints?: boolean;
  showArea?: boolean;
  lineWidth?: number;
  pointRadius?: number;
  color?: string;
  positiveColor?: string;
  negativeColor?: string;
}

export interface GaugeConfig {
  variant?: 'semi' | 'full' | 'arc';
  startAngle?: number;
  endAngle?: number;
  showNeedle?: boolean;
  showValue?: boolean;
  showZones?: boolean;
  needleColor?: string;
  backgroundColor?: string;
  arcWidth?: number;
}

// ============================================================================
// Interaction Types
// ============================================================================

export interface ChartInteractionHandlers<T = any> {
  onClick?: (data: T, event: React.MouseEvent) => void;
  onDoubleClick?: (data: T, event: React.MouseEvent) => void;
  onHover?: (data: T | null, event: React.MouseEvent) => void;
  onZoom?: (transform: ZoomTransform) => void;
  onPan?: (transform: PanTransform) => void;
  onBrush?: (selection: BrushSelection) => void;
  onDragStart?: (data: T, event: React.DragEvent) => void;
  onDrag?: (data: T, event: React.DragEvent) => void;
  onDragEnd?: (data: T, event: React.DragEvent) => void;
}

export interface ZoomTransform {
  k: number; // scale
  x: number; // translate x
  y: number; // translate y
}

export interface PanTransform {
  x: number;
  y: number;
}

export interface BrushSelection {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

// ============================================================================
// Export Types
// ============================================================================

export type ExportFormat = 'png' | 'svg' | 'pdf' | 'json' | 'csv';

export interface ExportOptions {
  format: ExportFormat;
  filename?: string;
  quality?: number; // For PNG/JPG (0-1)
  scale?: number; // For PNG/SVG (1-4)
  backgroundColor?: string;
  width?: number;
  height?: number;
}

export interface ExportResult {
  success: boolean;
  data?: string | Blob;
  error?: string;
}

// ============================================================================
// Theme Types
// ============================================================================

export interface ChartTheme {
  mode: 'light' | 'dark';
  colors: ChartColors;
  fonts: {
    family: string;
    sizes: {
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
    };
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
}

// ============================================================================
// Base Chart Props
// ============================================================================

export interface BaseChartProps<TData = any, TConfig = any> {
  data: TData;
  config?: TConfig;
  dimensions?: Partial<ChartDimensions>;
  colors?: ChartColors;
  animation?: ChartAnimation;
  legend?: ChartLegend;
  tooltip?: ChartTooltip;
  theme?: ChartTheme;
  className?: string;
  loading?: boolean;
  error?: string | null;
  interactions?: ChartInteractionHandlers;
  onExport?: (options: ExportOptions) => Promise<ExportResult>;
}

// ============================================================================
// Chart Builder Types
// ============================================================================

export interface ChartTemplate {
  id: string;
  name: string;
  type: ChartType;
  description?: string;
  thumbnail?: string;
  config: any;
  dataSchema: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface DataSource {
  id: string;
  name: string;
  type: 'api' | 'file' | 'static';
  url?: string;
  file?: File;
  data?: any;
  transform?: (data: any) => any;
}

export interface ChartBuilderState {
  selectedType: ChartType | null;
  dataSource: DataSource | null;
  config: any;
  preview: boolean;
  template: ChartTemplate | null;
}

// ============================================================================
// Utility Types
// ============================================================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredKeys<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

export type OptionalKeys<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
