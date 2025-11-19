/**
 * Custom Chart Builder Component
 * Interactive chart builder with data source configuration and visual customization
 */

'use client';

import React, { useState, useMemo } from 'react';
import type {
  ChartType,
  ChartTemplate,
  DataSource,
  ChartBuilderState,
  HeatMapData,
  TreeMapData,
  SankeyData,
  NetworkData,
  GeoMapData,
  FunnelData,
  WaterfallData,
  RadarData,
  SparklineData,
  GaugeData,
} from '../../types';
import { HeatMap } from '../HeatMap';
import { TreeMap } from '../TreeMap';
import { SankeyDiagram } from '../SankeyDiagram';
import { NetworkGraph } from '../NetworkGraph';
import { GeoMap } from '../GeoMap';
import { FunnelChart } from '../FunnelChart';
import { WaterfallChart } from '../WaterfallChart';
import { RadarChart } from '../RadarChart';
import { SparklineChart } from '../SparklineChart';
import { GaugeChart } from '../GaugeChart';

// ============================================================================
// Types
// ============================================================================

interface CustomChartBuilderProps {
  className?: string;
  onSave?: (template: ChartTemplate) => void;
  onExport?: (data: any, format: string) => void;
  defaultTemplate?: ChartTemplate;
}

// ============================================================================
// Sample Data
// ============================================================================

const SAMPLE_DATA: Record<ChartType, any> = {
  heatmap: {
    cells: Array.from({ length: 100 }, (_, i) => ({
      row: Math.floor(i / 10),
      col: i % 10,
      value: Math.random() * 100,
    })),
    rowLabels: Array.from({ length: 10 }, (_, i) => `Row ${i + 1}`),
    colLabels: Array.from({ length: 10 }, (_, i) => `Col ${i + 1}`),
  } as HeatMapData,

  treemap: {
    name: 'root',
    children: Array.from({ length: 8 }, (_, i) => ({
      id: `category-${i}`,
      name: `Category ${i + 1}`,
      value: Math.random() * 1000,
      children: Array.from({ length: 3 }, (_, j) => ({
        id: `item-${i}-${j}`,
        name: `Item ${j + 1}`,
        value: Math.random() * 100,
      })),
    })),
  } as TreeMapData,

  sankey: {
    nodes: [
      { id: 'A', name: 'Source A' },
      { id: 'B', name: 'Source B' },
      { id: 'C', name: 'Target C' },
      { id: 'D', name: 'Target D' },
      { id: 'E', name: 'Final' },
    ],
    links: [
      { source: 'A', target: 'C', value: 100 },
      { source: 'A', target: 'D', value: 80 },
      { source: 'B', target: 'C', value: 60 },
      { source: 'B', target: 'D', value: 120 },
      { source: 'C', target: 'E', value: 160 },
      { source: 'D', target: 'E', value: 200 },
    ],
  } as SankeyData,

  network: {
    nodes: Array.from({ length: 20 }, (_, i) => ({
      id: `node-${i}`,
      name: `Node ${i + 1}`,
      group: i % 3,
      value: Math.random() * 10,
    })),
    links: Array.from({ length: 30 }, (_, i) => ({
      source: `node-${Math.floor(Math.random() * 20)}`,
      target: `node-${Math.floor(Math.random() * 20)}`,
      value: Math.random() * 5,
    })),
  } as NetworkData,

  geomap: {
    features: [
      { id: 'US', name: 'United States', value: 330, coordinates: [-95.7129, 37.0902] },
      { id: 'CN', name: 'China', value: 1400, coordinates: [104.1954, 35.8617] },
      { id: 'IN', name: 'India', value: 1380, coordinates: [78.9629, 20.5937] },
      { id: 'BR', name: 'Brazil', value: 212, coordinates: [-47.8825, -15.7942] },
      { id: 'RU', name: 'Russia', value: 144, coordinates: [105.3188, 61.524] },
    ],
  } as GeoMapData,

  funnel: {
    stages: [
      { id: '1', name: 'Visitors', value: 10000, percentage: 100 },
      { id: '2', name: 'Sign Ups', value: 5000, percentage: 50, dropOff: 5000 },
      { id: '3', name: 'Active Users', value: 2500, percentage: 50, dropOff: 2500 },
      { id: '4', name: 'Paid Users', value: 500, percentage: 20, dropOff: 2000 },
      { id: '5', name: 'Retained', value: 250, percentage: 50, dropOff: 250 },
    ],
  } as FunnelData,

  waterfall: {
    items: [
      { id: '1', name: 'Starting', value: 1000, type: 'start', runningTotal: 1000 },
      { id: '2', name: 'Revenue', value: 500, type: 'increase', runningTotal: 1500 },
      { id: '3', name: 'Costs', value: -300, type: 'decrease', runningTotal: 1200 },
      { id: '4', name: 'Profit', value: 200, type: 'increase', runningTotal: 1400 },
      { id: '5', name: 'Taxes', value: -150, type: 'decrease', runningTotal: 1250 },
      { id: '6', name: 'Total', value: 1250, type: 'total', runningTotal: 1250 },
    ],
  } as WaterfallData,

  radar: {
    axes: [
      { name: 'Speed', max: 100 },
      { name: 'Power', max: 100 },
      { name: 'Accuracy', max: 100 },
      { name: 'Defense', max: 100 },
      { name: 'Agility', max: 100 },
    ],
    series: [
      {
        name: 'Player A',
        data: [
          { axis: 'Speed', value: 85 },
          { axis: 'Power', value: 70 },
          { axis: 'Accuracy', value: 90 },
          { axis: 'Defense', value: 60 },
          { axis: 'Agility', value: 95 },
        ],
      },
      {
        name: 'Player B',
        data: [
          { axis: 'Speed', value: 75 },
          { axis: 'Power', value: 90 },
          { axis: 'Accuracy', value: 70 },
          { axis: 'Defense', value: 85 },
          { axis: 'Agility', value: 65 },
        ],
      },
    ],
  } as RadarData,

  sparkline: {
    values: Array.from({ length: 30 }, () => Math.random() * 100),
    variant: 'line',
  } as SparklineData,

  gauge: {
    value: 75,
    min: 0,
    max: 100,
    label: 'Performance',
  } as GaugeData,
};

// ============================================================================
// Component
// ============================================================================

export const CustomChartBuilder: React.FC<CustomChartBuilderProps> = ({
  className = '',
  onSave,
  onExport,
  defaultTemplate,
}) => {
  const [state, setState] = useState<ChartBuilderState>({
    selectedType: defaultTemplate?.type || null,
    dataSource: null,
    config: defaultTemplate?.config || {},
    preview: true,
    template: defaultTemplate || null,
  });

  const [customConfig, setCustomConfig] = useState<any>(defaultTemplate?.config || {});

  // Chart types with descriptions
  const chartTypes: Array<{ type: ChartType; name: string; description: string }> = [
    { type: 'heatmap', name: 'Heat Map', description: 'Matrix visualization with color intensity' },
    { type: 'treemap', name: 'Tree Map', description: 'Hierarchical data visualization' },
    { type: 'sankey', name: 'Sankey Diagram', description: 'Flow and relationship visualization' },
    { type: 'network', name: 'Network Graph', description: 'Node and link relationships' },
    { type: 'geomap', name: 'Geographic Map', description: 'Spatial data visualization' },
    { type: 'funnel', name: 'Funnel Chart', description: 'Conversion funnel analysis' },
    { type: 'waterfall', name: 'Waterfall Chart', description: 'Sequential value changes' },
    { type: 'radar', name: 'Radar Chart', description: 'Multi-dimensional comparison' },
    { type: 'sparkline', name: 'Sparkline', description: 'Compact trend visualization' },
    { type: 'gauge', name: 'Gauge Chart', description: 'Performance indicator' },
  ];

  // Handle chart type selection
  const handleSelectType = (type: ChartType) => {
    setState((prev) => ({
      ...prev,
      selectedType: type,
      config: {},
    }));
    setCustomConfig({});
  };

  // Handle save template
  const handleSave = () => {
    if (!state.selectedType) return;

    const template: ChartTemplate = {
      id: `template-${Date.now()}`,
      name: `${state.selectedType} Chart`,
      type: state.selectedType,
      description: `Custom ${state.selectedType} chart`,
      config: customConfig,
      dataSchema: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (onSave) {
      onSave(template);
    }

    alert('Template saved successfully!');
  };

  // Handle export
  const handleExport = (format: 'png' | 'svg' | 'json') => {
    if (!state.selectedType || !onExport) return;

    const data = SAMPLE_DATA[state.selectedType];
    onExport(data, format);
  };

  // Render chart preview
  const renderChart = () => {
    if (!state.selectedType || !state.preview) return null;

    const data = SAMPLE_DATA[state.selectedType];
    const commonProps = {
      data,
      config: customConfig,
      dimensions: { width: 800, height: 500 },
      className: 'border rounded-lg',
    };

    switch (state.selectedType) {
      case 'heatmap':
        return <HeatMap {...commonProps} />;
      case 'treemap':
        return <TreeMap {...commonProps} />;
      case 'sankey':
        return <SankeyDiagram {...commonProps} />;
      case 'network':
        return <NetworkGraph {...commonProps} />;
      case 'geomap':
        return <GeoMap {...commonProps} />;
      case 'funnel':
        return <FunnelChart {...commonProps} />;
      case 'waterfall':
        return <WaterfallChart {...commonProps} />;
      case 'radar':
        return <RadarChart {...commonProps} />;
      case 'sparkline':
        return <SparklineChart {...commonProps} dimensions={{ width: 200, height: 50 }} />;
      case 'gauge':
        return <GaugeChart {...commonProps} />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex flex-col h-full bg-white ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-2xl font-bold text-gray-900">Custom Chart Builder</h2>
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            disabled={!state.selectedType}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Save Template
          </button>
          <button
            onClick={() => handleExport('png')}
            disabled={!state.selectedType}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
          >
            Export
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 border-r p-4 overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4">Chart Types</h3>
          <div className="space-y-2">
            {chartTypes.map((chart) => (
              <button
                key={chart.type}
                onClick={() => handleSelectType(chart.type)}
                className={`w-full text-left p-3 rounded border transition-colors ${
                  state.selectedType === chart.type
                    ? 'bg-blue-50 border-blue-500'
                    : 'hover:bg-gray-50 border-gray-200'
                }`}
              >
                <div className="font-medium">{chart.name}</div>
                <div className="text-xs text-gray-500 mt-1">{chart.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Configuration Panel */}
        <div className="w-80 border-r p-4 overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4">Configuration</h3>

          {state.selectedType ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Animation Duration</label>
                <input
                  type="range"
                  min="0"
                  max="2000"
                  step="100"
                  value={customConfig.animationDuration || 750}
                  onChange={(e) =>
                    setCustomConfig({ ...customConfig, animationDuration: parseInt(e.target.value) })
                  }
                  className="w-full"
                />
                <span className="text-sm text-gray-500">{customConfig.animationDuration || 750}ms</span>
              </div>

              {/* Chart-specific configs */}
              {state.selectedType === 'heatmap' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2">Cell Radius</label>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      value={customConfig.cellRadius || 0}
                      onChange={(e) =>
                        setCustomConfig({ ...customConfig, cellRadius: parseInt(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={customConfig.showValues || false}
                        onChange={(e) =>
                          setCustomConfig({ ...customConfig, showValues: e.target.checked })
                        }
                        className="mr-2"
                      />
                      Show Values
                    </label>
                  </div>
                </>
              )}

              {state.selectedType === 'gauge' && (
                <>
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={customConfig.showNeedle !== false}
                        onChange={(e) =>
                          setCustomConfig({ ...customConfig, showNeedle: e.target.checked })
                        }
                        className="mr-2"
                      />
                      Show Needle
                    </label>
                  </div>
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={customConfig.showZones !== false}
                        onChange={(e) =>
                          setCustomConfig({ ...customConfig, showZones: e.target.checked })
                        }
                        className="mr-2"
                      />
                      Show Zones
                    </label>
                  </div>
                </>
              )}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Select a chart type to configure</p>
          )}
        </div>

        {/* Preview Panel */}
        <div className="flex-1 p-6 overflow-auto bg-gray-50">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Preview</h3>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={state.preview}
                onChange={(e) => setState({ ...state, preview: e.target.checked })}
                className="mr-2"
              />
              Show Preview
            </label>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 min-h-[600px] flex items-center justify-center">
            {state.selectedType && state.preview ? (
              renderChart()
            ) : (
              <div className="text-gray-400">
                {state.selectedType
                  ? 'Enable preview to see the chart'
                  : 'Select a chart type to begin'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomChartBuilder;
