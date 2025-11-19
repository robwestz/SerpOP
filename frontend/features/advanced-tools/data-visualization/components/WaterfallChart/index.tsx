/**
 * Waterfall Chart Component
 * D3-based waterfall chart for financial and sequential data visualization
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type { BaseChartProps, WaterfallData, WaterfallConfig, WaterfallItem } from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';

export interface WaterfallChartProps extends BaseChartProps<WaterfallData, WaterfallConfig> {
  onItemClick?: (item: WaterfallItem) => void;
}

export const WaterfallChart: React.FC<WaterfallChartProps> = ({
  data,
  config = {},
  dimensions: customDimensions,
  animation = { enabled: true, duration: 750 },
  tooltip = { enabled: true },
  theme,
  className = '',
  loading = false,
  error = null,
  interactions = {},
  onExport,
  onItemClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<{
    item: WaterfallItem;
    x: number;
    y: number;
  } | null>(null);

  const {
    showConnectors = true,
    showLabels = true,
    showTotal = true,
    colorPositive = '#10b981',
    colorNegative = '#ef4444',
    colorTotal = '#3b82f6',
    colorStart = '#6b7280',
  } = config;

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, customDimensions),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions(dimensions);

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    const { margin } = dimensions;

    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin?.left || 0},${margin?.top || 0})`);

    const items = data.items;

    // Scales
    const xScale = d3
      .scaleBand()
      .domain(items.map((d) => d.name))
      .range([0, innerWidth])
      .padding(0.2);

    const allValues = items.flatMap((d) => [d.runningTotal || 0, (d.runningTotal || 0) - d.value]);
    const yScale = d3
      .scaleLinear()
      .domain([d3.min(allValues) || 0, d3.max(allValues) || 100])
      .nice()
      .range([innerHeight, 0]);

    // Axes
    const xAxis = d3.axisBottom(xScale);
    const yAxis = d3.axisLeft(yScale);

    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end')
      .attr('fill', theme?.colors.text || '#374151');

    g.append('g')
      .attr('class', 'y-axis')
      .call(yAxis)
      .selectAll('text')
      .attr('fill', theme?.colors.text || '#374151');

    // Bars
    const bars = g
      .selectAll('.bar')
      .data(items)
      .enter()
      .append('g')
      .attr('class', 'bar');

    const rects = bars
      .append('rect')
      .attr('x', (d) => xScale(d.name) || 0)
      .attr('y', (d) => {
        if (d.type === 'total' || d.type === 'start') {
          return yScale(d.runningTotal || 0);
        }
        return d.value >= 0
          ? yScale(d.runningTotal || 0)
          : yScale((d.runningTotal || 0) - d.value);
      })
      .attr('width', xScale.bandwidth())
      .attr('height', (d) => {
        if (d.type === 'total' || d.type === 'start') {
          return innerHeight - yScale(d.runningTotal || 0);
        }
        return Math.abs(yScale((d.runningTotal || 0) - d.value) - yScale(d.runningTotal || 0));
      })
      .attr('fill', (d) => {
        if (d.color) return d.color;
        if (d.type === 'start') return colorStart;
        if (d.type === 'total') return colorTotal;
        return d.value >= 0 ? colorPositive : colorNegative;
      })
      .attr('stroke', theme?.colors.border || '#ffffff')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer');

    if (animation.enabled) {
      rects
        .attr('height', 0)
        .attr('y', innerHeight)
        .transition()
        .duration(animation.duration || 750)
        .delay((_, i) => i * 100)
        .attr('y', (d) => {
          if (d.type === 'total' || d.type === 'start') {
            return yScale(d.runningTotal || 0);
          }
          return d.value >= 0
            ? yScale(d.runningTotal || 0)
            : yScale((d.runningTotal || 0) - d.value);
        })
        .attr('height', (d) => {
          if (d.type === 'total' || d.type === 'start') {
            return innerHeight - yScale(d.runningTotal || 0);
          }
          return Math.abs(yScale((d.runningTotal || 0) - d.value) - yScale(d.runningTotal || 0));
        });
    }

    // Connectors
    if (showConnectors) {
      items.forEach((d, i) => {
        if (i < items.length - 1 && d.type !== 'total') {
          const nextItem = items[i + 1];
          if (nextItem.type !== 'start') {
            g.append('line')
              .attr('x1', (xScale(d.name) || 0) + xScale.bandwidth())
              .attr('y1', yScale(d.runningTotal || 0))
              .attr('x2', xScale(nextItem.name) || 0)
              .attr('y2', yScale(d.runningTotal || 0))
              .attr('stroke', theme?.colors.grid || '#e5e7eb')
              .attr('stroke-width', 1)
              .attr('stroke-dasharray', '4,4');
          }
        }
      });
    }

    // Labels
    if (showLabels) {
      bars
        .append('text')
        .attr('x', (d) => (xScale(d.name) || 0) + xScale.bandwidth() / 2)
        .attr('y', (d) => {
          const y =
            d.type === 'total' || d.type === 'start'
              ? yScale(d.runningTotal || 0)
              : d.value >= 0
              ? yScale(d.runningTotal || 0)
              : yScale((d.runningTotal || 0) - d.value);
          return y - 5;
        })
        .attr('text-anchor', 'middle')
        .attr('font-size', 11)
        .attr('font-weight', 'bold')
        .attr('fill', theme?.colors.text || '#374151')
        .text((d) => formatNumber(d.value, 0));
    }

    // Interactions
    rects
      .on('mouseenter', function (event, d) {
        d3.select(this).attr('opacity', 0.8);

        if (tooltip.enabled) {
          const rect = (this as SVGRectElement).getBoundingClientRect();
          setTooltipData({
            item: d,
            x: rect.left + rect.width / 2,
            y: rect.top,
          });
        }

        if (interactions.onHover) {
          interactions.onHover(d, event);
        }
      })
      .on('mouseleave', function (event, d) {
        d3.select(this).attr('opacity', 1);
        setTooltipData(null);

        if (interactions.onHover) {
          interactions.onHover(null, event);
        }
      })
      .on('click', function (event, d) {
        if (onItemClick) {
          onItemClick(d);
        }
        if (interactions.onClick) {
          interactions.onClick(d, event);
        }
      });
  }, [
    data,
    dimensions,
    loading,
    error,
    animation,
    tooltip,
    theme,
    showConnectors,
    showLabels,
    colorPositive,
    colorNegative,
    colorTotal,
    colorStart,
    onItemClick,
    interactions,
    innerWidth,
    innerHeight,
  ]);

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `waterfall-${Date.now()}.${format}`,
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
          <div className="font-semibold">{tooltipData.item.name}</div>
          <div>Value: {formatNumber(tooltipData.item.value, 2)}</div>
          <div>Running Total: {formatNumber(tooltipData.item.runningTotal || 0, 2)}</div>
          <div className="text-xs mt-1 opacity-80">Type: {tooltipData.item.type}</div>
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

export default WaterfallChart;
