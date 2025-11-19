/**
 * Advanced Data Visualization Library
 * Comprehensive D3-based chart components for the SEO Intelligence Platform
 */

// Export all chart components
export { HeatMap } from './components/HeatMap';
export { TreeMap } from './components/TreeMap';
export { SankeyDiagram } from './components/SankeyDiagram';
export { NetworkGraph } from './components/NetworkGraph';
export { GeoMap } from './components/GeoMap';
export { FunnelChart } from './components/FunnelChart';
export { WaterfallChart } from './components/WaterfallChart';
export { RadarChart } from './components/RadarChart';
export { SparklineChart } from './components/SparklineChart';
export { GaugeChart } from './components/GaugeChart';
export { CustomChartBuilder } from './components/CustomChartBuilder';

// Export all types
export type {
  // Base types
  ChartType,
  ChartOrientation,
  ChartVariant,
  ColorScheme,
  BaseChartData,

  // Data types
  HeatMapCell,
  HeatMapData,
  TreeMapNode,
  TreeMapData,
  SankeyNode,
  SankeyLink,
  SankeyData,
  NetworkNode,
  NetworkLink,
  NetworkData,
  GeoFeature,
  GeoMapData,
  FunnelStage,
  FunnelData,
  WaterfallItem,
  WaterfallData,
  RadarAxis,
  RadarDataPoint,
  RadarSeries,
  RadarData,
  SparklineData,
  GaugeData,
  GaugeZone,

  // Configuration types
  ChartDimensions,
  ChartColors,
  ChartAnimation,
  ChartLegend,
  ChartTooltip,
  ChartAxis,
  ChartGrid,
  HeatMapConfig,
  TreeMapConfig,
  SankeyConfig,
  NetworkConfig,
  GeoMapConfig,
  FunnelConfig,
  WaterfallConfig,
  RadarConfig,
  SparklineConfig,
  GaugeConfig,

  // Interaction types
  ChartInteractionHandlers,
  ZoomTransform,
  PanTransform,
  BrushSelection,

  // Export types
  ExportFormat,
  ExportOptions,
  ExportResult,

  // Theme types
  ChartTheme,

  // Base props
  BaseChartProps,

  // Chart builder types
  ChartTemplate,
  DataSource,
  ChartBuilderState,
} from './types';

// Export utilities
export {
  // Chart helpers
  getChartDimensions,
  getInnerDimensions,
  calculateAspectRatio,
  maintainAspectRatio,
  createLinearScale,
  createBandScale,
  createTimeScale,
  createLogScale,
  createColorScale,
  formatNumber,
  formatCompact,
  formatPercent,
  formatCurrency,
  formatDate,
  formatDuration,
  getDataExtent,
  getDataDomain,
  groupBy,
  aggregateData,
  getTransition,
  getEasingFunction,
  exportToSVG,
  exportToPNG,
  downloadFile,
  generateAriaLabel,
  addKeyboardNavigation,
  getThemeColors,
  getContrastColor,
  positionTooltip,
} from './utils/chart-helpers';

export {
  // Color utilities
  COLOR_SCHEMES,
  generateColorPalette,
  interpolateColors,
  generateGradient,
  generateHeatmapColors,
  lightenColor,
  darkenColor,
  adjustOpacity,
  saturateColor,
  desaturateColor,
  getColorLuminance,
  isColorDark,
  getContrastRatio,
  meetsWCAGContrast,
  mapValueToColor,
  createColorScale,
  SEMANTIC_COLORS,
  getSemanticColor,
  getValueColor,
  hexToRgb,
  rgbToHex,
  colorToRgba,
  getAccessibleColorPair,
  ensureColorContrast,
} from './utils/color-utils';

export {
  // Data transformation utilities
  transformToTreeMap,
  buildHierarchy,
  transformToSankey,
  normalizeSankeyData,
  transformToNetwork,
  calculateNetworkMetrics,
  transformToFunnel,
  calculateFunnelConversion,
  transformToWaterfall,
  transformToRadar,
  aggregateTimeSeries,
  normalizeData,
  smoothData,
  binData,
} from './utils/data-transforms';
