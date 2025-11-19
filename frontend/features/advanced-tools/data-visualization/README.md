# Advanced Data Visualization Library

A comprehensive, enterprise-grade data visualization library built with D3.js and React for the SEO Intelligence Platform.

## Overview

This library provides 10+ advanced chart types with full customization, interactivity, and export capabilities. All components are built using D3.js v7, TypeScript, and React hooks for optimal performance and type safety.

**Total Lines of Code:** ~4,500 LOC

## Features

- **10+ Advanced Chart Types**: HeatMap, TreeMap, Sankey, Network, GeoMap, Funnel, Waterfall, Radar, Sparkline, Gauge
- **D3.js Powered**: Leveraging D3.js v7 for powerful data visualizations
- **Interactive**: Zoom, pan, drill-down, drag, and hover interactions
- **Responsive**: Automatically adapts to container size
- **Theme Support**: Dark/light mode with customizable color schemes
- **Export Functionality**: Export to PNG, SVG, and PDF
- **Accessibility**: WCAG 2.1 compliant with keyboard navigation and ARIA labels
- **Performance Optimized**: Efficient rendering for large datasets
- **TypeScript**: Full type safety with comprehensive type definitions

## Installation

```bash
# The library is part of the SEO Intelligence Platform
# No separate installation needed
```

## Components

### 1. HeatMap (600 LOC)

Matrix-based visualization with color intensity representing values.

**Features:**
- Matrix and calendar variants
- Color scale customization
- Zoom and pan support
- Value labels
- Export to PNG/SVG

**Usage:**
```tsx
import { HeatMap } from '@/features/advanced-tools/data-visualization';

const data = {
  cells: [
    { row: 0, col: 0, value: 85 },
    { row: 0, col: 1, value: 92 },
    // ...
  ],
  rowLabels: ['Mon', 'Tue', 'Wed'],
  colLabels: ['Jan', 'Feb', 'Mar'],
};

<HeatMap
  data={data}
  config={{
    colorScheme: 'sequential',
    cellRadius: 4,
    showValues: true,
    zoom: true,
  }}
  dimensions={{ width: 800, height: 600 }}
/>
```

### 2. TreeMap (500 LOC)

Hierarchical data visualization with drill-down capability.

**Features:**
- Multiple tiling algorithms (squarify, binary, slice, dice)
- Drill-down navigation
- Custom color schemes
- Label positioning
- Responsive sizing

**Usage:**
```tsx
import { TreeMap } from '@/features/advanced-tools/data-visualization';

const data = {
  name: 'root',
  children: [
    {
      id: 'cat1',
      name: 'Category 1',
      value: 1000,
      children: [
        { id: 'item1', name: 'Item 1', value: 500 },
        { id: 'item2', name: 'Item 2', value: 500 },
      ],
    },
  ],
};

<TreeMap
  data={data}
  config={{
    tile: 'squarify',
    showLabels: true,
    drillDown: true,
  }}
/>
```

### 3. SankeyDiagram (600 LOC)

Flow visualization showing relationships between nodes.

**Features:**
- Curved or straight links
- Interactive nodes and links
- Color by category
- Configurable node alignment
- Min/max flow thickness

**Usage:**
```tsx
import { SankeyDiagram } from '@/features/advanced-tools/data-visualization';

const data = {
  nodes: [
    { id: 'A', name: 'Source A' },
    { id: 'B', name: 'Target B' },
  ],
  links: [
    { source: 'A', target: 'B', value: 100 },
  ],
};

<SankeyDiagram
  data={data}
  config={{
    nodeWidth: 20,
    linkStyle: 'curved',
    nodeAlignment: 'justify',
  }}
/>
```

### 4. NetworkGraph (700 LOC)

Force-directed graph for network and relationship visualization.

**Features:**
- Force simulation
- Node clustering
- Drag nodes
- Zoom and pan
- Link strength visualization
- Community detection

**Usage:**
```tsx
import { NetworkGraph } from '@/features/advanced-tools/data-visualization';

const data = {
  nodes: [
    { id: '1', name: 'Node 1', group: 0 },
    { id: '2', name: 'Node 2', group: 1 },
  ],
  links: [
    { source: '1', target: '2', value: 5 },
  ],
};

<NetworkGraph
  data={data}
  config={{
    forceStrength: -300,
    linkDistance: 100,
    enableDrag: true,
    enableZoom: true,
  }}
/>
```

### 5. GeoMap (500 LOC)

Geographic visualization with choropleth and bubble variants.

**Features:**
- Multiple projections (mercator, albers, natural, orthographic)
- Choropleth and bubble map variants
- Zoom to region
- Interactive tooltips
- Data overlay

**Usage:**
```tsx
import { GeoMap } from '@/features/advanced-tools/data-visualization';

const data = {
  features: [
    { id: 'US', name: 'United States', value: 330, coordinates: [-95.7, 37.1] },
  ],
  topology: geoJsonData, // GeoJSON or TopoJSON
};

<GeoMap
  data={data}
  config={{
    projection: 'mercator',
    variant: 'choropleth',
    enableZoom: true,
  }}
/>
```

### 6. FunnelChart (400 LOC)

Conversion funnel visualization with drop-off analysis.

**Features:**
- Horizontal/vertical orientation
- Drop-off visualization
- Segment comparison
- Labels and percentages
- Curved or straight edges

**Usage:**
```tsx
import { FunnelChart } from '@/features/advanced-tools/data-visualization';

const data = {
  stages: [
    { id: '1', name: 'Visitors', value: 10000, percentage: 100 },
    { id: '2', name: 'Signups', value: 5000, percentage: 50, dropOff: 5000 },
  ],
};

<FunnelChart
  data={data}
  config={{
    orientation: 'vertical',
    showLabels: true,
    showDropOff: true,
  }}
/>
```

### 7. WaterfallChart (400 LOC)

Financial waterfall chart showing sequential value changes.

**Features:**
- Positive/negative changes
- Running total display
- Connector lines
- Custom colors
- Annotations

**Usage:**
```tsx
import { WaterfallChart } from '@/features/advanced-tools/data-visualization';

const data = {
  items: [
    { id: '1', name: 'Start', value: 1000, type: 'start' },
    { id: '2', name: 'Increase', value: 500, type: 'increase' },
    { id: '3', name: 'Decrease', value: -200, type: 'decrease' },
  ],
};

<WaterfallChart
  data={data}
  config={{
    showConnectors: true,
    colorPositive: '#10b981',
    colorNegative: '#ef4444',
  }}
/>
```

### 8. RadarChart (400 LOC)

Multi-dimensional data comparison.

**Features:**
- Multiple series support
- Filled or line variants
- Custom axes
- Adjustable levels
- Comparison mode

**Usage:**
```tsx
import { RadarChart } from '@/features/advanced-tools/data-visualization';

const data = {
  axes: [
    { name: 'Speed', max: 100 },
    { name: 'Power', max: 100 },
  ],
  series: [
    {
      name: 'Player A',
      data: [
        { axis: 'Speed', value: 85 },
        { axis: 'Power', value: 70 },
      ],
    },
  ],
};

<RadarChart
  data={data}
  config={{
    levels: 5,
    opacityArea: 0.35,
  }}
/>
```

### 9. SparklineChart (300 LOC)

Compact trend visualization for inline display.

**Features:**
- Multiple variants (line, bar, area, win/loss)
- Minimal footprint
- Inline display
- Customizable colors

**Usage:**
```tsx
import { SparklineChart } from '@/features/advanced-tools/data-visualization';

const data = {
  values: [10, 15, 13, 17, 21, 18, 22],
  variant: 'line',
};

<SparklineChart
  data={data}
  config={{
    showPoints: true,
    lineWidth: 2,
  }}
  dimensions={{ width: 100, height: 30 }}
/>
```

### 10. GaugeChart (300 LOC)

Performance indicator with configurable zones.

**Features:**
- Semi-circular and full-circular variants
- Color zones (red, yellow, green)
- Needle indicator
- Configurable ranges
- Animated transitions

**Usage:**
```tsx
import { GaugeChart } from '@/features/advanced-tools/data-visualization';

const data = {
  value: 75,
  min: 0,
  max: 100,
  label: 'Performance',
  zones: [
    { min: 0, max: 33, color: '#ef4444' },
    { min: 33, max: 67, color: '#f59e0b' },
    { min: 67, max: 100, color: '#10b981' },
  ],
};

<GaugeChart
  data={data}
  config={{
    variant: 'semi',
    showNeedle: true,
    showZones: true,
  }}
/>
```

### 11. CustomChartBuilder (500 LOC)

Interactive chart builder interface.

**Features:**
- Select chart type
- Data source configuration
- Visual customization
- Export configuration
- Preview panel
- Save as template

**Usage:**
```tsx
import { CustomChartBuilder } from '@/features/advanced-tools/data-visualization';

<CustomChartBuilder
  onSave={(template) => console.log('Template saved:', template)}
  onExport={(data, format) => console.log('Export:', format, data)}
/>
```

## Utilities

### Chart Helpers (`chart-helpers.ts` - 200 LOC)

Common utility functions for chart operations:

- **Dimension utilities**: `getChartDimensions`, `getInnerDimensions`, `calculateAspectRatio`
- **Scale utilities**: `createLinearScale`, `createBandScale`, `createTimeScale`
- **Formatters**: `formatNumber`, `formatCurrency`, `formatPercent`, `formatDate`
- **Data utilities**: `getDataExtent`, `groupBy`, `aggregateData`
- **Animation**: `getTransition`, `getEasingFunction`
- **Export**: `exportToSVG`, `exportToPNG`, `downloadFile`
- **Accessibility**: `generateAriaLabel`, `addKeyboardNavigation`

### Color Utilities (`color-utils.ts` - 150 LOC)

Color generation and manipulation:

- **Color schemes**: Categorical, sequential, diverging
- **Generation**: `generateColorPalette`, `interpolateColors`, `generateGradient`
- **Manipulation**: `lightenColor`, `darkenColor`, `adjustOpacity`, `saturateColor`
- **Analysis**: `getColorLuminance`, `isColorDark`, `getContrastRatio`
- **Conversion**: `hexToRgb`, `rgbToHex`, `colorToRgba`
- **Accessibility**: `meetsWCAGContrast`, `ensureColorContrast`

### Data Transforms (`data-transforms.ts` - 150 LOC)

Data transformation utilities:

- **TreeMap**: `transformToTreeMap`, `buildHierarchy`
- **Sankey**: `transformToSankey`, `normalizeSankeyData`
- **Network**: `transformToNetwork`, `calculateNetworkMetrics`
- **Funnel**: `transformToFunnel`, `calculateFunnelConversion`
- **Waterfall**: `transformToWaterfall`
- **Radar**: `transformToRadar`
- **Time series**: `aggregateTimeSeries`
- **General**: `normalizeData`, `smoothData`, `binData`

## Types (400 LOC)

Comprehensive TypeScript type definitions for all components and utilities.

## Export Functionality

All charts support export to multiple formats:

```tsx
// PNG Export
const handleExportPNG = async () => {
  const options = {
    format: 'png' as const,
    filename: 'chart.png',
    width: 1920,
    height: 1080,
    scale: 2,
    quality: 0.95,
    backgroundColor: '#ffffff',
  };

  const result = await chart.exportToPNG(svgElement, options);
  if (result.success) {
    downloadFile(result.data, options.filename);
  }
};

// SVG Export
const handleExportSVG = async () => {
  const options = {
    format: 'svg' as const,
    filename: 'chart.svg',
  };

  const result = await chart.exportToSVG(svgElement, options);
  if (result.success) {
    downloadFile(result.data, options.filename);
  }
};
```

## Theme Support

All components support custom themes:

```tsx
const darkTheme = {
  mode: 'dark' as const,
  colors: {
    primary: '#3b82f6',
    secondary: '#10b981',
    background: '#1f2937',
    text: '#f3f4f6',
    grid: '#374151',
    border: '#4b5563',
  },
  fonts: {
    family: 'Inter, sans-serif',
    sizes: {
      xs: '10px',
      sm: '12px',
      md: '14px',
      lg: '16px',
      xl: '20px',
    },
  },
};

<HeatMap data={data} theme={darkTheme} />
```

## Performance Optimization

- **Virtual scrolling** for large datasets
- **Efficient D3 updates** using enter/update/exit pattern
- **Memoization** with React.useMemo and useCallback
- **Lazy loading** of chart components
- **Debounced resize handlers**

## Accessibility

All components follow WCAG 2.1 Level AA guidelines:

- Keyboard navigation support
- ARIA labels and roles
- Screen reader friendly
- Color contrast compliance (4.5:1 minimum)
- Focus indicators

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Dependencies

- **React** 18+
- **D3.js** v7
- **TypeScript** 5.5+
- **d3-sankey** (for Sankey diagrams)

## Contributing

When adding new chart types or features:

1. Follow the established component structure
2. Add comprehensive TypeScript types
3. Include JSDoc comments
4. Support dark/light themes
5. Implement export functionality
6. Add accessibility features
7. Update this README

## License

Part of the SEO Intelligence Platform - All Rights Reserved

## Support

For issues or questions, contact the development team.

---

**Last Updated:** 2025-11-13
**Version:** 1.0.0
**Maintained By:** Development Team
