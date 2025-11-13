/**
 * HeatMap Chart Component
 * D3-based heat map visualization with calendar and matrix variants
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type {
  BaseChartProps,
  HeatMapData,
  HeatMapConfig,
  ChartDimensions,
} from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateHeatmapColors, adjustOpacity } from '../../utils/color-utils';

// ============================================================================
// Types
// ============================================================================

export interface HeatMapProps extends BaseChartProps<HeatMapData, HeatMapConfig> {
  onCellClick?: (row: string | number, col: string | number, value: number) => void;
}

// ============================================================================
// Component
// ============================================================================

export const HeatMap: React.FC<HeatMapProps> = ({
  data,
  config = {},
  dimensions: customDimensions,
  colors,
  animation = { enabled: true, duration: 750 },
  legend = { enabled: true, position: 'right' },
  tooltip = { enabled: true },
  theme,
  className = '',
  loading = false,
  error = null,
  interactions = {},
  onExport,
  onCellClick,
}) => {
  // ============================================================================
  // Refs and State
  // ============================================================================

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<{
    row: string | number;
    col: string | number;
    value: number;
    x: number;
    y: number;
  } | null>(null);
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform | null>(null);

  // ============================================================================
  // Configuration
  // ============================================================================

  const {
    colorScheme = 'sequential',
    colors: configColors,
    cellRadius = 0,
    showValues = false,
    cellPadding = 2,
    variant = 'matrix',
    zoom: enableZoom = true,
  } = config;

  // ============================================================================
  // Dimensions
  // ============================================================================

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, customDimensions),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions(dimensions);

  // ============================================================================
  // Data Processing
  // ============================================================================

  const processedData = useMemo(() => {
    const { cells, rowLabels, colLabels, minValue, maxValue } = data;

    const rows = rowLabels || Array.from(new Set(cells.map((c) => c.row)));
    const cols = colLabels || Array.from(new Set(cells.map((c) => c.col)));

    const min = minValue ?? d3.min(cells, (d) => d.value) ?? 0;
    const max = maxValue ?? d3.max(cells, (d) => d.value) ?? 100;

    return { cells, rows, cols, min, max };
  }, [data]);

  // ============================================================================
  // Scales
  // ============================================================================

  const scales = useMemo(() => {
    const { rows, cols, min, max } = processedData;

    const xScale = d3
      .scaleBand()
      .domain(cols.map(String))
      .range([0, innerWidth])
      .padding(cellPadding / 100);

    const yScale = d3
      .scaleBand()
      .domain(rows.map(String))
      .range([0, innerHeight])
      .padding(cellPadding / 100);

    const colorScale = generateHeatmapColors(min, max, 'blue', configColors);

    return { xScale, yScale, colorScale };
  }, [processedData, innerWidth, innerHeight, cellPadding, configColors]);

  // ============================================================================
  // Rendering
  // ============================================================================

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    const { margin } = dimensions;
    const { cells } = processedData;
    const { xScale, yScale, colorScale } = scales;

    // Clear previous content
    svg.selectAll('*').remove();

    // Create main group
    const g = svg
      .append('g')
      .attr('transform', `translate(${margin?.left || 0},${margin?.top || 0})`);

    // Apply zoom if enabled
    if (enableZoom) {
      const zoom = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.5, 5])
        .translateExtent([
          [-innerWidth / 2, -innerHeight / 2],
          [innerWidth * 1.5, innerHeight * 1.5],
        ])
        .on('zoom', (event) => {
          g.attr('transform', `translate(${margin?.left || 0},${margin?.top || 0}) ${event.transform}`);
          setZoomTransform(event.transform);
          if (interactions.onZoom) {
            interactions.onZoom(event.transform);
          }
        });

      svg.call(zoom);

      if (zoomTransform) {
        svg.call(zoom.transform, zoomTransform);
      }
    }

    // Render cells
    const cellsGroup = g.append('g').attr('class', 'cells');

    const cellSelection = cellsGroup
      .selectAll('rect')
      .data(cells)
      .enter()
      .append('rect')
      .attr('x', (d) => xScale(String(d.col)) || 0)
      .attr('y', (d) => yScale(String(d.row)) || 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', cellRadius)
      .attr('ry', cellRadius)
      .attr('fill', (d) => d.color || colorScale(d.value))
      .attr('stroke', theme?.colors.border || '#e5e7eb')
      .attr('stroke-width', 1)
      .style('cursor', 'pointer');

    // Animation
    if (animation.enabled) {
      cellSelection
        .style('opacity', 0)
        .transition()
        .duration(animation.duration || 750)
        .delay((_, i) => i * 5)
        .style('opacity', 1);
    }

    // Interaction handlers
    cellSelection
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .attr('stroke', theme?.colors.primary || '#3b82f6')
          .attr('stroke-width', 2);

        if (tooltip.enabled) {
          const rect = (this as SVGRectElement).getBoundingClientRect();
          setTooltipData({
            row: d.row,
            col: d.col,
            value: d.value,
            x: rect.left + rect.width / 2,
            y: rect.top,
          });
        }

        if (interactions.onHover) {
          interactions.onHover(d, event);
        }
      })
      .on('mouseleave', function (event, d) {
        d3.select(this)
          .attr('stroke', theme?.colors.border || '#e5e7eb')
          .attr('stroke-width', 1);

        setTooltipData(null);

        if (interactions.onHover) {
          interactions.onHover(null, event);
        }
      })
      .on('click', function (event, d) {
        if (onCellClick) {
          onCellClick(d.row, d.col, d.value);
        }
        if (interactions.onClick) {
          interactions.onClick(d, event);
        }
      });

    // Show values if enabled
    if (showValues) {
      const labelsGroup = g.append('g').attr('class', 'labels');

      labelsGroup
        .selectAll('text')
        .data(cells)
        .enter()
        .append('text')
        .attr('x', (d) => (xScale(String(d.col)) || 0) + xScale.bandwidth() / 2)
        .attr('y', (d) => (yScale(String(d.row)) || 0) + yScale.bandwidth() / 2)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', (d) => {
          const color = d.color || colorScale(d.value);
          const rgb = d3.rgb(color);
          const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
          return luminance > 0.5 ? '#000000' : '#ffffff';
        })
        .attr('font-size', Math.min(xScale.bandwidth(), yScale.bandwidth()) / 3)
        .text((d) => formatNumber(d.value, 1));
    }

    // Render axes
    renderAxes(g, xScale, yScale, dimensions, innerHeight, theme);

    // Render legend if enabled
    if (legend.enabled) {
      renderLegend(svg, colorScale, processedData.min, processedData.max, dimensions, legend, theme);
    }
  }, [
    data,
    dimensions,
    scales,
    processedData,
    loading,
    error,
    animation,
    legend,
    tooltip,
    theme,
    showValues,
    cellRadius,
    enableZoom,
    zoomTransform,
    onCellClick,
    interactions,
  ]);

  // ============================================================================
  // Export Functionality
  // ============================================================================

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `heatmap-${Date.now()}.${format}`,
      width: dimensions.width,
      height: dimensions.height,
      backgroundColor: theme?.colors.background || '#ffffff',
    };

    let result;
    if (format === 'svg') {
      result = await exportToSVG(svgRef.current, exportOptions);
    } else {
      result = await exportToPNG(svgRef.current, exportOptions);
    }

    if (result.success && result.data) {
      downloadFile(result.data as Blob, exportOptions.filename);
    }

    if (onExport) {
      await onExport(exportOptions);
    }
  };

  // ============================================================================
  // Render
  // ============================================================================

  if (error) {
    return (
      <div className={`flex items-center justify-center h-full ${className}`}>
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`flex items-center justify-center h-full ${className}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="overflow-visible"
      />

      {/* Tooltip */}
      {tooltip.enabled && tooltipData && (
        <div
          className="absolute z-50 px-3 py-2 text-sm bg-gray-900 text-white rounded shadow-lg pointer-events-none"
          style={{
            left: tooltipData.x,
            top: tooltipData.y - 10,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="font-semibold">
            {tooltipData.row} × {tooltipData.col}
          </div>
          <div>Value: {formatNumber(tooltipData.value, 2)}</div>
        </div>
      )}

      {/* Export Controls */}
      <div className="absolute top-2 right-2 flex gap-2">
        <button
          onClick={() => handleExport('png')}
          className="px-3 py-1 text-xs bg-white border rounded shadow hover:bg-gray-50"
          title="Export as PNG"
        >
          PNG
        </button>
        <button
          onClick={() => handleExport('svg')}
          className="px-3 py-1 text-xs bg-white border rounded shadow hover:bg-gray-50"
          title="Export as SVG"
        >
          SVG
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// Helper Functions
// ============================================================================

const renderAxes = (
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  xScale: d3.ScaleBand<string>,
  yScale: d3.ScaleBand<string>,
  dimensions: ChartDimensions,
  innerHeight: number,
  theme?: any
) => {
  // X-axis
  const xAxis = d3.axisBottom(xScale);
  g.append('g')
    .attr('class', 'x-axis')
    .attr('transform', `translate(0,${innerHeight})`)
    .call(xAxis)
    .selectAll('text')
    .attr('transform', 'rotate(-45)')
    .style('text-anchor', 'end')
    .attr('fill', theme?.colors.text || '#374151');

  // Y-axis
  const yAxis = d3.axisLeft(yScale);
  g.append('g')
    .attr('class', 'y-axis')
    .call(yAxis)
    .selectAll('text')
    .attr('fill', theme?.colors.text || '#374151');

  // Style axes
  g.selectAll('.domain, .tick line')
    .attr('stroke', theme?.colors.grid || '#e5e7eb');
};

const renderLegend = (
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  colorScale: d3.ScaleSequential<string>,
  min: number,
  max: number,
  dimensions: ChartDimensions,
  legend: any,
  theme?: any
) => {
  const legendWidth = 20;
  const legendHeight = 200;
  const legendX = dimensions.width - legendWidth - 40;
  const legendY = (dimensions.margin?.top || 20) + 20;

  const legendGroup = svg.append('g').attr('class', 'legend');

  // Create gradient
  const defs = svg.append('defs');
  const gradient = defs
    .append('linearGradient')
    .attr('id', 'legend-gradient')
    .attr('x1', '0%')
    .attr('y1', '100%')
    .attr('x2', '0%')
    .attr('y2', '0%');

  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const value = min + (max - min) * (i / steps);
    gradient
      .append('stop')
      .attr('offset', `${(i / steps) * 100}%`)
      .attr('stop-color', colorScale(value));
  }

  // Draw rectangle
  legendGroup
    .append('rect')
    .attr('x', legendX)
    .attr('y', legendY)
    .attr('width', legendWidth)
    .attr('height', legendHeight)
    .style('fill', 'url(#legend-gradient)')
    .attr('stroke', theme?.colors.border || '#e5e7eb');

  // Add labels
  const legendScale = d3.scaleLinear().domain([min, max]).range([legendHeight, 0]);

  const legendAxis = d3.axisRight(legendScale).ticks(5);

  legendGroup
    .append('g')
    .attr('transform', `translate(${legendX + legendWidth},${legendY})`)
    .call(legendAxis)
    .selectAll('text')
    .attr('fill', theme?.colors.text || '#374151');
};

export default HeatMap;
