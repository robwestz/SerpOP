/**
 * Gauge Chart Component
 * D3-based gauge visualization with configurable zones and needle indicator
 */

'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import type { BaseChartProps, GaugeData, GaugeConfig } from '../../types';
import { getChartDimensions, getInnerDimensions, formatNumber } from '../../utils/chart-helpers';

export interface GaugeChartProps extends BaseChartProps<GaugeData, GaugeConfig> {}

export const GaugeChart: React.FC<GaugeChartProps> = ({
  data,
  config = {},
  dimensions: customDimensions,
  animation = { enabled: true, duration: 1000 },
  theme,
  className = '',
  loading = false,
  error = null,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const {
    variant = 'semi',
    startAngle = -90,
    endAngle = 90,
    showNeedle = true,
    showValue = true,
    showZones = true,
    needleColor = '#374151',
    backgroundColor = '#e5e7eb',
    arcWidth = 30,
  } = config;

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, customDimensions),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions(dimensions);
  const radius = Math.min(innerWidth, innerHeight) / 2 - arcWidth;

  // Default zones if not provided
  const zones = data.zones || [
    { min: data.min, max: data.max * 0.33, color: '#ef4444', label: 'Low' },
    { min: data.max * 0.33, max: data.max * 0.67, color: '#f59e0b', label: 'Medium' },
    { min: data.max * 0.67, max: data.max, color: '#10b981', label: 'High' },
  ];

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const centerX = (dimensions.margin?.left || 0) + innerWidth / 2;
    const centerY =
      variant === 'semi'
        ? (dimensions.margin?.top || 0) + innerHeight - 20
        : (dimensions.margin?.top || 0) + innerHeight / 2;

    const g = svg.append('g').attr('transform', `translate(${centerX},${centerY})`);

    // Convert angles to radians
    const startAngleRad = (startAngle * Math.PI) / 180;
    const endAngleRad = (endAngle * Math.PI) / 180;

    // Arc generator
    const arc = d3
      .arc()
      .innerRadius(radius - arcWidth)
      .outerRadius(radius)
      .startAngle(startAngleRad)
      .cornerRadius(4);

    // Background arc
    g.append('path')
      .datum({ endAngle: endAngleRad })
      .attr('d', arc as any)
      .attr('fill', backgroundColor);

    // Zone arcs
    if (showZones) {
      zones.forEach((zone) => {
        const zoneStartAngle =
          startAngleRad + ((zone.min - data.min) / (data.max - data.min)) * (endAngleRad - startAngleRad);
        const zoneEndAngle =
          startAngleRad + ((zone.max - data.min) / (data.max - data.min)) * (endAngleRad - startAngleRad);

        const zonePath = g
          .append('path')
          .datum({ startAngle: zoneStartAngle, endAngle: zoneEndAngle })
          .attr(
            'd',
            d3
              .arc()
              .innerRadius(radius - arcWidth)
              .outerRadius(radius)
              .startAngle((d: any) => d.startAngle)
              .endAngle((d: any) => d.endAngle)
              .cornerRadius(4) as any
          )
          .attr('fill', zone.color);

        if (animation.enabled) {
          zonePath
            .style('opacity', 0)
            .transition()
            .duration(animation.duration || 1000)
            .style('opacity', 1);
        }
      });
    }

    // Value indicator arc
    const valueAngle =
      startAngleRad +
      ((Math.min(Math.max(data.value, data.min), data.max) - data.min) / (data.max - data.min)) *
        (endAngleRad - startAngleRad);

    // Needle
    if (showNeedle) {
      const needleLength = radius - arcWidth / 2;
      const needleWidth = 6;

      const needlePath = `
        M ${-needleWidth / 2} 0
        L 0 ${-needleLength}
        L ${needleWidth / 2} 0
        A ${needleWidth / 2} ${needleWidth / 2} 0 1 1 ${-needleWidth / 2} 0
      `;

      const needle = g
        .append('path')
        .attr('d', needlePath)
        .attr('fill', needleColor)
        .attr('stroke', theme?.colors.background || '#ffffff')
        .attr('stroke-width', 1);

      if (animation.enabled) {
        needle
          .attr('transform', `rotate(${(startAngle * 180) / Math.PI})`)
          .transition()
          .duration(animation.duration || 1000)
          .attr('transform', `rotate(${(valueAngle * 180) / Math.PI})`);
      } else {
        needle.attr('transform', `rotate(${(valueAngle * 180) / Math.PI})`);
      }

      // Center circle
      g.append('circle')
        .attr('r', 8)
        .attr('fill', needleColor)
        .attr('stroke', theme?.colors.background || '#ffffff')
        .attr('stroke-width', 2);
    }

    // Value text
    if (showValue) {
      const valueText = g
        .append('text')
        .attr('y', variant === 'semi' ? -radius / 2 : 0)
        .attr('text-anchor', 'middle')
        .attr('font-size', 32)
        .attr('font-weight', 'bold')
        .attr('fill', theme?.colors.text || '#374151');

      if (animation.enabled) {
        valueText
          .text('0')
          .transition()
          .duration(animation.duration || 1000)
          .tween('text', function () {
            const interpolate = d3.interpolate(0, data.value);
            return function (t) {
              d3.select(this).text(formatNumber(interpolate(t), 0));
            };
          });
      } else {
        valueText.text(formatNumber(data.value, 0));
      }

      // Label
      if (data.label) {
        g.append('text')
          .attr('y', variant === 'semi' ? -radius / 2 + 30 : 20)
          .attr('text-anchor', 'middle')
          .attr('font-size', 14)
          .attr('fill', theme?.colors.text || '#6b7280')
          .text(data.label);
      }
    }

    // Min/Max labels
    const minLabelX = Math.cos(startAngleRad) * (radius + 15);
    const minLabelY = Math.sin(startAngleRad) * (radius + 15);

    g.append('text')
      .attr('x', minLabelX)
      .attr('y', minLabelY)
      .attr('text-anchor', minLabelX < 0 ? 'end' : 'start')
      .attr('font-size', 12)
      .attr('fill', theme?.colors.text || '#6b7280')
      .text(formatNumber(data.min, 0));

    const maxLabelX = Math.cos(endAngleRad) * (radius + 15);
    const maxLabelY = Math.sin(endAngleRad) * (radius + 15);

    g.append('text')
      .attr('x', maxLabelX)
      .attr('y', maxLabelY)
      .attr('text-anchor', maxLabelX < 0 ? 'end' : 'start')
      .attr('font-size', 12)
      .attr('fill', theme?.colors.text || '#6b7280')
      .text(formatNumber(data.max, 0));
  }, [
    data,
    dimensions,
    zones,
    loading,
    error,
    animation,
    theme,
    variant,
    startAngle,
    endAngle,
    showNeedle,
    showValue,
    showZones,
    needleColor,
    backgroundColor,
    arcWidth,
    radius,
    innerWidth,
    innerHeight,
  ]);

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
      <svg ref={svgRef} width={dimensions.width} height={dimensions.height} />
    </div>
  );
};

export default GaugeChart;
