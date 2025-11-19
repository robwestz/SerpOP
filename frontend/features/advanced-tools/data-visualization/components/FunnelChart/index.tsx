/**
 * Funnel Chart Component
 * D3-based conversion funnel visualization with drop-off analysis
 */

'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import type { BaseChartProps, FunnelData, FunnelConfig, FunnelStage } from '../../types';
import {
  getChartDimensions,
  getInnerDimensions,
  formatNumber,
  formatPercent,
  exportToSVG,
  exportToPNG,
  downloadFile,
} from '../../utils/chart-helpers';
import { generateColorPalette, getContrastColor } from '../../utils/color-utils';

export interface FunnelChartProps extends BaseChartProps<FunnelData, FunnelConfig> {
  onStageClick?: (stage: FunnelStage) => void;
}

export const FunnelChart: React.FC<FunnelChartProps> = ({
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
  onStageClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltipData, setTooltipData] = useState<{
    stage: FunnelStage;
    x: number;
    y: number;
  } | null>(null);

  const {
    orientation = 'vertical',
    showLabels = true,
    showPercentages = true,
    showDropOff = true,
    curved = false,
    comparison = false,
  } = config;

  const dimensions = useMemo(
    () => getChartDimensions(containerRef, customDimensions),
    [customDimensions]
  );

  const { width: innerWidth, height: innerHeight } = getInnerDimensions(dimensions);

  const colorPalette = useMemo(
    () => generateColorPalette(data.stages.length, 'sequential'),
    [data.stages.length]
  );

  useEffect(() => {
    if (!svgRef.current || loading || error) return;

    const svg = d3.select(svgRef.current);
    const { margin } = dimensions;

    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin?.left || 0},${margin?.top || 0})`);

    const stages = data.stages;
    const maxValue = d3.max(stages, (d) => d.value) || 100;

    // Calculate positions and dimensions
    const stageHeight = innerHeight / stages.length;
    const isVertical = orientation === 'vertical';

    stages.forEach((stage, i) => {
      const widthRatio = stage.value / maxValue;
      const width = innerWidth * widthRatio;
      const x = (innerWidth - width) / 2;
      const y = i * stageHeight;

      const stageGroup = g.append('g').attr('class', `stage-${i}`);

      // Draw trapezoid or rectangle
      const points = curved
        ? calculateCurvedPoints(x, y, width, stageHeight, i, stages.length)
        : calculateTrapezoidPoints(x, y, width, stageHeight, i, stages.length, maxValue, stages);

      const path = stageGroup
        .append('path')
        .attr('d', points)
        .attr('fill', stage.color || colorPalette[i])
        .attr('stroke', theme?.colors.background || '#ffffff')
        .attr('stroke-width', 2)
        .style('cursor', 'pointer');

      if (animation.enabled) {
        path
          .style('opacity', 0)
          .transition()
          .duration(animation.duration || 750)
          .delay(i * 100)
          .style('opacity', 1);
      }

      // Labels
      if (showLabels) {
        stageGroup
          .append('text')
          .attr('x', innerWidth / 2)
          .attr('y', y + stageHeight / 2)
          .attr('text-anchor', 'middle')
          .attr('dominant-baseline', 'middle')
          .attr('font-size', 14)
          .attr('font-weight', 'bold')
          .attr('fill', getContrastColor(stage.color || colorPalette[i]))
          .text(stage.name);

        stageGroup
          .append('text')
          .attr('x', innerWidth / 2)
          .attr('y', y + stageHeight / 2 + 18)
          .attr('text-anchor', 'middle')
          .attr('font-size', 12)
          .attr('fill', getContrastColor(stage.color || colorPalette[i]))
          .text(formatNumber(stage.value, 0));

        if (showPercentages && stage.percentage) {
          stageGroup
            .append('text')
            .attr('x', innerWidth / 2)
            .attr('y', y + stageHeight / 2 + 32)
            .attr('text-anchor', 'middle')
            .attr('font-size', 10)
            .attr('fill', getContrastColor(stage.color || colorPalette[i]))
            .text(`${formatNumber(stage.percentage, 1)}%`);
        }
      }

      // Drop-off indicators
      if (showDropOff && i < stages.length - 1 && stage.dropOff) {
        stageGroup
          .append('text')
          .attr('x', innerWidth + 20)
          .attr('y', y + stageHeight)
          .attr('font-size', 10)
          .attr('fill', '#ef4444')
          .text(`-${formatNumber(stage.dropOff, 0)}`);
      }

      // Interactions
      path
        .on('mouseenter', function (event) {
          d3.select(this).attr('opacity', 0.8);

          if (tooltip.enabled) {
            const rect = (this as SVGPathElement).getBoundingClientRect();
            setTooltipData({
              stage,
              x: rect.left + rect.width / 2,
              y: rect.top,
            });
          }

          if (interactions.onHover) {
            interactions.onHover(stage, event);
          }
        })
        .on('mouseleave', function (event) {
          d3.select(this).attr('opacity', 1);
          setTooltipData(null);

          if (interactions.onHover) {
            interactions.onHover(null, event);
          }
        })
        .on('click', function (event) {
          if (onStageClick) {
            onStageClick(stage);
          }
          if (interactions.onClick) {
            interactions.onClick(stage, event);
          }
        });
    });
  }, [
    data,
    dimensions,
    colorPalette,
    loading,
    error,
    animation,
    tooltip,
    theme,
    orientation,
    showLabels,
    showPercentages,
    showDropOff,
    curved,
    onStageClick,
    interactions,
    innerWidth,
    innerHeight,
  ]);

  const handleExport = async (format: 'png' | 'svg') => {
    if (!svgRef.current) return;

    const exportOptions = {
      format,
      filename: `funnel-${Date.now()}.${format}`,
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
          <div className="font-semibold">{tooltipData.stage.name}</div>
          <div>Count: {formatNumber(tooltipData.stage.value, 0)}</div>
          {tooltipData.stage.percentage && (
            <div>Conversion: {formatPercent(tooltipData.stage.percentage / 100, 1)}</div>
          )}
          {tooltipData.stage.dropOff && (
            <div className="text-red-400">Drop-off: {formatNumber(tooltipData.stage.dropOff, 0)}</div>
          )}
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

const calculateTrapezoidPoints = (
  x: number,
  y: number,
  width: number,
  height: number,
  index: number,
  totalStages: number,
  maxValue: number,
  stages: FunnelStage[]
): string => {
  const nextWidth = index < totalStages - 1 ? (stages[index + 1].value / maxValue) * width * (maxValue / stages[0].value) : width;
  const nextX = x + (width - nextWidth) / 2;

  return `
    M ${x} ${y}
    L ${x + width} ${y}
    L ${nextX + nextWidth} ${y + height}
    L ${nextX} ${y + height}
    Z
  `;
};

const calculateCurvedPoints = (
  x: number,
  y: number,
  width: number,
  height: number,
  index: number,
  totalStages: number
): string => {
  const nextWidth = width * 0.8;
  const nextX = x + (width - nextWidth) / 2;

  return `
    M ${x} ${y}
    Q ${x + width / 2} ${y - 5} ${x + width} ${y}
    L ${nextX + nextWidth} ${y + height}
    Q ${nextX + nextWidth / 2} ${y + height + 5} ${nextX} ${y + height}
    Z
  `;
};

export default FunnelChart;
