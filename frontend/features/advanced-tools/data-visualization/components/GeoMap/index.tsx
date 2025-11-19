/**
 * GeoMap Chart Component
 * D3-based geographic visualization with choropleth and bubble map variants
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type {
  BaseChartProps,
  GeoMapData,
  GeoMapConfig,
  GeoFeature,
} from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateHeatmapColors } from '../../utils/color-utils';

// ============================================================================
// Types
// ============================================================================

export interface GeoMapProps extends BaseChartProps<GeoMapData, GeoMapConfig> {
  onFeatureClick?: (feature: GeoFeature) => void;
}

// ============================================================================
// Component
// ============================================================================

export const GeoMap: React.FC<GeoMapProps> = ({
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
  onFeatureClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<{
    feature: GeoFeature;
    x: number;
    y: number;
  } | null>(null);
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform | null>(null);

  const {
    projection = 'mercator',
    variant = 'choropleth',
    colorScale: configColorScale,
    bubbleScale = [5, 30],
    enableZoom = true,
    showBorders = true,
    borderColor = '#ffffff',
    highlightOnHover = true,
  } = config;

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, customDimensions),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions(dimensions);

  // Data processing
  const { minValue, maxValue, features } = useMemo(() => {
    const values = data.features.map((f) => f.value);
    return {
      minValue: d3.min(values) || 0,
      maxValue: d3.max(values) || 100,
      features: data.features,
    };
  }, [data]);

  // Create projection
  const geoProjection = useMemo(() => {
    const projectionMap: Record<string, any> = {
      mercator: d3.geoMercator(),
      albers: d3.geoAlbers(),
      natural: d3.geoNaturalEarth1(),
      orthographic: d3.geoOrthographic(),
    };

    return projectionMap[projection].fitSize([innerWidth, innerHeight], data.topology || {
      type: 'FeatureCollection',
      features: [],
    });
  }, [projection, innerWidth, innerHeight, data.topology]);

  const pathGenerator = useMemo(() => d3.geoPath().projection(geoProjection), [geoProjection]);

  // Color scale
  const colorScale = useMemo(() => {
    return generateHeatmapColors(minValue, maxValue, 'blue', configColorScale);
  }, [minValue, maxValue, configColorScale]);

  // Bubble scale
  const bubbleSizeScale = useMemo(() => {
    return d3.scaleSqrt().domain([minValue, maxValue]).range(bubbleScale);
  }, [minValue, maxValue, bubbleScale]);

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    const { margin } = dimensions;

    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin?.left || 0},${margin?.top || 0})`);

    if (enableZoom) {
      const zoom = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([1, 8])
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

    // Render base map
    if (data.topology && data.topology.features) {
      const mapGroup = g.append('g').attr('class', 'map');

      mapGroup
        .selectAll('path')
        .data(data.topology.features)
        .enter()
        .append('path')
        .attr('d', pathGenerator as any)
        .attr('fill', (d: any) => {
          if (variant === 'choropleth') {
            const feature = features.find((f) => f.id === d.id || f.name === d.properties?.name);
            return feature ? colorScale(feature.value) : '#e5e7eb';
          }
          return '#f3f4f6';
        })
        .attr('stroke', showBorders ? borderColor : 'none')
        .attr('stroke-width', showBorders ? 0.5 : 0)
        .style('cursor', 'pointer')
        .on('mouseenter', function (event, d: any) {
          if (highlightOnHover) {
            d3.select(this).attr('fill', theme?.colors.primary || '#3b82f6').attr('opacity', 0.8);
          }
        })
        .on('mouseleave', function (event, d: any) {
          if (highlightOnHover) {
            const feature = features.find((f) => f.id === d.id || f.name === d.properties?.name);
            d3.select(this)
              .attr('fill', feature && variant === 'choropleth' ? colorScale(feature.value) : '#f3f4f6')
              .attr('opacity', 1);
          }
        });
    }

    // Render bubbles for bubble variant
    if (variant === 'bubble' || variant === 'point') {
      const bubbleGroup = g.append('g').attr('class', 'bubbles');

      const bubbles = bubbleGroup
        .selectAll('circle')
        .data(features.filter((f) => f.coordinates))
        .enter()
        .append('circle')
        .attr('cx', (d) => geoProjection(d.coordinates!)?.[0] || 0)
        .attr('cy', (d) => geoProjection(d.coordinates!)?.[1] || 0)
        .attr('r', (d) => bubbleSizeScale(d.value))
        .attr('fill', (d) => colorScale(d.value))
        .attr('stroke', theme?.colors.background || '#ffffff')
        .attr('stroke-width', 2)
        .attr('opacity', 0.7)
        .style('cursor', 'pointer');

      if (animation.enabled) {
        bubbles
          .attr('r', 0)
          .transition()
          .duration(animation.duration || 750)
          .delay((_, i) => i * 20)
          .attr('r', (d) => bubbleSizeScale(d.value));
      }

      bubbles
        .on('mouseenter', function (event, d) {
          d3.select(this).attr('opacity', 1).attr('stroke-width', 3);

          if (tooltip.enabled) {
            const rect = (this as SVGCircleElement).getBoundingClientRect();
            setTooltipData({
              feature: d,
              x: rect.left + rect.width / 2,
              y: rect.top,
            });
          }

          if (interactions.onHover) {
            interactions.onHover(d, event);
          }
        })
        .on('mouseleave', function (event, d) {
          d3.select(this).attr('opacity', 0.7).attr('stroke-width', 2);
          setTooltipData(null);

          if (interactions.onHover) {
            interactions.onHover(null, event);
          }
        })
        .on('click', function (event, d) {
          if (onFeatureClick) {
            onFeatureClick(d);
          }
          if (interactions.onClick) {
            interactions.onClick(d, event);
          }
        });
    }

    // Render legend
    if (legend.enabled) {
      renderLegend(svg, colorScale, minValue, maxValue, dimensions, theme);
    }
  }, [
    data,
    dimensions,
    colorScale,
    bubbleSizeScale,
    geoProjection,
    pathGenerator,
    loading,
    error,
    animation,
    legend,
    tooltip,
    theme,
    variant,
    enableZoom,
    showBorders,
    borderColor,
    highlightOnHover,
    features,
    minValue,
    maxValue,
    onFeatureClick,
    interactions,
    zoomTransform,
  ]);

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `geomap-${Date.now()}.${format}`,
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

      {tooltip.enabled && tooltipData && (
        <div
          className="absolute z-50 px-3 py-2 text-sm bg-gray-900 text-white rounded shadow-lg pointer-events-none"
          style={{
            left: tooltipData.x,
            top: tooltipData.y - 10,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="font-semibold">{tooltipData.feature.name}</div>
          <div>Value: {formatNumber(tooltipData.feature.value, 2)}</div>
        </div>
      )}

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

const renderLegend = (
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  colorScale: d3.ScaleSequential<string>,
  min: number,
  max: number,
  dimensions: any,
  theme?: any
) => {
  const legendWidth = 20;
  const legendHeight = 150;
  const legendX = dimensions.width - legendWidth - 40;
  const legendY = 40;

  const legendGroup = svg.append('g').attr('class', 'legend');

  const defs = svg.append('defs');
  const gradient = defs
    .append('linearGradient')
    .attr('id', 'geo-legend-gradient')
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

  legendGroup
    .append('rect')
    .attr('x', legendX)
    .attr('y', legendY)
    .attr('width', legendWidth)
    .attr('height', legendHeight)
    .style('fill', 'url(#geo-legend-gradient)')
    .attr('stroke', theme?.colors.border || '#e5e7eb');

  const legendScale = d3.scaleLinear().domain([min, max]).range([legendHeight, 0]);
  const legendAxis = d3.axisRight(legendScale).ticks(5);

  legendGroup
    .append('g')
    .attr('transform', `translate(${legendX + legendWidth},${legendY})`)
    .call(legendAxis)
    .selectAll('text')
    .attr('fill', theme?.colors.text || '#374151');
};

export default GeoMap;
