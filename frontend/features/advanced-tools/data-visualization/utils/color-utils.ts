/**
 * Color Utilities - Color generation and manipulation for visualizations
 */

import * as d3 from 'd3';
import type { ColorScheme } from '../types';

// ============================================================================
// Color Scheme Definitions
// ============================================================================

export const COLOR_SCHEMES = {
  // Categorical color schemes
  categorical: {
    default: [
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#8b5cf6',
      '#ec4899',
      '#06b6d4',
      '#84cc16',
      '#f97316',
      '#6366f1',
    ],
    pastel: [
      '#93c5fd',
      '#86efac',
      '#fcd34d',
      '#fca5a5',
      '#c4b5fd',
      '#f9a8d4',
      '#67e8f9',
      '#bef264',
    ],
    vibrant: [
      '#2563eb',
      '#059669',
      '#d97706',
      '#dc2626',
      '#7c3aed',
      '#db2777',
      '#0891b2',
      '#65a30d',
    ],
  },

  // Sequential color schemes
  sequential: {
    blue: ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a'],
    green: ['#d1fae5', '#6ee7b7', '#10b981', '#059669', '#064e3b'],
    orange: ['#fed7aa', '#fdba74', '#f59e0b', '#d97706', '#92400e'],
    purple: ['#e9d5ff', '#c4b5fd', '#8b5cf6', '#7c3aed', '#5b21b6'],
    red: ['#fecaca', '#fca5a5', '#ef4444', '#dc2626', '#991b1b'],
  },

  // Diverging color schemes
  diverging: {
    'red-blue': ['#ef4444', '#fca5a5', '#f3f4f6', '#93c5fd', '#3b82f6'],
    'green-red': ['#10b981', '#6ee7b7', '#f3f4f6', '#fca5a5', '#ef4444'],
    'purple-orange': ['#8b5cf6', '#c4b5fd', '#f3f4f6', '#fdba74', '#f59e0b'],
  },
};

// ============================================================================
// Color Generation
// ============================================================================

export const generateColorPalette = (
  count: number,
  scheme: ColorScheme = 'default'
): string[] => {
  if (scheme === 'categorical' || scheme === 'default') {
    const baseColors = COLOR_SCHEMES.categorical.default;
    if (count <= baseColors.length) {
      return baseColors.slice(0, count);
    }
    return interpolateColors(baseColors, count);
  }

  if (scheme === 'sequential') {
    return interpolateColors(COLOR_SCHEMES.sequential.blue, count);
  }

  if (scheme === 'diverging') {
    return interpolateColors(COLOR_SCHEMES.diverging['red-blue'], count);
  }

  return COLOR_SCHEMES.categorical.default.slice(0, count);
};

export const interpolateColors = (
  colors: string[],
  count: number
): string[] => {
  if (count <= colors.length) {
    return colors.slice(0, count);
  }

  const interpolator = d3.scaleLinear<string>()
    .domain(colors.map((_, i) => i * (count - 1) / (colors.length - 1)))
    .range(colors)
    .interpolate(d3.interpolateRgb);

  return Array.from({ length: count }, (_, i) => interpolator(i));
};

export const generateGradient = (
  startColor: string,
  endColor: string,
  steps: number
): string[] => {
  const interpolator = d3.interpolateRgb(startColor, endColor);
  return Array.from({ length: steps }, (_, i) => interpolator(i / (steps - 1)));
};

export const generateHeatmapColors = (
  min: number,
  max: number,
  scheme: 'blue' | 'green' | 'red' | 'purple' | 'custom' = 'blue',
  customColors?: string[]
): d3.ScaleSequential<string> => {
  const colors = customColors || COLOR_SCHEMES.sequential[scheme];

  return d3.scaleSequential<string>()
    .domain([min, max])
    .interpolator(d3.interpolateRgbBasis(colors));
};

// ============================================================================
// Color Manipulation
// ============================================================================

export const lightenColor = (color: string, amount: number = 0.2): string => {
  const c = d3.color(color);
  if (!c) return color;

  const hsl = d3.hsl(c);
  hsl.l = Math.min(1, hsl.l + amount);
  return hsl.toString();
};

export const darkenColor = (color: string, amount: number = 0.2): string => {
  const c = d3.color(color);
  if (!c) return color;

  const hsl = d3.hsl(c);
  hsl.l = Math.max(0, hsl.l - amount);
  return hsl.toString();
};

export const adjustOpacity = (color: string, opacity: number): string => {
  const c = d3.color(color);
  if (!c) return color;

  const rgb = c.rgb();
  rgb.opacity = opacity;
  return rgb.toString();
};

export const saturateColor = (color: string, amount: number = 0.2): string => {
  const c = d3.color(color);
  if (!c) return color;

  const hsl = d3.hsl(c);
  hsl.s = Math.min(1, hsl.s + amount);
  return hsl.toString();
};

export const desaturateColor = (color: string, amount: number = 0.2): string => {
  const c = d3.color(color);
  if (!c) return color;

  const hsl = d3.hsl(c);
  hsl.s = Math.max(0, hsl.s - amount);
  return hsl.toString();
};

// ============================================================================
// Color Analysis
// ============================================================================

export const getColorLuminance = (color: string): number => {
  const c = d3.color(color);
  if (!c) return 0;

  const { r, g, b } = c.rgb();
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export const isColorDark = (color: string, threshold: number = 0.5): boolean => {
  return getColorLuminance(color) < threshold;
};

export const getContrastRatio = (color1: string, color2: string): number => {
  const l1 = getColorLuminance(color1);
  const l2 = getColorLuminance(color2);

  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
};

export const meetsWCAGContrast = (
  foreground: string,
  background: string,
  level: 'AA' | 'AAA' = 'AA'
): boolean => {
  const ratio = getContrastRatio(foreground, background);
  return level === 'AA' ? ratio >= 4.5 : ratio >= 7;
};

// ============================================================================
// Color Mapping
// ============================================================================

export const mapValueToColor = (
  value: number,
  min: number,
  max: number,
  colors: string[]
): string => {
  const normalized = (value - min) / (max - min);
  const index = Math.floor(normalized * (colors.length - 1));
  return colors[Math.max(0, Math.min(colors.length - 1, index))];
};

export const createColorScale = (
  domain: number[],
  range: string[],
  type: 'linear' | 'log' | 'quantile' = 'linear'
): d3.ScaleLinear<string> | d3.ScaleLogarithmic<string> => {
  if (type === 'log') {
    return d3.scaleLog<string>()
      .domain(domain)
      .range(range)
      .interpolate(d3.interpolateRgb);
  }

  return d3.scaleLinear<string>()
    .domain(domain)
    .range(range)
    .interpolate(d3.interpolateRgb);
};

// ============================================================================
// Semantic Colors
// ============================================================================

export const SEMANTIC_COLORS = {
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  neutral: '#6b7280',
};

export const getSemanticColor = (
  type: 'success' | 'warning' | 'error' | 'info' | 'neutral'
): string => {
  return SEMANTIC_COLORS[type];
};

export const getValueColor = (
  value: number,
  threshold: { low: number; high: number }
): string => {
  if (value < threshold.low) return SEMANTIC_COLORS.error;
  if (value > threshold.high) return SEMANTIC_COLORS.success;
  return SEMANTIC_COLORS.warning;
};

// ============================================================================
// Color Conversion
// ============================================================================

export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const color = d3.color(hex);
  if (!color) return null;
  return color.rgb();
};

export const rgbToHex = (r: number, g: number, b: number): string => {
  return d3.rgb(r, g, b).formatHex();
};

export const colorToRgba = (color: string, alpha: number = 1): string => {
  const c = d3.color(color);
  if (!c) return `rgba(0, 0, 0, ${alpha})`;

  const { r, g, b } = c.rgb();
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// ============================================================================
// Accessibility Helpers
// ============================================================================

export const getAccessibleColorPair = (
  baseColor: string,
  preferDark: boolean = true
): { foreground: string; background: string } => {
  const isDark = isColorDark(baseColor);

  if (preferDark && !isDark) {
    return {
      background: baseColor,
      foreground: darkenColor(baseColor, 0.6),
    };
  }

  if (!preferDark && isDark) {
    return {
      background: baseColor,
      foreground: lightenColor(baseColor, 0.6),
    };
  }

  return {
    background: baseColor,
    foreground: isDark ? '#ffffff' : '#000000',
  };
};

export const ensureColorContrast = (
  foreground: string,
  background: string,
  minRatio: number = 4.5
): string => {
  let adjustedForeground = foreground;
  let ratio = getContrastRatio(adjustedForeground, background);
  let iterations = 0;
  const maxIterations = 20;

  while (ratio < minRatio && iterations < maxIterations) {
    if (isColorDark(background)) {
      adjustedForeground = lightenColor(adjustedForeground, 0.1);
    } else {
      adjustedForeground = darkenColor(adjustedForeground, 0.1);
    }
    ratio = getContrastRatio(adjustedForeground, background);
    iterations++;
  }

  return adjustedForeground;
};
