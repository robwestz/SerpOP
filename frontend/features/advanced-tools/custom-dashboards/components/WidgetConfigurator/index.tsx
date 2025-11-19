/**
 * WidgetConfigurator Component
 * Widget settings panel with Data, Display, and Style tabs
 * Features: Data source selector, metric picker, filters, styling
 */

'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { DashboardWidget, WidgetUpdateInput } from '../../types';
import { useUpdateWidget } from '../../hooks/use-widgets';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Database,
  Palette,
  Settings,
  X,
  RefreshCw,
  Plus,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';

// ============================================================================
// Props Interface
// ============================================================================

interface WidgetConfiguratorProps {
  dashboardId: string;
  widget: DashboardWidget | undefined;
  onClose?: () => void;
  className?: string;
}

// ============================================================================
// Data Source Tab
// ============================================================================

interface DataSourceTabProps {
  widget: DashboardWidget;
  onUpdate: (updates: Partial<WidgetUpdateInput>) => void;
}

const DataSourceTab: React.FC<DataSourceTabProps> = ({ widget, onUpdate }) => {
  const [dataSource, setDataSource] = useState(widget.dataSource);

  const handleDataSourceChange = (field: string, value: any) => {
    const updated = { ...dataSource, [field]: value };
    setDataSource(updated);
    onUpdate({ dataSource: updated });
  };

  return (
    <div className="space-y-6">
      {/* Data Source Type */}
      <div className="space-y-2">
        <Label>Data Source Type</Label>
        <Select
          value={dataSource.type}
          onValueChange={(value) => handleDataSourceChange('type', value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="api">API</SelectItem>
            <SelectItem value="graphql">GraphQL</SelectItem>
            <SelectItem value="database">Database</SelectItem>
            <SelectItem value="static">Static</SelectItem>
            <SelectItem value="calculated">Calculated</SelectItem>
            <SelectItem value="integration">Integration</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-gray-500">
          Choose where to fetch data from
        </p>
      </div>

      {/* Endpoint */}
      {(dataSource.type === 'api' || dataSource.type === 'graphql') && (
        <div className="space-y-2">
          <Label>Endpoint</Label>
          <Input
            placeholder="/api/v1/metrics"
            value={dataSource.endpoint || ''}
            onChange={(e) => handleDataSourceChange('endpoint', e.target.value)}
          />
        </div>
      )}

      {/* Query */}
      {dataSource.type === 'graphql' && (
        <div className="space-y-2">
          <Label>GraphQL Query</Label>
          <Textarea
            placeholder="query { ... }"
            value={dataSource.query || ''}
            onChange={(e) => handleDataSourceChange('query', e.target.value)}
            rows={4}
          />
        </div>
      )}

      {/* Metrics */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Metrics</Label>
          <Button size="sm" variant="ghost" className="h-6 gap-1">
            <Plus className="h-3 w-3" />
            Add
          </Button>
        </div>
        <div className="space-y-2">
          {widget.config.metrics?.map((metric, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input value={metric} readOnly />
              <Button size="icon" variant="ghost" className="h-8 w-8">
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Dimensions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Dimensions</Label>
          <Button size="sm" variant="ghost" className="h-6 gap-1">
            <Plus className="h-3 w-3" />
            Add
          </Button>
        </div>
        <div className="space-y-2">
          {widget.config.dimensions?.map((dimension, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input value={dimension} readOnly />
              <Button size="icon" variant="ghost" className="h-8 w-8">
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Filters</Label>
          <Button size="sm" variant="ghost" className="h-6 gap-1">
            <Plus className="h-3 w-3" />
            Add Filter
          </Button>
        </div>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-gray-500 text-center">
              No filters applied
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Refresh Interval */}
      <div className="space-y-2">
        <Label>Refresh Interval</Label>
        <Select
          value={String(widget.refreshInterval || 0)}
          onValueChange={(value) =>
            onUpdate({ refreshInterval: parseInt(value) })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Manual</SelectItem>
            <SelectItem value="30">30 seconds</SelectItem>
            <SelectItem value="60">1 minute</SelectItem>
            <SelectItem value="300">5 minutes</SelectItem>
            <SelectItem value="600">10 minutes</SelectItem>
            <SelectItem value="1800">30 minutes</SelectItem>
            <SelectItem value="3600">1 hour</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Cache */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Caching</Label>
          <p className="text-xs text-gray-500">Cache data for faster loading</p>
        </div>
        <Switch
          checked={dataSource.cache || false}
          onCheckedChange={(checked) =>
            handleDataSourceChange('cache', checked)
          }
        />
      </div>
    </div>
  );
};

// ============================================================================
// Display Options Tab
// ============================================================================

interface DisplayOptionsTabProps {
  widget: DashboardWidget;
  onUpdate: (updates: Partial<WidgetUpdateInput>) => void;
}

const DisplayOptionsTab: React.FC<DisplayOptionsTabProps> = ({
  widget,
  onUpdate,
}) => {
  const { displayOptions } = widget.config;

  const handleToggle = (field: keyof typeof displayOptions) => {
    onUpdate({
      config: {
        ...widget.config,
        displayOptions: {
          ...displayOptions,
          [field]: !displayOptions[field],
        },
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Show Title</Label>
          <p className="text-xs text-gray-500">Display widget title</p>
        </div>
        <Switch
          checked={displayOptions.showTitle}
          onCheckedChange={() => handleToggle('showTitle')}
        />
      </div>

      <Separator />

      {/* Legend */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Show Legend</Label>
          <p className="text-xs text-gray-500">Display chart legend</p>
        </div>
        <Switch
          checked={displayOptions.showLegend}
          onCheckedChange={() => handleToggle('showLegend')}
        />
      </div>

      <Separator />

      {/* Tooltip */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Show Tooltip</Label>
          <p className="text-xs text-gray-500">Display hover tooltips</p>
        </div>
        <Switch
          checked={displayOptions.showTooltip}
          onCheckedChange={() => handleToggle('showTooltip')}
        />
      </div>

      <Separator />

      {/* Labels */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Show Labels</Label>
          <p className="text-xs text-gray-500">Display data labels</p>
        </div>
        <Switch
          checked={displayOptions.showLabels}
          onCheckedChange={() => handleToggle('showLabels')}
        />
      </div>

      <Separator />

      {/* Grid */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Show Grid</Label>
          <p className="text-xs text-gray-500">Display grid lines</p>
        </div>
        <Switch
          checked={displayOptions.showGrid}
          onCheckedChange={() => handleToggle('showGrid')}
        />
      </div>

      <Separator />

      {/* Axes */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Show Axes</Label>
          <p className="text-xs text-gray-500">Display chart axes</p>
        </div>
        <Switch
          checked={displayOptions.showAxes}
          onCheckedChange={() => handleToggle('showAxes')}
        />
      </div>

      <Separator />

      {/* Animated */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Animated</Label>
          <p className="text-xs text-gray-500">Enable animations</p>
        </div>
        <Switch
          checked={displayOptions.animated}
          onCheckedChange={() => handleToggle('animated')}
        />
      </div>

      <Separator />

      {/* Responsive */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Responsive</Label>
          <p className="text-xs text-gray-500">Auto-resize to fit container</p>
        </div>
        <Switch
          checked={displayOptions.responsive}
          onCheckedChange={() => handleToggle('responsive')}
        />
      </div>

      <Separator />

      {/* Orientation */}
      <div className="space-y-2">
        <Label>Orientation</Label>
        <Select
          value={displayOptions.orientation || 'horizontal'}
          onValueChange={(value) =>
            onUpdate({
              config: {
                ...widget.config,
                displayOptions: {
                  ...displayOptions,
                  orientation: value as 'horizontal' | 'vertical',
                },
              },
            })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="horizontal">Horizontal</SelectItem>
            <SelectItem value="vertical">Vertical</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Limit */}
      <div className="space-y-2">
        <Label>Data Limit</Label>
        <Input
          type="number"
          value={displayOptions.limit || 10}
          onChange={(e) =>
            onUpdate({
              config: {
                ...widget.config,
                displayOptions: {
                  ...displayOptions,
                  limit: parseInt(e.target.value),
                },
              },
            })
          }
        />
        <p className="text-xs text-gray-500">
          Maximum number of items to display
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// Style Tab
// ============================================================================

interface StyleTabProps {
  widget: DashboardWidget;
  onUpdate: (updates: Partial<WidgetUpdateInput>) => void;
}

const StyleTab: React.FC<StyleTabProps> = ({ widget, onUpdate }) => {
  const { style } = widget;

  const handleStyleChange = (field: string, value: any) => {
    onUpdate({
      style: {
        ...style,
        [field]: value,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Background Color */}
      <div className="space-y-2">
        <Label>Background Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={style.backgroundColor || '#ffffff'}
            onChange={(e) =>
              handleStyleChange('backgroundColor', e.target.value)
            }
            className="w-16 h-10"
          />
          <Input
            value={style.backgroundColor || '#ffffff'}
            onChange={(e) =>
              handleStyleChange('backgroundColor', e.target.value)
            }
          />
        </div>
      </div>

      {/* Text Color */}
      <div className="space-y-2">
        <Label>Text Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={style.color || '#000000'}
            onChange={(e) => handleStyleChange('color', e.target.value)}
            className="w-16 h-10"
          />
          <Input
            value={style.color || '#000000'}
            onChange={(e) => handleStyleChange('color', e.target.value)}
          />
        </div>
      </div>

      <Separator />

      {/* Border */}
      <div className="space-y-2">
        <Label>Border Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={style.borderColor || '#e5e7eb'}
            onChange={(e) => handleStyleChange('borderColor', e.target.value)}
            className="w-16 h-10"
          />
          <Input
            value={style.borderColor || '#e5e7eb'}
            onChange={(e) => handleStyleChange('borderColor', e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Border Width</Label>
        <div className="flex items-center gap-4">
          <Slider
            value={[style.borderWidth || 1]}
            onValueChange={([value]) => handleStyleChange('borderWidth', value)}
            min={0}
            max={10}
            step={1}
            className="flex-1"
          />
          <span className="text-sm text-gray-600 w-12">
            {style.borderWidth || 1}px
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Border Radius</Label>
        <div className="flex items-center gap-4">
          <Slider
            value={[style.borderRadius || 8]}
            onValueChange={([value]) => handleStyleChange('borderRadius', value)}
            min={0}
            max={50}
            step={1}
            className="flex-1"
          />
          <span className="text-sm text-gray-600 w-12">
            {style.borderRadius || 8}px
          </span>
        </div>
      </div>

      <Separator />

      {/* Spacing */}
      <div className="space-y-2">
        <Label>Padding</Label>
        <div className="flex items-center gap-4">
          <Slider
            value={[style.padding || 16]}
            onValueChange={([value]) => handleStyleChange('padding', value)}
            min={0}
            max={50}
            step={2}
            className="flex-1"
          />
          <span className="text-sm text-gray-600 w-12">
            {style.padding || 16}px
          </span>
        </div>
      </div>

      <Separator />

      {/* Typography */}
      <div className="space-y-2">
        <Label>Font Size</Label>
        <div className="flex items-center gap-4">
          <Slider
            value={[style.fontSize || 14]}
            onValueChange={([value]) => handleStyleChange('fontSize', value)}
            min={8}
            max={48}
            step={1}
            className="flex-1"
          />
          <span className="text-sm text-gray-600 w-12">
            {style.fontSize || 14}px
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Font Weight</Label>
        <Select
          value={style.fontWeight || 'normal'}
          onValueChange={(value) => handleStyleChange('fontWeight', value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="semibold">Semibold</SelectItem>
            <SelectItem value="bold">Bold</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Opacity */}
      <div className="space-y-2">
        <Label>Opacity</Label>
        <div className="flex items-center gap-4">
          <Slider
            value={[style.opacity || 100]}
            onValueChange={([value]) => handleStyleChange('opacity', value)}
            min={0}
            max={100}
            step={5}
            className="flex-1"
          />
          <span className="text-sm text-gray-600 w-12">
            {style.opacity || 100}%
          </span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Main WidgetConfigurator Component
// ============================================================================

export const WidgetConfigurator: React.FC<WidgetConfiguratorProps> = ({
  dashboardId,
  widget,
  onClose,
  className,
}) => {
  const updateWidget = useUpdateWidget();

  const handleUpdate = (updates: Partial<WidgetUpdateInput>) => {
    if (!widget) return;

    updateWidget.mutate({
      dashboardId,
      widgetId: widget.id,
      input: updates,
    });
  };

  if (!widget) {
    return (
      <div className={cn('flex flex-col h-full bg-white border-l', className)}>
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-gray-400">
            <Settings className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Select a widget to configure</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-full bg-white border-l', className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div>
          <h2 className="text-lg font-semibold">Widget Settings</h2>
          <p className="text-sm text-gray-500">{widget.title}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <Tabs defaultValue="data" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="data" className="gap-2">
                <Database className="h-4 w-4" />
                Data
              </TabsTrigger>
              <TabsTrigger value="display" className="gap-2">
                <Eye className="h-4 w-4" />
                Display
              </TabsTrigger>
              <TabsTrigger value="style" className="gap-2">
                <Palette className="h-4 w-4" />
                Style
              </TabsTrigger>
            </TabsList>

            <div className="mt-4">
              <TabsContent value="data" className="mt-0">
                <DataSourceTab widget={widget} onUpdate={handleUpdate} />
              </TabsContent>

              <TabsContent value="display" className="mt-0">
                <DisplayOptionsTab widget={widget} onUpdate={handleUpdate} />
              </TabsContent>

              <TabsContent value="style" className="mt-0">
                <StyleTab widget={widget} onUpdate={handleUpdate} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </ScrollArea>
    </div>
  );
};

export default WidgetConfigurator;
