/**
 * Network Graph Component
 * D3-based force-directed graph with interactive nodes and community detection
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type {
  BaseChartProps,
  NetworkData,
  NetworkNode,
  NetworkLink,
  NetworkConfig,
} from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateColorPalette } from '../../utils/color-utils';

// ============================================================================
// Types
// ============================================================================

export interface NetworkGraphProps extends BaseChartProps<NetworkData, NetworkConfig> {
  onNodeClick?: (node: NetworkNode) => void;
  onLinkClick?: (link: NetworkLink) => void;
}

// ============================================================================
// Component
// ============================================================================

export const NetworkGraph: React.FC<NetworkGraphProps> = ({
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
  const simulationRef = useRef<d3.Simulation<NetworkNode, NetworkLink> | null>(null);
  const [tooltipData, setTooltipData] = useState<{
    type: 'node' | 'link';
    data: any;
    x: number;
    y: number;
  } | null>(null);
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform | null>(null);

  // ============================================================================
  // Configuration
  // ============================================================================

  const {
    forceStrength = -300,
    linkDistance = 100,
    chargeStrength = -100,
    collisionRadius = 30,
    centerForce = 0.1,
    nodeRadius = 8,
    linkWidth = 2,
    showLabels = true,
    showArrows = false,
    enableDrag = true,
    enableZoom = true,
    clustering = false,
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
    const groups = [...new Set(data.nodes.map((n) => n.group || 0))];
    return generateColorPalette(groups.length, 'categorical');
  }, [data.nodes]);

  // ============================================================================
  // Community Detection (Simple Grouping)
  // ============================================================================

  const communities = useMemo(() => {
    if (!clustering) return new Map();

    const communityMap = new Map<string, number>();
    data.nodes.forEach((node, idx) => {
      communityMap.set(node.id, node.group as number || idx % 5);
    });

    return communityMap;
  }, [data.nodes, clustering]);

  // ============================================================================
  // Force Simulation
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

    // Apply zoom if enabled
    if (enableZoom) {
      const zoom = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.1, 10])
        .on('zoom', (event) => {
          g.attr('transform', event.transform);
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

    // Create color scale
    const colorScale = d3
      .scaleOrdinal<number, string>()
      .domain([...new Set(data.nodes.map((n) => n.group || 0))])
      .range(colorPalette);

    // Clone data to avoid mutations
    const nodes = data.nodes.map((d) => ({ ...d }));
    const links = data.links.map((d) => ({ ...d }));

    // Create simulation
    const simulation = d3
      .forceSimulation<NetworkNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<NetworkNode, NetworkLink>(links)
          .id((d) => d.id)
          .distance(linkDistance)
      )
      .force('charge', d3.forceManyBody().strength(chargeStrength))
      .force('center', d3.forceCenter(innerWidth / 2, innerHeight / 2).strength(centerForce))
      .force('collision', d3.forceCollide().radius(collisionRadius));

    simulationRef.current = simulation;

    // Render links
    const linksGroup = g.append('g').attr('class', 'links');

    const linkElements = linksGroup
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', (d) => d.color || theme?.colors.grid || '#e5e7eb')
      .attr('stroke-width', (d) => {
        const value = d.value || 1;
        return linkWidth * Math.sqrt(value);
      })
      .attr('opacity', 0.6)
      .style('cursor', 'pointer');

    // Add arrows if enabled
    if (showArrows) {
      svg
        .append('defs')
        .selectAll('marker')
        .data(['arrow'])
        .enter()
        .append('marker')
        .attr('id', 'arrow')
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 20)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', theme?.colors.grid || '#e5e7eb');

      linkElements.attr('marker-end', 'url(#arrow)');
    }

    // Render nodes
    const nodesGroup = g.append('g').attr('class', 'nodes');

    const nodeElements = nodesGroup
      .selectAll('circle')
      .data(nodes)
      .enter()
      .append('circle')
      .attr('r', (d) => {
        const size = d.size || d.value || 1;
        return nodeRadius * Math.sqrt(size);
      })
      .attr('fill', (d) => {
        if (d.color) return d.color;
        const group = d.group || 0;
        return colorScale(group as number);
      })
      .attr('stroke', theme?.colors.background || '#ffffff')
      .attr('stroke-width', 2)
      .style('cursor', enableDrag ? 'grab' : 'pointer');

    // Animation
    if (animation.enabled) {
      nodeElements
        .style('opacity', 0)
        .transition()
        .duration(animation.duration || 750)
        .delay((_, i) => i * 10)
        .style('opacity', 1);
    }

    // Node labels
    let labelElements: d3.Selection<SVGTextElement, NetworkNode, SVGGElement, unknown>;
    if (showLabels) {
      const labelsGroup = g.append('g').attr('class', 'labels');

      labelElements = labelsGroup
        .selectAll('text')
        .data(nodes)
        .enter()
        .append('text')
        .text((d) => d.name)
        .attr('font-size', 10)
        .attr('font-weight', 'bold')
        .attr('fill', theme?.colors.text || '#374151')
        .attr('text-anchor', 'middle')
        .attr('dy', -nodeRadius - 5)
        .style('pointer-events', 'none');
    }

    // Drag behavior
    if (enableDrag) {
      const drag = d3
        .drag<SVGCircleElement, NetworkNode>()
        .on('start', (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
          if (interactions.onDragStart) {
            interactions.onDragStart(d, event);
          }
        })
        .on('drag', (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
          if (interactions.onDrag) {
            interactions.onDrag(d, event);
          }
        })
        .on('end', (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
          if (interactions.onDragEnd) {
            interactions.onDragEnd(d, event);
          }
        });

      nodeElements.call(drag);
    }

    // Link interactions
    linkElements
      .on('mouseenter', function (event, d) {
        d3.select(this).attr('opacity', 1).attr('stroke-width', linkWidth * 2);

        if (tooltip.enabled) {
          const rect = (this as SVGLineElement).getBoundingClientRect();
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
          .attr('opacity', 0.6)
          .attr('stroke-width', linkWidth * Math.sqrt(d.value || 1));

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

    // Node interactions
    nodeElements
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .attr('stroke', theme?.colors.primary || '#3b82f6')
          .attr('stroke-width', 3);

        // Highlight connected links
        linkElements
          .filter((link: any) => {
            const source = typeof link.source === 'object' ? link.source.id : link.source;
            const target = typeof link.target === 'object' ? link.target.id : link.target;
            return source === d.id || target === d.id;
          })
          .attr('opacity', 1)
          .attr('stroke', theme?.colors.primary || '#3b82f6');

        if (tooltip.enabled) {
          const rect = (this as SVGCircleElement).getBoundingClientRect();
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
          .attr('stroke', theme?.colors.background || '#ffffff')
          .attr('stroke-width', 2);

        // Reset links
        linkElements
          .attr('opacity', 0.6)
          .attr('stroke', (link: any) => link.color || theme?.colors.grid || '#e5e7eb');

        setTooltipData(null);

        if (interactions.onHover) {
          interactions.onHover(null, event);
        }
      })
      .on('click', function (event, d) {
        if (onNodeClick) {
          onNodeClick(d);
        }
        if (interactions.onClick) {
          interactions.onClick(d, event);
        }
      });

    // Update positions on tick
    simulation.on('tick', () => {
      linkElements
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      nodeElements.attr('cx', (d) => d.x || 0).attr('cy', (d) => d.y || 0);

      if (showLabels && labelElements) {
        labelElements.attr('x', (d) => d.x || 0).attr('y', (d) => d.y || 0);
      }
    });

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [
    data,
    dimensions,
    colorPalette,
    loading,
    error,
    animation,
    tooltip,
    theme,
    enableDrag,
    enableZoom,
    showLabels,
    showArrows,
    nodeRadius,
    linkWidth,
    linkDistance,
    chargeStrength,
    collisionRadius,
    centerForce,
    onNodeClick,
    onLinkClick,
    interactions,
    innerWidth,
    innerHeight,
    zoomTransform,
  ]);

  // ============================================================================
  // Export Functionality
  // ============================================================================

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    // Stop simulation before export
    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const exportOptions = {
      format,
      filename: `network-graph-${Date.now()}.${format}`,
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
              {tooltipData.data.value && (
                <div>Value: {formatNumber(tooltipData.data.value, 0)}</div>
              )}
              {tooltipData.data.group !== undefined && (
                <div>Group: {tooltipData.data.group}</div>
              )}
            </>
          ) : (
            <>
              <div className="font-semibold">
                {typeof tooltipData.data.source === 'object'
                  ? tooltipData.data.source.name
                  : tooltipData.data.source}{' '}
                →{' '}
                {typeof tooltipData.data.target === 'object'
                  ? tooltipData.data.target.name
                  : tooltipData.data.target}
              </div>
              {tooltipData.data.value && (
                <div>Weight: {formatNumber(tooltipData.data.value, 2)}</div>
              )}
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

export default NetworkGraph;
