/**
 * Sparkline Chart Component
 * Compact trend visualization for inline display
 */

'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import type { BaseChartProps, SparklineData, SparklineConfig } from '../../types';
import { getChartDimensions, getInnerDimensions } from '../../utils/chart-helpers';

export interface SparklineChartProps extends BaseChartProps<SparklineData, SparklineConfig> {}

export const SparklineChart: React.FC<SparklineChartProps> = ({
  data,
  config = {},
  dimensions: customDimensions,
  animation = { enabled: true, duration: 500 },
  theme,
  className = '',
  loading = false,
  error = null,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const {
    variant = 'line',
    showPoints = false,
    showArea = false,
    lineWidth = 2,
    pointRadius = 3,
    color: configColor,
    positiveColor = '#10b981',
    negativeColor = '#ef4444',
  } = config;

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, { width: 100, height: 30, ...customDimensions }),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions({
    ...dimensions,
    margin: { top: 2, right: 2, bottom: 2, left: 2 },
  });

  const color = configColor || data.color || theme?.colors.primary || '#3b82f6';

  useEffect(() => {
    if (!svgRef.current || loading || error || data.values.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', 'translate(2,2)');

    const values = data.values;

    // Scales
    const xScale = d3
      .scaleLinear()
      .domain([0, values.length - 1])
      .range([0, innerWidth]);

    const yExtent = d3.extent(values) as [number, number];
    const yScale = d3
      .scaleLinear()
      .domain(yExtent)
      .range([innerHeight, 0])
      .nice();

    if (variant === 'line' || variant === 'area') {
      // Line generator
      const line = d3
        .line<number>()
        .x((_, i) => xScale(i))
        .y((d) => yScale(d))
        .curve(d3.curveMonotoneX);

      // Area generator
      if (showArea || variant === 'area') {
        const area = d3
          .area<number>()
          .x((_, i) => xScale(i))
          .y0(innerHeight)
          .y1((d) => yScale(d))
          .curve(d3.curveMonotoneX);

        const areaPath = g
          .append('path')
          .datum(values)
          .attr('d', area)
          .attr('fill', color)
          .attr('opacity', 0.2);

        if (animation.enabled) {
          areaPath.style('opacity', 0).transition().duration(animation.duration || 500).style('opacity', 0.2);
        }
      }

      // Line
      const linePath = g
        .append('path')
        .datum(values)
        .attr('d', line)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', lineWidth)
        .attr('stroke-linecap', 'round');

      if (animation.enabled) {
        const totalLength = (linePath.node() as SVGPathElement).getTotalLength();
        linePath
          .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
          .attr('stroke-dashoffset', totalLength)
          .transition()
          .duration(animation.duration || 500)
          .attr('stroke-dashoffset', 0)
          .on('end', function () {
            d3.select(this).attr('stroke-dasharray', 'none');
          });
      }

      // Points
      if (showPoints) {
        const points = g
          .selectAll('circle')
          .data(values)
          .enter()
          .append('circle')
          .attr('cx', (_, i) => xScale(i))
          .attr('cy', (d) => yScale(d))
          .attr('r', pointRadius)
          .attr('fill', color)
          .attr('stroke', theme?.colors.background || '#ffffff')
          .attr('stroke-width', 1);

        if (animation.enabled) {
          points
            .attr('r', 0)
            .transition()
            .duration(animation.duration || 500)
            .delay((_, i) => i * 20)
            .attr('r', pointRadius);
        }
      }
    } else if (variant === 'bar') {
      const barWidth = innerWidth / values.length;

      const bars = g
        .selectAll('rect')
        .data(values)
        .enter()
        .append('rect')
        .attr('x', (_, i) => xScale(i) - barWidth / 2)
        .attr('y', (d) => yScale(Math.max(0, d)))
        .attr('width', barWidth * 0.8)
        .attr('height', (d) => Math.abs(yScale(d) - yScale(0)))
        .attr('fill', color);

      if (animation.enabled) {
        bars
          .attr('height', 0)
          .attr('y', innerHeight)
          .transition()
          .duration(animation.duration || 500)
          .delay((_, i) => i * 20)
          .attr('y', (d) => yScale(Math.max(0, d)))
          .attr('height', (d) => Math.abs(yScale(d) - yScale(0)));
      }
    } else if (variant === 'winloss') {
      const barWidth = innerWidth / values.length;
      const midY = innerHeight / 2;

      const bars = g
        .selectAll('rect')
        .data(values)
        .enter()
        .append('rect')
        .attr('x', (_, i) => xScale(i) - barWidth / 2)
        .attr('y', (d) => (d >= 0 ? 0 : midY))
        .attr('width', barWidth * 0.8)
        .attr('height', midY)
        .attr('fill', (d) => (d >= 0 ? positiveColor : negativeColor));

      if (animation.enabled) {
        bars
          .attr('height', 0)
          .transition()
          .duration(animation.duration || 500)
          .delay((_, i) => i * 20)
          .attr('height', midY);
      }
    }
  }, [
    data,
    dimensions,
    loading,
    error,
    animation,
    theme,
    variant,
    showPoints,
    showArea,
    lineWidth,
    pointRadius,
    color,
    positiveColor,
    negativeColor,
    innerWidth,
    innerHeight,
  ]);

  if (error) {
    return <div className={`text-red-500 text-xs ${className}`}>Error</div>;
  }

  if (loading) {
    return <div className={`text-gray-400 text-xs ${className}`}>Loading...</div>;
  }

  return (
    <div ref={containerRef} className={`inline-block ${className}`}>
      <svg ref={svgRef} width={dimensions.width} height={dimensions.height} />
    </div>
  );
};

export default SparklineChart;
