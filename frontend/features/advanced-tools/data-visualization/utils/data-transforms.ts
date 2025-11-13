/**
 * Data Transforms - Data transformation utilities for various chart types
 */

import * as d3 from 'd3';
import type {
  TreeMapData,
  TreeMapNode,
  SankeyData,
  NetworkData,
  FunnelData,
  WaterfallData,
  RadarData,
} from '../types';

// ============================================================================
// Tree Map Transformations
// ============================================================================

export const transformToTreeMap = (
  data: any[],
  options: {
    nameKey: string;
    valueKey: string;
    childrenKey?: string;
    parentKey?: string;
  }
): TreeMapData => {
  const { nameKey, valueKey, childrenKey = 'children', parentKey } = options;

  const transform = (item: any): TreeMapNode => {
    const node: TreeMapNode = {
      id: item.id || item[nameKey],
      name: item[nameKey],
      value: item[valueKey],
      color: item.color,
    };

    if (item[childrenKey] && Array.isArray(item[childrenKey])) {
      node.children = item[childrenKey].map(transform);
    }

    return node;
  };

  if (parentKey) {
    // Build hierarchy from flat data
    return buildHierarchy(data, nameKey, valueKey, parentKey);
  }

  return {
    name: 'root',
    children: data.map(transform),
  };
};

export const buildHierarchy = (
  data: any[],
  nameKey: string,
  valueKey: string,
  parentKey: string
): TreeMapData => {
  const stratify = d3.stratify<any>()
    .id((d) => d[nameKey])
    .parentId((d) => d[parentKey]);

  const root = stratify(data);

  const transform = (node: d3.HierarchyNode<any>): TreeMapNode => ({
    id: node.data[nameKey],
    name: node.data[nameKey],
    value: node.data[valueKey] || 0,
    children: node.children?.map(transform),
  });

  return {
    name: 'root',
    children: root.children?.map(transform) || [],
  };
};

// ============================================================================
// Sankey Transformations
// ============================================================================

export const transformToSankey = (
  data: any[],
  options: {
    sourceKey: string;
    targetKey: string;
    valueKey: string;
    categoryKey?: string;
  }
): SankeyData => {
  const { sourceKey, targetKey, valueKey, categoryKey } = options;

  // Extract unique nodes
  const nodeSet = new Set<string>();
  data.forEach((d) => {
    nodeSet.add(d[sourceKey]);
    nodeSet.add(d[targetKey]);
  });

  const nodes = Array.from(nodeSet).map((name) => ({
    id: name,
    name,
    category: categoryKey ? data.find(d => d[sourceKey] === name || d[targetKey] === name)?.[categoryKey] : undefined,
  }));

  const links = data.map((d) => ({
    source: d[sourceKey],
    target: d[targetKey],
    value: d[valueKey],
  }));

  return { nodes, links };
};

export const normalizeSankeyData = (data: SankeyData): SankeyData => {
  const nodeMap = new Map(data.nodes.map((n, i) => [n.id, i]));

  const normalizedLinks = data.links.map((link) => ({
    ...link,
    source: typeof link.source === 'string' ? nodeMap.get(link.source) || 0 : link.source,
    target: typeof link.target === 'string' ? nodeMap.get(link.target) || 0 : link.target,
  }));

  return {
    nodes: data.nodes,
    links: normalizedLinks,
  };
};

// ============================================================================
// Network Graph Transformations
// ============================================================================

export const transformToNetwork = (
  data: any[],
  options: {
    nodeKey: string;
    edgeSourceKey: string;
    edgeTargetKey: string;
    valueKey?: string;
    groupKey?: string;
  }
): NetworkData => {
  const { nodeKey, edgeSourceKey, edgeTargetKey, valueKey, groupKey } = options;

  // Extract unique nodes
  const nodeMap = new Map();
  data.forEach((d) => {
    if (!nodeMap.has(d[edgeSourceKey])) {
      nodeMap.set(d[edgeSourceKey], {
        id: d[edgeSourceKey],
        name: d[edgeSourceKey],
        group: groupKey ? d[groupKey] : undefined,
      });
    }
    if (!nodeMap.has(d[edgeTargetKey])) {
      nodeMap.set(d[edgeTargetKey], {
        id: d[edgeTargetKey],
        name: d[edgeTargetKey],
        group: groupKey ? d[groupKey] : undefined,
      });
    }
  });

  const nodes = Array.from(nodeMap.values());
  const links = data.map((d) => ({
    source: d[edgeSourceKey],
    target: d[edgeTargetKey],
    value: valueKey ? d[valueKey] : 1,
  }));

  return { nodes, links };
};

export const calculateNetworkMetrics = (data: NetworkData) => {
  const degree = new Map<string, number>();
  const inDegree = new Map<string, number>();
  const outDegree = new Map<string, number>();

  // Initialize
  data.nodes.forEach((node) => {
    degree.set(node.id, 0);
    inDegree.set(node.id, 0);
    outDegree.set(node.id, 0);
  });

  // Calculate
  data.links.forEach((link) => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;

    degree.set(sourceId, (degree.get(sourceId) || 0) + 1);
    degree.set(targetId, (degree.get(targetId) || 0) + 1);
    outDegree.set(sourceId, (outDegree.get(sourceId) || 0) + 1);
    inDegree.set(targetId, (inDegree.get(targetId) || 0) + 1);
  });

  return { degree, inDegree, outDegree };
};

// ============================================================================
// Funnel Transformations
// ============================================================================

export const transformToFunnel = (
  data: any[],
  options: {
    nameKey: string;
    valueKey: string;
    sortByValue?: boolean;
  }
): FunnelData => {
  const { nameKey, valueKey, sortByValue = true } = options;

  let stages = data.map((d, index) => ({
    id: d.id || `stage-${index}`,
    name: d[nameKey],
    value: d[valueKey],
    color: d.color,
  }));

  if (sortByValue) {
    stages = stages.sort((a, b) => b.value - a.value);
  }

  // Calculate drop-offs and percentages
  stages.forEach((stage, index) => {
    if (index > 0) {
      const previousValue = stages[index - 1].value;
      stage.dropOff = previousValue - stage.value;
      stage.percentage = (stage.value / previousValue) * 100;
    } else {
      stage.percentage = 100;
    }
  });

  return { stages };
};

export const calculateFunnelConversion = (data: FunnelData): number => {
  const stages = data.stages;
  if (stages.length === 0) return 0;

  const firstValue = stages[0].value;
  const lastValue = stages[stages.length - 1].value;

  return (lastValue / firstValue) * 100;
};

// ============================================================================
// Waterfall Transformations
// ============================================================================

export const transformToWaterfall = (
  data: any[],
  options: {
    nameKey: string;
    valueKey: string;
    typeKey?: string;
  }
): WaterfallData => {
  const { nameKey, valueKey, typeKey } = options;

  let runningTotal = 0;
  const items = data.map((d, index) => {
    const type = typeKey ? d[typeKey] : d[valueKey] >= 0 ? 'increase' : 'decrease';
    const value = d[valueKey];

    if (index === 0 && type !== 'start') {
      runningTotal = value;
      return {
        id: d.id || `item-${index}`,
        name: d[nameKey],
        value,
        type: 'start' as const,
        runningTotal,
      };
    }

    const item = {
      id: d.id || `item-${index}`,
      name: d[nameKey],
      value,
      type: type as 'start' | 'increase' | 'decrease' | 'total',
      runningTotal,
      color: d.color,
    };

    if (type !== 'total') {
      runningTotal += value;
      item.runningTotal = runningTotal;
    }

    return item;
  });

  return { items };
};

// ============================================================================
// Radar Chart Transformations
// ============================================================================

export const transformToRadar = (
  data: any[],
  options: {
    axisKey: string;
    valueKey: string;
    seriesKey?: string;
  }
): RadarData => {
  const { axisKey, valueKey, seriesKey } = options;

  // Extract unique axes
  const axisSet = new Set(data.map((d) => d[axisKey]));
  const axes = Array.from(axisSet).map((name) => ({
    name,
    max: d3.max(data.filter(d => d[axisKey] === name), d => d[valueKey]) || 100,
  }));

  // Group by series if provided
  if (seriesKey) {
    const seriesMap = new Map<string, any[]>();
    data.forEach((d) => {
      const seriesName = d[seriesKey];
      if (!seriesMap.has(seriesName)) {
        seriesMap.set(seriesName, []);
      }
      seriesMap.get(seriesName)!.push({
        axis: d[axisKey],
        value: d[valueKey],
      });
    });

    const series = Array.from(seriesMap.entries()).map(([name, dataPoints]) => ({
      name,
      data: dataPoints,
    }));

    return { axes, series };
  }

  // Single series
  const series = [{
    name: 'Series 1',
    data: data.map((d) => ({
      axis: d[axisKey],
      value: d[valueKey],
    })),
  }];

  return { axes, series };
};

// ============================================================================
// Time Series Transformations
// ============================================================================

export const aggregateTimeSeries = (
  data: any[],
  options: {
    dateKey: string;
    valueKey: string;
    interval: 'hour' | 'day' | 'week' | 'month' | 'year';
    aggregation?: 'sum' | 'avg' | 'min' | 'max';
  }
): any[] => {
  const { dateKey, valueKey, interval, aggregation = 'sum' } = options;

  const timeFormat = {
    hour: d3.timeHour,
    day: d3.timeDay,
    week: d3.timeWeek,
    month: d3.timeMonth,
    year: d3.timeYear,
  }[interval];

  const grouped = d3.rollup(
    data,
    (values) => {
      const nums = values.map((d) => d[valueKey]);
      switch (aggregation) {
        case 'sum':
          return d3.sum(nums);
        case 'avg':
          return d3.mean(nums) || 0;
        case 'min':
          return d3.min(nums) || 0;
        case 'max':
          return d3.max(nums) || 0;
        default:
          return d3.sum(nums);
      }
    },
    (d) => timeFormat.floor(new Date(d[dateKey]))
  );

  return Array.from(grouped.entries()).map(([date, value]) => ({
    date,
    value,
  }));
};

// ============================================================================
// General Transformations
// ============================================================================

export const normalizeData = (
  data: number[],
  method: 'minmax' | 'zscore' = 'minmax'
): number[] => {
  if (method === 'minmax') {
    const min = d3.min(data) || 0;
    const max = d3.max(data) || 1;
    const range = max - min;
    return data.map((d) => (range === 0 ? 0 : (d - min) / range));
  }

  // Z-score normalization
  const mean = d3.mean(data) || 0;
  const deviation = d3.deviation(data) || 1;
  return data.map((d) => (d - mean) / deviation);
};

export const smoothData = (
  data: number[],
  windowSize: number = 3
): number[] => {
  const result: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(data.length, i + halfWindow + 1);
    const window = data.slice(start, end);
    result.push(d3.mean(window) || 0);
  }

  return result;
};

export const binData = (
  data: number[],
  binCount: number
): Array<{ x0: number; x1: number; count: number }> => {
  const histogram = d3.histogram()
    .thresholds(binCount);

  const bins = histogram(data);

  return bins.map((bin) => ({
    x0: bin.x0 || 0,
    x1: bin.x1 || 0,
    count: bin.length,
  }));
};
