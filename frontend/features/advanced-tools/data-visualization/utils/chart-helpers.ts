/**
 * Chart Helpers - Common utility functions for chart components
 */

import * as d3 from 'd3';
import type {
  ChartDimensions,
  ChartTheme,
  ExportOptions,
  ExportResult,
} from '../types';

// ============================================================================
// Dimension Utilities
// ============================================================================

export const getChartDimensions = (
  containerRef: React.RefObject<HTMLDivElement>,
  customDimensions?: Partial<ChartDimensions>
): ChartDimensions => {
  const container = containerRef.current;
  const defaultMargin = { top: 20, right: 20, bottom: 40, left: 60 };

  if (!container) {
    return {
      width: customDimensions?.width || 600,
      height: customDimensions?.height || 400,
      margin: { ...defaultMargin, ...customDimensions?.margin },
    };
  }

  const rect = container.getBoundingClientRect();
  return {
    width: customDimensions?.width || rect.width || 600,
    height: customDimensions?.height || rect.height || 400,
    margin: { ...defaultMargin, ...customDimensions?.margin },
  };
};

export const getInnerDimensions = (dimensions: ChartDimensions) => {
  const { width, height, margin } = dimensions;
  return {
    width: width - (margin?.left || 0) - (margin?.right || 0),
    height: height - (margin?.top || 0) - (margin?.bottom || 0),
  };
};

export const calculateAspectRatio = (width: number, height: number): number => {
  return width / height;
};

export const maintainAspectRatio = (
  width: number,
  aspectRatio: number
): { width: number; height: number } => {
  return {
    width,
    height: width / aspectRatio,
  };
};

// ============================================================================
// Scale Utilities
// ============================================================================

export const createLinearScale = (
  domain: [number, number],
  range: [number, number]
) => {
  return d3.scaleLinear().domain(domain).range(range);
};

export const createBandScale = (domain: string[], range: [number, number]) => {
  return d3.scaleBand().domain(domain).range(range).padding(0.1);
};

export const createTimeScale = (
  domain: [Date, Date],
  range: [number, number]
) => {
  return d3.scaleTime().domain(domain).range(range);
};

export const createLogScale = (
  domain: [number, number],
  range: [number, number]
) => {
  return d3.scaleLog().domain(domain).range(range);
};

export const createColorScale = (
  domain: any[],
  colors: string[]
) => {
  return d3.scaleOrdinal<string>().domain(domain.map(String)).range(colors);
};

// ============================================================================
// Formatter Utilities
// ============================================================================

export const formatNumber = (value: number, decimals: number = 0): string => {
  return d3.format(`.${decimals}f`)(value);
};

export const formatCompact = (value: number): string => {
  return d3.format('.2s')(value);
};

export const formatPercent = (value: number, decimals: number = 1): string => {
  return d3.format(`.${decimals}%`)(value);
};

export const formatCurrency = (value: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(value);
};

export const formatDate = (date: Date, format: string = '%Y-%m-%d'): string => {
  return d3.timeFormat(format)(date);
};

export const formatDuration = (milliseconds: number): string => {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
};

// ============================================================================
// Data Utilities
// ============================================================================

export const getDataExtent = (data: number[]): [number, number] => {
  return d3.extent(data) as [number, number];
};

export const getDataDomain = (
  data: any[],
  accessor: (d: any) => number
): [number, number] => {
  return d3.extent(data, accessor) as [number, number];
};

export const groupBy = <T>(
  data: T[],
  key: keyof T | ((d: T) => string)
): Map<string, T[]> => {
  const groups = new Map<string, T[]>();

  data.forEach((item) => {
    const groupKey = typeof key === 'function' ? key(item) : String(item[key]);
    if (!groups.has(groupKey)) {
      groups.set(groupKey, []);
    }
    groups.get(groupKey)!.push(item);
  });

  return groups;
};

export const aggregateData = <T>(
  data: T[],
  key: keyof T | ((d: T) => string),
  value: keyof T | ((d: T) => number),
  aggregation: 'sum' | 'avg' | 'min' | 'max' | 'count' = 'sum'
): Array<{ key: string; value: number }> => {
  const grouped = groupBy(data, key);
  const result: Array<{ key: string; value: number }> = [];

  grouped.forEach((items, groupKey) => {
    const values = items.map((item) =>
      typeof value === 'function' ? value(item) : Number(item[value])
    );

    let aggregatedValue: number;
    switch (aggregation) {
      case 'sum':
        aggregatedValue = d3.sum(values);
        break;
      case 'avg':
        aggregatedValue = d3.mean(values) || 0;
        break;
      case 'min':
        aggregatedValue = d3.min(values) || 0;
        break;
      case 'max':
        aggregatedValue = d3.max(values) || 0;
        break;
      case 'count':
        aggregatedValue = values.length;
        break;
    }

    result.push({ key: groupKey, value: aggregatedValue });
  });

  return result;
};

// ============================================================================
// Animation Utilities
// ============================================================================

export const getTransition = (
  duration: number = 750,
  easing: string = 'cubic-in-out'
) => {
  const easingFunc = getEasingFunction(easing);
  return d3.transition().duration(duration).ease(easingFunc);
};

export const getEasingFunction = (easing: string) => {
  const easings: Record<string, any> = {
    'linear': d3.easeLinear,
    'quad-in': d3.easeQuadIn,
    'quad-out': d3.easeQuadOut,
    'quad-in-out': d3.easeQuadInOut,
    'cubic-in': d3.easeCubicIn,
    'cubic-out': d3.easeCubicOut,
    'cubic-in-out': d3.easeCubicInOut,
    'sin-in': d3.easeSinIn,
    'sin-out': d3.easeSinOut,
    'sin-in-out': d3.easeSinInOut,
    'exp-in': d3.easeExpIn,
    'exp-out': d3.easeExpOut,
    'exp-in-out': d3.easeExpInOut,
    'circle-in': d3.easeCircleIn,
    'circle-out': d3.easeCircleOut,
    'circle-in-out': d3.easeCircleInOut,
    'bounce-in': d3.easeBounceIn,
    'bounce-out': d3.easeBounceOut,
    'bounce-in-out': d3.easeBounceInOut,
  };

  return easings[easing] || d3.easeCubicInOut;
};

// ============================================================================
// Export Utilities
// ============================================================================

export const exportToSVG = async (
  svgElement: SVGElement,
  options: ExportOptions
): Promise<ExportResult> => {
  try {
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml' });

    return {
      success: true,
      data: blob,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed',
    };
  }
};

export const exportToPNG = async (
  svgElement: SVGElement,
  options: ExportOptions
): Promise<ExportResult> => {
  try {
    const { width = 800, height = 600, scale = 2, quality = 0.95 } = options;

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.width = width * scale;
    img.height = height * scale;

    return new Promise((resolve) => {
      img.onload = () => {
        ctx.fillStyle = options.backgroundColor || 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            resolve({
              success: true,
              data: blob || undefined,
            });
          },
          'image/png',
          quality
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({
          success: false,
          error: 'Failed to load image',
        });
      };

      img.src = url;
    });
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed',
    };
  }
};

export const downloadFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ============================================================================
// Accessibility Utilities
// ============================================================================

export const generateAriaLabel = (
  type: string,
  data: any,
  value?: number
): string => {
  if (value !== undefined) {
    return `${type}: ${data}, value: ${value}`;
  }
  return `${type}: ${data}`;
};

export const addKeyboardNavigation = (
  element: SVGElement | HTMLElement,
  onEnter?: () => void,
  onEscape?: () => void
) => {
  element.setAttribute('tabindex', '0');

  element.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && onEnter) {
      onEnter();
    }
    if (event.key === 'Escape' && onEscape) {
      onEscape();
    }
  });
};

// ============================================================================
// Theme Utilities
// ============================================================================

export const getThemeColors = (theme?: ChartTheme): string[] => {
  if (!theme) {
    return [
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#8b5cf6',
      '#ec4899',
      '#06b6d4',
      '#84cc16',
    ];
  }

  return theme.colors.palette || [
    theme.colors.primary || '#3b82f6',
    theme.colors.secondary || '#10b981',
    theme.colors.accent || '#f59e0b',
  ];
};

export const getContrastColor = (backgroundColor: string): string => {
  const color = d3.color(backgroundColor);
  if (!color) return '#000000';

  const { r, g, b } = color.rgb();
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return luminance > 0.5 ? '#000000' : '#ffffff';
};

// ============================================================================
// Tooltip Utilities
// ============================================================================

export const positionTooltip = (
  event: React.MouseEvent,
  tooltipElement: HTMLElement
) => {
  const tooltipRect = tooltipElement.getBoundingClientRect();
  const margin = 10;

  let left = event.clientX + margin;
  let top = event.clientY + margin;

  // Adjust if tooltip goes off screen
  if (left + tooltipRect.width > window.innerWidth) {
    left = event.clientX - tooltipRect.width - margin;
  }

  if (top + tooltipRect.height > window.innerHeight) {
    top = event.clientY - tooltipRect.height - margin;
  }

  tooltipElement.style.left = `${left}px`;
  tooltipElement.style.top = `${top}px`;
};
