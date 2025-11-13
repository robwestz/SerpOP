/**
 * Sankey Diagram Component
 * D3-based Sankey flow visualization with interactive nodes and links
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { sankey, sankeyLinkHorizontal, sankeyLeft, sankeyRight, sankeyCenter, sankeyJustify } from 'd3-sankey';
import type {
  BaseChartProps,
  SankeyData,
  SankeyConfig,
  SankeyNode,
  SankeyLink,
} from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateColorPalette, adjustOpacity } from '../../utils/color-utils';

// ============================================================================
// Types
// ============================================================================

interface SankeyNodeExtended extends SankeyNode {
  x0?: number;
  x1?: number;
  y0?: number;
  y1?: number;
  sourceLinks?: SankeyLinkExtended[];
  targetLinks?: SankeyLinkExtended[];
}

interface SankeyLinkExtended extends SankeyLink {
  width?: number;
  y0?: number;
  y1?: number;
  source: SankeyNodeExtended;
  target: SankeyNodeExtended;
}

export interface SankeyDiagramProps extends BaseChartProps<SankeyData, SankeyConfig> {
  onNodeClick?: (node: SankeyNode) => void;
  onLinkClick?: (link: SankeyLink) => void;
}

// ============================================================================
// Component
// ============================================================================

export const SankeyDiagram: React.FC<SankeyDiagramProps> = ({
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
  onLinkClick,
}) => {
  // ============================================================================
  // Refs and State
  // ============================================================================

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<{
    type: 'node' | 'link';
    data: any;
    x: number;
    y: number;
  } | null>(null);

  // ============================================================================
  // Configuration
  // ============================================================================

  const {
    nodeWidth = 20,
    nodePadding = 20,
    nodeAlignment = 'justify',
    linkStyle = 'curved',
    linkOpacity = 0.5,
    iterations = 32,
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
    return generateColorPalette(data.nodes.length, 'categorical');
  }, [data.nodes.length]);

  // ============================================================================
  // Sankey Layout
  // ============================================================================

  const sankeyData = useMemo(() => {
    const alignmentFunc = {
      left: sankeyLeft,
      right: sankeyRight,
      center: sankeyCenter,
      justify: sankeyJustify,
    }[nodeAlignment];

    const sankeyGenerator = sankey<SankeyNodeExtended, SankeyLinkExtended>()
      .nodeWidth(nodeWidth)
      .nodePadding(nodePadding)
      .nodeAlign(alignmentFunc)
      .extent([
        [0, 0],
        [innerWidth, innerHeight],
      ])
      .iterations(iterations);

    // Create deep copies to avoid mutations
    const nodesCopy: SankeyNodeExtended[] = data.nodes.map((n) => ({ ...n }));
    const linksCopy: SankeyLinkExtended[] = data.links.map((l) => ({ ...l } as any));

    return sankeyGenerator({
      nodes: nodesCopy,
      links: linksCopy,
    });
  }, [data, innerWidth, innerHeight, nodeWidth, nodePadding, nodeAlignment, iterations]);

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

    // Create color scale
    const colorScale = d3
      .scaleOrdinal<string>()
      .domain(sankeyData.nodes.map((d) => d.id))
      .range(colorPalette);

    // Render links
    const linksGroup = g.append('g').attr('class', 'links');

    const linkGenerator = linkStyle === 'curved'
      ? sankeyLinkHorizontal()
      : (d: any) => {
          return `M${d.source.x1},${d.y0}L${d.target.x0},${d.y1}`;
        };

    const links = linksGroup
      .selectAll('path')
      .data(sankeyData.links)
      .enter()
      .append('path')
      .attr('d', linkGenerator as any)
      .attr('fill', 'none')
      .attr('stroke', (d) => {
        if (d.color) return d.color;
        const sourceNode = d.source as SankeyNodeExtended;
        return adjustOpacity(colorScale(sourceNode.id), linkOpacity);
      })
      .attr('stroke-width', (d) => Math.max(1, d.width || 0))
      .attr('opacity', linkOpacity)
      .style('cursor', 'pointer');

    // Animation for links
    if (animation.enabled) {
      links
        .attr('stroke-dasharray', function () {
          const length = (this as SVGPathElement).getTotalLength();
          return `${length} ${length}`;
        })
        .attr('stroke-dashoffset', function () {
          return (this as SVGPathElement).getTotalLength();
        })
        .transition()
        .duration(animation.duration || 750)
        .attr('stroke-dashoffset', 0)
        .on('end', function () {
          d3.select(this).attr('stroke-dasharray', 'none');
        });
    }

    // Link interactions
    links
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .attr('opacity', Math.min(1, linkOpacity + 0.3))
          .attr('stroke-width', (link: any) => Math.max(1, (link.width || 0) + 2));

        if (tooltip.enabled) {
          const rect = (this as SVGPathElement).getBoundingClientRect();
          setTooltipData({
            type: 'link',
            data: d,
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          });
        }

        if (interactions.onHover) {
          interactions.onHover(d, event);
        }
      })
      .on('mouseleave', function (event, d) {
        d3.select(this)
          .attr('opacity', linkOpacity)
          .attr('stroke-width', (link: any) => Math.max(1, link.width || 0));

        setTooltipData(null);

        if (interactions.onHover) {
          interactions.onHover(null, event);
        }
      })
      .on('click', function (event, d) {
        if (onLinkClick) {
          onLinkClick(d as any);
        }
        if (interactions.onClick) {
          interactions.onClick(d, event);
        }
      });

    // Render nodes
    const nodesGroup = g.append('g').attr('class', 'nodes');

    const nodes = nodesGroup
      .selectAll('g')
      .data(sankeyData.nodes)
      .enter()
      .append('g')
      .attr('class', 'node');

    // Node rectangles
    const nodeRects = nodes
      .append('rect')
      .attr('x', (d) => d.x0 || 0)
      .attr('y', (d) => d.y0 || 0)
      .attr('width', (d) => Math.max(0, (d.x1 || 0) - (d.x0 || 0)))
      .attr('height', (d) => Math.max(0, (d.y1 || 0) - (d.y0 || 0)))
      .attr('fill', (d) => d.color || colorScale(d.id))
      .attr('stroke', theme?.colors.border || '#ffffff')
      .attr('stroke-width', 2)
      .attr('rx', 2)
      .style('cursor', 'pointer');

    // Animation for nodes
    if (animation.enabled) {
      nodeRects
        .style('opacity', 0)
        .transition()
        .duration(animation.duration || 750)
        .delay((_, i) => i * 50)
        .style('opacity', 1);
    }

    // Node labels
    nodes
      .append('text')
      .attr('x', (d) => {
        const x0 = d.x0 || 0;
        const x1 = d.x1 || 0;
        return x0 < innerWidth / 2 ? x1 + 6 : x0 - 6;
      })
      .attr('y', (d) => ((d.y0 || 0) + (d.y1 || 0)) / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', (d) => {
        const x0 = d.x0 || 0;
        return x0 < innerWidth / 2 ? 'start' : 'end';
      })
      .attr('font-size', 12)
      .attr('font-weight', 'bold')
      .attr('fill', theme?.colors.text || '#374151')
      .text((d) => d.name);

    // Node value labels
    nodes
      .append('text')
      .attr('x', (d) => {
        const x0 = d.x0 || 0;
        const x1 = d.x1 || 0;
        return x0 < innerWidth / 2 ? x1 + 6 : x0 - 6;
      })
      .attr('y', (d) => ((d.y0 || 0) + (d.y1 || 0)) / 2)
      .attr('dy', '1.5em')
      .attr('text-anchor', (d) => {
        const x0 = d.x0 || 0;
        return x0 < innerWidth / 2 ? 'start' : 'end';
      })
      .attr('font-size', 10)
      .attr('fill', theme?.colors.text || '#6b7280')
      .text((d) => {
        const total = (d.value || 0);
        return formatNumber(total, 0);
      });

    // Node interactions
    nodes
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .select('rect')
          .attr('stroke', theme?.colors.primary || '#3b82f6')
          .attr('stroke-width', 3);

        // Highlight connected links
        links
          .filter((link: any) => link.source === d || link.target === d)
          .attr('opacity', 1)
          .attr('stroke-width', (link: any) => Math.max(1, (link.width || 0) + 2));

        if (tooltip.enabled) {
          const rect = (this as SVGGElement).getBoundingClientRect();
          setTooltipData({
            type: 'node',
            data: d,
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
          .select('rect')
          .attr('stroke', theme?.colors.border || '#ffffff')
          .attr('stroke-width', 2);

        // Reset links
        links
          .attr('opacity', linkOpacity)
          .attr('stroke-width', (link: any) => Math.max(1, link.width || 0));

        setTooltipData(null);

        if (interactions.onHover) {
          interactions.onHover(null, event);
        }
      })
      .on('click', function (event, d) {
        if (onNodeClick) {
          onNodeClick(d as any);
        }
        if (interactions.onClick) {
          interactions.onClick(d, event);
        }
      });
  }, [
    data,
    sankeyData,
    dimensions,
    colorPalette,
    loading,
    error,
    animation,
    tooltip,
    theme,
    linkStyle,
    linkOpacity,
    onNodeClick,
    onLinkClick,
    interactions,
    innerWidth,
  ]);

  // ============================================================================
  // Export Functionality
  // ============================================================================

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `sankey-${Date.now()}.${format}`,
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
          {tooltipData.type === 'node' ? (
            <>
              <div className="font-semibold">{tooltipData.data.name}</div>
              <div>Value: {formatNumber(tooltipData.data.value || 0, 0)}</div>
            </>
          ) : (
            <>
              <div className="font-semibold">
                {tooltipData.data.source.name} → {tooltipData.data.target.name}
              </div>
              <div>Flow: {formatNumber(tooltipData.data.value, 0)}</div>
            </>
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

export default SankeyDiagram;
