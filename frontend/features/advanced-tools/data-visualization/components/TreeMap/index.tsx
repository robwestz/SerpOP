/**
 * TreeMap Chart Component
 * D3-based treemap visualization with hierarchical data and drill-down capability
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type {
  BaseChartProps,
  TreeMapData,
  TreeMapNode,
  TreeMapConfig,
} from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateColorPalette, getContrastColor } from '../../utils/color-utils';

// ============================================================================
// Types
// ============================================================================

export interface TreeMapProps extends BaseChartProps<TreeMapData, TreeMapConfig> {
  onNodeClick?: (node: TreeMapNode) => void;
}

// ============================================================================
// Component
// ============================================================================

export const TreeMap: React.FC<TreeMapProps> = ({
  data,
  config = {},
  dimensions: customDimensions,
  colors,
  animation = { enabled: true, duration: 750 },
  legend = { enabled: true },
  tooltip = { enabled: true },
  theme,
  className = '',
  loading = false,
  error = null,
  interactions = {},
  onExport,
  onNodeClick,
}) => {
  // ============================================================================
  // Refs and State
  // ============================================================================

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<{
    node: TreeMapNode;
    x: number;
    y: number;
  } | null>(null);
  const [currentRoot, setCurrentRoot] = useState<d3.HierarchyRectangularNode<TreeMapNode> | null>(
    null
  );

  // ============================================================================
  // Configuration
  // ============================================================================

  const {
    colorScheme = 'categorical',
    colors: configColors,
    paddingInner = 2,
    paddingOuter = 2,
    tile = 'squarify',
    showLabels = true,
    labelSize = 12,
    drillDown = true,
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
  // Color Palette
  // ============================================================================

  const colorPalette = useMemo(() => {
    if (configColors) return configColors;
    return generateColorPalette(10, colorScheme);
  }, [configColors, colorScheme]);

  // ============================================================================
  // Data Processing
  // ============================================================================

  const hierarchy = useMemo(() => {
    const root = d3
      .hierarchy<TreeMapNode>(data as any)
      .sum((d) => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    return root;
  }, [data]);

  // ============================================================================
  // Treemap Layout
  // ============================================================================

  const treemapLayout = useMemo(() => {
    const tileMethod = {
      squarify: d3.treemapSquarify,
      binary: d3.treemapBinary,
      slice: d3.treemapSlice,
      dice: d3.treemapDice,
    }[tile];

    return d3
      .treemap<TreeMapNode>()
      .size([innerWidth, innerHeight])
      .paddingInner(paddingInner)
      .paddingOuter(paddingOuter)
      .tile(tileMethod);
  }, [innerWidth, innerHeight, paddingInner, paddingOuter, tile]);

  // ============================================================================
  // Rendering
  // ============================================================================

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    const { margin } = dimensions;

    // Clear previous content
    svg.selectAll('*').remove();

    // Create main group
    const g = svg
      .append('g')
      .attr('transform', `translate(${margin?.left || 0},${margin?.top || 0})`);

    // Apply treemap layout
    const root = treemapLayout(hierarchy);

    // Determine root node for drill-down
    const displayRoot = currentRoot || root;

    // Get all leaves to display
    const leaves = displayRoot.leaves();

    // Create color scale
    const colorScale = d3
      .scaleOrdinal<string>()
      .domain(leaves.map((d) => d.data.id))
      .range(colorPalette);

    // Render cells
    const cellsGroup = g.append('g').attr('class', 'cells');

    const cells = cellsGroup
      .selectAll('g')
      .data(leaves)
      .enter()
      .append('g')
      .attr('class', 'cell')
      .attr('transform', (d) => `translate(${d.x0},${d.y0})`);

    // Draw rectangles
    const rects = cells
      .append('rect')
      .attr('width', (d) => Math.max(0, d.x1 - d.x0))
      .attr('height', (d) => Math.max(0, d.y1 - d.y0))
      .attr('fill', (d) => d.data.color || colorScale(d.data.id))
      .attr('stroke', theme?.colors.background || '#ffffff')
      .attr('stroke-width', 2)
      .style('cursor', drillDown && hasChildren(d => d) ? 'pointer' : 'default');

    // Animation
    if (animation.enabled) {
      rects
        .style('opacity', 0)
        .transition()
        .duration(animation.duration || 750)
        .style('opacity', 1);
    }

    // Add labels if enabled
    if (showLabels) {
      const labels = cells
        .append('text')
        .attr('x', (d) => (d.x1 - d.x0) / 2)
        .attr('y', (d) => (d.y1 - d.y0) / 2)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', (d) => {
          const color = d.data.color || colorScale(d.data.id);
          return getContrastColor(color);
        })
        .attr('font-size', labelSize)
        .attr('font-weight', 'bold')
        .style('pointer-events', 'none');

      // Add name
      labels
        .append('tspan')
        .attr('x', (d) => (d.x1 - d.x0) / 2)
        .text((d) => {
          const width = d.x1 - d.x0;
          const name = d.data.name;
          if (width < 50) return '';
          if (name.length * labelSize * 0.6 > width) {
            return name.substring(0, Math.floor(width / (labelSize * 0.6))) + '...';
          }
          return name;
        });

      // Add value
      labels
        .append('tspan')
        .attr('x', (d) => (d.x1 - d.x0) / 2)
        .attr('dy', labelSize + 4)
        .attr('font-size', labelSize - 2)
        .attr('font-weight', 'normal')
        .text((d) => {
          const width = d.x1 - d.x0;
          const height = d.y1 - d.y0;
          if (width < 50 || height < 40) return '';
          return formatNumber(d.value || 0);
        });
    }

    // Interaction handlers
    cells
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .select('rect')
          .attr('stroke', theme?.colors.primary || '#3b82f6')
          .attr('stroke-width', 3);

        if (tooltip.enabled) {
          const rect = (this as SVGGElement).getBoundingClientRect();
          setTooltipData({
            node: d.data,
            x: rect.left + rect.width / 2,
            y: rect.top,
          });
        }

        if (interactions.onHover) {
          interactions.onHover(d.data, event);
        }
      })
      .on('mouseleave', function (event, d) {
        d3.select(this)
          .select('rect')
          .attr('stroke', theme?.colors.background || '#ffffff')
          .attr('stroke-width', 2);

        setTooltipData(null);

        if (interactions.onHover) {
          interactions.onHover(null, event);
        }
      })
      .on('click', function (event, d) {
        if (drillDown && d.children) {
          setCurrentRoot(d as any);
        }

        if (onNodeClick) {
          onNodeClick(d.data);
        }

        if (interactions.onClick) {
          interactions.onClick(d.data, event);
        }
      });

    // Add breadcrumb for drill-down
    if (drillDown && currentRoot) {
      renderBreadcrumb(svg, currentRoot, dimensions, setCurrentRoot, theme);
    }
  }, [
    data,
    dimensions,
    hierarchy,
    treemapLayout,
    colorPalette,
    loading,
    error,
    animation,
    tooltip,
    theme,
    showLabels,
    labelSize,
    drillDown,
    currentRoot,
    onNodeClick,
    interactions,
  ]);

  // ============================================================================
  // Export Functionality
  // ============================================================================

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `treemap-${Date.now()}.${format}`,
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
          <div className="font-semibold">{tooltipData.node.name}</div>
          <div>Value: {formatNumber(tooltipData.node.value, 0)}</div>
          {tooltipData.node.metadata && (
            <div className="text-xs mt-1 opacity-80">
              {Object.entries(tooltipData.node.metadata).map(([key, value]) => (
                <div key={key}>
                  {key}: {String(value)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Export Controls */}
      <div className="absolute top-2 right-2 flex gap-2">
        <button
          onClick={() => handleExport('png')}
          className="px-3 py-1 text-xs bg-white border rounded shadow hover:bg-gray-50"
        >
          PNG
        </button>
        <button
          onClick={() => handleExport('svg')}
          className="px-3 py-1 text-xs bg-white border rounded shadow hover:bg-gray-50"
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

const hasChildren = (node: any): boolean => {
  return node.children && node.children.length > 0;
};

const renderBreadcrumb = (
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  currentNode: d3.HierarchyRectangularNode<TreeMapNode>,
  dimensions: any,
  setCurrentRoot: (node: d3.HierarchyRectangularNode<TreeMapNode> | null) => void,
  theme?: any
) => {
  const breadcrumbGroup = svg.append('g').attr('class', 'breadcrumb');

  const path: d3.HierarchyRectangularNode<TreeMapNode>[] = [];
  let node: d3.HierarchyRectangularNode<TreeMapNode> | null = currentNode;
  while (node) {
    path.unshift(node);
    node = node.parent as any;
  }

  const breadcrumbs = breadcrumbGroup
    .selectAll('g')
    .data(path)
    .enter()
    .append('g')
    .attr('transform', (d, i) => `translate(${(dimensions.margin?.left || 0) + i * 120},10)`)
    .style('cursor', 'pointer')
    .on('click', (event, d) => {
      setCurrentRoot(d.parent as any);
    });

  breadcrumbs
    .append('rect')
    .attr('width', 100)
    .attr('height', 24)
    .attr('rx', 4)
    .attr('fill', theme?.colors.background || '#f3f4f6')
    .attr('stroke', theme?.colors.border || '#e5e7eb');

  breadcrumbs
    .append('text')
    .attr('x', 50)
    .attr('y', 12)
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'middle')
    .attr('font-size', 12)
    .attr('fill', theme?.colors.text || '#374151')
    .text((d) => d.data.name);
};

export default TreeMap;
