/**
 * Radar Chart Component
 * D3-based radar/spider chart for multi-dimensional data visualization
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type { BaseChartProps, RadarData, RadarConfig, RadarSeries } from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateColorPalette, adjustOpacity } from '../../utils/color-utils';

export interface RadarChartProps extends BaseChartProps<RadarData, RadarConfig> {
  onSeriesClick?: (series: RadarSeries) => void;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  data,
  config = {},
  dimensions: customDimensions,
  animation = { enabled: true, duration: 750 },
  legend = { enabled: true },
  tooltip = { enabled: true },
  theme,
  className = '',
  loading = false,
  error = null,
  interactions = {},
  onExport,
  onSeriesClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<any>(null);

  const {
    levels = 5,
    maxValue,
    labelFactor = 1.15,
    wrapWidth = 60,
    opacityArea = 0.35,
    dotRadius = 4,
    opacityCircles = 0.1,
    strokeWidth = 2,
    roundStrokes = true,
  } = config;

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, customDimensions),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions(dimensions);
  const radius = Math.min(innerWidth, innerHeight) / 2;

  const colorPalette = useMemo(
    () => generateColorPalette(data.series.length, 'categorical'),
    [data.series.length]
  );

  const angleSlice = (Math.PI * 2) / data.axes.length;
  const maxVal = maxValue || d3.max(data.axes, (d) => d.max) || 100;

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    const { margin } = dimensions;

    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr(
        'transform',
        `translate(${(margin?.left || 0) + innerWidth / 2},${(margin?.top || 0) + innerHeight / 2})`
      );

    // Draw circular grid
    const gridGroup = g.append('g').attr('class', 'grid');

    for (let i = 0; i < levels; i++) {
      const levelRadius = (radius / levels) * (i + 1);

      gridGroup
        .append('circle')
        .attr('r', levelRadius)
        .attr('fill', 'none')
        .attr('stroke', theme?.colors.grid || '#e5e7eb')
        .attr('stroke-width', 1)
        .attr('opacity', opacityCircles);

      // Level labels
      gridGroup
        .append('text')
        .attr('x', 4)
        .attr('y', -levelRadius)
        .attr('fill', theme?.colors.text || '#6b7280')
        .attr('font-size', 10)
        .text(formatNumber((maxVal / levels) * (i + 1), 0));
    }

    // Draw axes
    const axesGroup = g.append('g').attr('class', 'axes');

    data.axes.forEach((axis, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      // Axis line
      axesGroup
        .append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', x)
        .attr('y2', y)
        .attr('stroke', theme?.colors.grid || '#e5e7eb')
        .attr('stroke-width', 1);

      // Axis label
      const labelX = Math.cos(angle) * radius * labelFactor;
      const labelY = Math.sin(angle) * radius * labelFactor;

      axesGroup
        .append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 12)
        .attr('font-weight', 'bold')
        .attr('fill', theme?.colors.text || '#374151')
        .text(axis.name);
    });

    // Draw series
    const seriesGroup = g.append('g').attr('class', 'series');

    data.series.forEach((series, seriesIdx) => {
      const color = series.color || colorPalette[seriesIdx];

      // Calculate points
      const points = series.data.map((d, i) => {
        const axisIndex = data.axes.findIndex((a) => a.name === d.axis);
        const angle = angleSlice * axisIndex - Math.PI / 2;
        const value = Math.min(d.value, maxVal);
        const r = (value / maxVal) * radius;

        return {
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r,
          value: d.value,
          axis: d.axis,
        };
      });

      // Area path
      const radarLine = d3
        .lineRadial<any>()
        .radius((d) => (d.value / maxVal) * radius)
        .angle((_, i) => angleSlice * i);

      if (roundStrokes) {
        radarLine.curve(d3.curveCardinalClosed);
      }

      const areaPath = seriesGroup
        .append('path')
        .datum(series.data)
        .attr('class', `radar-area-${seriesIdx}`)
        .attr('d', radarLine as any)
        .attr('fill', adjustOpacity(color, opacityArea))
        .attr('stroke', color)
        .attr('stroke-width', strokeWidth)
        .style('cursor', 'pointer');

      if (animation.enabled) {
        areaPath
          .style('opacity', 0)
          .transition()
          .duration(animation.duration || 750)
          .delay(seriesIdx * 100)
          .style('opacity', 1);
      }

      // Data points
      const dotsGroup = seriesGroup.append('g').attr('class', `dots-${seriesIdx}`);

      const dots = dotsGroup
        .selectAll('circle')
        .data(points)
        .enter()
        .append('circle')
        .attr('cx', (d) => d.x)
        .attr('cy', (d) => d.y)
        .attr('r', dotRadius)
        .attr('fill', color)
        .attr('stroke', theme?.colors.background || '#ffffff')
        .attr('stroke-width', 2)
        .style('cursor', 'pointer');

      if (animation.enabled) {
        dots
          .attr('r', 0)
          .transition()
          .duration(animation.duration || 750)
          .delay((_, i) => seriesIdx * 100 + i * 50)
          .attr('r', dotRadius);
      }

      // Interactions
      areaPath
        .on('mouseenter', function (event) {
          d3.select(this).attr('opacity', 1);

          if (interactions.onHover) {
            interactions.onHover(series, event);
          }
        })
        .on('mouseleave', function (event) {
          d3.select(this).attr('opacity', opacityArea);

          if (interactions.onHover) {
            interactions.onHover(null, event);
          }
        })
        .on('click', function (event) {
          if (onSeriesClick) {
            onSeriesClick(series);
          }
          if (interactions.onClick) {
            interactions.onClick(series, event);
          }
        });

      dots
        .on('mouseenter', function (event, d) {
          d3.select(this).attr('r', dotRadius * 1.5);

          if (tooltip.enabled) {
            const rect = (this as SVGCircleElement).getBoundingClientRect();
            setTooltipData({
              series: series.name,
              axis: d.axis,
              value: d.value,
              x: rect.left + rect.width / 2,
              y: rect.top,
            });
          }
        })
        .on('mouseleave', function () {
          d3.select(this).attr('r', dotRadius);
          setTooltipData(null);
        });
    });

    // Legend
    if (legend.enabled) {
      const legendGroup = svg.append('g').attr('class', 'legend');

      data.series.forEach((series, i) => {
        const legendItem = legendGroup
          .append('g')
          .attr('transform', `translate(${dimensions.width - 120}, ${20 + i * 25})`);

        legendItem
          .append('rect')
          .attr('width', 15)
          .attr('height', 15)
          .attr('fill', series.color || colorPalette[i]);

        legendItem
          .append('text')
          .attr('x', 20)
          .attr('y', 12)
          .attr('font-size', 12)
          .attr('fill', theme?.colors.text || '#374151')
          .text(series.name);
      });
    }
  }, [
    data,
    dimensions,
    colorPalette,
    loading,
    error,
    animation,
    legend,
    tooltip,
    theme,
    levels,
    maxVal,
    labelFactor,
    opacityArea,
    dotRadius,
    strokeWidth,
    roundStrokes,
    angleSlice,
    radius,
    onSeriesClick,
    interactions,
  ]);

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `radar-${Date.now()}.${format}`,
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
          <div className="font-semibold">{tooltipData.series}</div>
          <div>{tooltipData.axis}: {formatNumber(tooltipData.value, 2)}</div>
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

export default RadarChart;
