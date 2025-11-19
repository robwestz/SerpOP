/**
 * WidgetConfigurator Component
 *
 * Configuration panel for customizing widget properties, data sources,
 * and styling options.
 */

'use client';

import React, { useState } from 'react';
import { X, Settings, Database, Palette, Filter as FilterIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import type { Widget, DataSourceType, FilterOperator } from '../../types';

// ============================================================================
// TYPES
// ============================================================================

interface WidgetConfiguratorProps {
  widget: Widget;
  onUpdate: (updates: Partial<Widget>) => void;
  onClose: () => void;
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function GeneralSettings({
  widget,
  onUpdate,
}: {
  widget: Widget;
  onUpdate: (updates: Partial<Widget>) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <Label>Widget Name</Label>
        <Input
          value={widget.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Enter widget name"
        />
      </div>

      <div>
        <Label>Description</Label>
        <Textarea
          value={widget.description || ''}
          onChange={(e) => onUpdate({ description: e.target.value })}
          placeholder="Enter description"
          rows={2}
        />
      </div>

      {widget.config.title !== undefined && (
        <>
          <div>
            <Label>Title</Label>
            <Input
              value={widget.config.title || ''}
              onChange={(e) =>
                onUpdate({
                  config: { ...widget.config, title: e.target.value },
                })
              }
              placeholder="Widget title"
            />
          </div>

          <div className="flex items-center justify-between">
            <Label>Show Title</Label>
            <Switch
              checked={widget.config.showTitle}
              onCheckedChange={(checked) =>
                onUpdate({
                  config: { ...widget.config, showTitle: checked },
                })
              }
            />
          </div>
        </>
      )}

      <div className="flex items-center justify-between">
        <Label>Show Border</Label>
        <Switch
          checked={widget.config.showBorder}
          onCheckedChange={(checked) =>
            onUpdate({
              config: { ...widget.config, showBorder: checked },
            })
          }
        />
      </div>

      <div className="flex items-center justify-between">
        <Label>Visible</Label>
        <Switch
          checked={widget.isVisible}
          onCheckedChange={(checked) => onUpdate({ isVisible: checked })}
        />
      </div>

      <Separator />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Width (columns)</Label>
          <Input
            type="number"
            value={widget.layout.w}
            onChange={(e) =>
              onUpdate({
                layout: {
                  ...widget.layout,
                  w: parseInt(e.target.value) || 4,
                },
              })
            }
            min={1}
          />
        </div>

        <div>
          <Label>Height (rows)</Label>
          <Input
            type="number"
            value={widget.layout.h}
            onChange={(e) =>
              onUpdate({
                layout: {
                  ...widget.layout,
                  h: parseInt(e.target.value) || 4,
                },
              })
            }
            min={1}
          />
        </div>
      </div>
    </div>
  );
}

function DataSourceSettings({
  widget,
  onUpdate,
}: {
  widget: Widget;
  onUpdate: (updates: Partial<Widget>) => void;
}) {
  const dataSource = widget.dataSource || {
    type: 'keywords' as DataSourceType,
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>Data Source</Label>
        <Select
          value={dataSource.type}
          onValueChange={(value) =>
            onUpdate({
              dataSource: { ...dataSource, type: value as DataSourceType },
            })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="keywords">Keywords</SelectItem>
            <SelectItem value="rankings">Rankings</SelectItem>
            <SelectItem value="backlinks">Backlinks</SelectItem>
            <SelectItem value="traffic">Traffic</SelectItem>
            <SelectItem value="conversions">Conversions</SelectItem>
            <SelectItem value="technical_audit">Technical Audit</SelectItem>
            <SelectItem value="content">Content</SelectItem>
            <SelectItem value="google_search_console">
              Google Search Console
            </SelectItem>
            <SelectItem value="google_analytics">Google Analytics</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Metric Configuration */}
      {widget.config.metric !== undefined && (
        <div>
          <Label>Metric Field</Label>
          <Input
            value={widget.config.metric || ''}
            onChange={(e) =>
              onUpdate({
                config: { ...widget.config, metric: e.target.value },
              })
            }
            placeholder="e.g., impressions, clicks"
          />
        </div>
      )}

      {/* Chart Configuration */}
      {widget.config.xAxis && (
        <>
          <div>
            <Label>X-Axis Field</Label>
            <Input
              value={widget.config.xAxis.field || ''}
              onChange={(e) =>
                onUpdate({
                  config: {
                    ...widget.config,
                    xAxis: { ...widget.config.xAxis!, field: e.target.value },
                  },
                })
              }
              placeholder="e.g., date, keyword"
            />
          </div>

          <div>
            <Label>X-Axis Label</Label>
            <Input
              value={widget.config.xAxis.label || ''}
              onChange={(e) =>
                onUpdate({
                  config: {
                    ...widget.config,
                    xAxis: { ...widget.config.xAxis!, label: e.target.value },
                  },
                })
              }
              placeholder="Label for X axis"
            />
          </div>
        </>
      )}

      <Separator />

      <div>
        <Label>Refresh Interval (seconds)</Label>
        <Input
          type="number"
          value={widget.refreshInterval || 0}
          onChange={(e) =>
            onUpdate({ refreshInterval: parseInt(e.target.value) || undefined })
          }
          placeholder="0 = manual only"
          min={0}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Set to 0 to disable auto-refresh
        </p>
      </div>

      <div>
        <Label>Custom Transform Function (JavaScript)</Label>
        <Textarea
          value={
            widget.dataSource?.transform || ''
          }
          onChange={(e) =>
            onUpdate({
              dataSource: {
                ...dataSource,
                transform: e.target.value,
              },
            })
          }
          placeholder="(data) => data.map(row => ({ ...row }))"
          rows={4}
          className="font-mono text-xs"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Optional: Transform data before rendering
        </p>
      </div>
    </div>
  );
}

function StylingSettings({
  widget,
  onUpdate,
}: {
  widget: Widget;
  onUpdate: (updates: Partial<Widget>) => void;
}) {
  const styling = widget.styling || {};

  return (
    <div className="space-y-4">
      <div>
        <Label>Background Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={styling.backgroundColor || '#ffffff'}
            onChange={(e) =>
              onUpdate({
                styling: { ...styling, backgroundColor: e.target.value },
              })
            }
            className="w-20"
          />
          <Input
            value={styling.backgroundColor || ''}
            onChange={(e) =>
              onUpdate({
                styling: { ...styling, backgroundColor: e.target.value },
              })
            }
            placeholder="#ffffff"
          />
        </div>
      </div>

      <div>
        <Label>Border Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={styling.borderColor || '#e5e7eb'}
            onChange={(e) =>
              onUpdate({
                styling: { ...styling, borderColor: e.target.value },
              })
            }
            className="w-20"
          />
          <Input
            value={styling.borderColor || ''}
            onChange={(e) =>
              onUpdate({
                styling: { ...styling, borderColor: e.target.value },
              })
            }
            placeholder="#e5e7eb"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Border Width (px)</Label>
          <Input
            type="number"
            value={styling.borderWidth || 1}
            onChange={(e) =>
              onUpdate({
                styling: {
                  ...styling,
                  borderWidth: parseInt(e.target.value) || 1,
                },
              })
            }
            min={0}
          />
        </div>

        <div>
          <Label>Border Radius (px)</Label>
          <Input
            type="number"
            value={styling.borderRadius || 8}
            onChange={(e) =>
              onUpdate({
                styling: {
                  ...styling,
                  borderRadius: parseInt(e.target.value) || 8,
                },
              })
            }
            min={0}
          />
        </div>

        <div>
          <Label>Padding (px)</Label>
          <Input
            type="number"
            value={styling.padding || 16}
            onChange={(e) =>
              onUpdate({
                styling: {
                  ...styling,
                  padding: parseInt(e.target.value) || 16,
                },
              })
            }
            min={0}
          />
        </div>

        <div>
          <Label>Opacity</Label>
          <Input
            type="number"
            value={styling.opacity || 1}
            onChange={(e) =>
              onUpdate({
                styling: {
                  ...styling,
                  opacity: parseFloat(e.target.value) || 1,
                },
              })
            }
            min={0}
            max={1}
            step={0.1}
          />
        </div>
      </div>

      <div>
        <Label>Custom CSS</Label>
        <Textarea
          value={styling.customCSS || ''}
          onChange={(e) =>
            onUpdate({
              styling: { ...styling, customCSS: e.target.value },
            })
          }
          placeholder="Additional CSS styles"
          rows={4}
          className="font-mono text-xs"
        />
      </div>
    </div>
  );
}

function FilterSettings({
  widget,
  onUpdate,
}: {
  widget: Widget;
  onUpdate: (updates: Partial<Widget>) => void;
}) {
  const filters = widget.filters || [];

  const addFilter = () => {
    onUpdate({
      filters: [
        ...filters,
        {
          field: '',
          operator: 'equals' as FilterOperator,
          value: '',
          isUserEditable: false,
        },
      ],
    });
  };

  const removeFilter = (index: number) => {
    onUpdate({
      filters: filters.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Widget Filters</Label>
        <Button size="sm" onClick={addFilter}>
          Add Filter
        </Button>
      </div>

      {filters.length === 0 && (
        <Card className="p-4 text-center">
          <p className="text-sm text-muted-foreground">No filters configured</p>
        </Card>
      )}

      {filters.map((filter, index) => (
        <Card key={index} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Filter {index + 1}</Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeFilter(index)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div>
            <Label className="text-xs">Field</Label>
            <Input
              value={filter.field}
              onChange={(e) => {
                const newFilters = [...filters];
                newFilters[index] = { ...filter, field: e.target.value };
                onUpdate({ filters: newFilters });
              }}
              placeholder="e.g., keyword, date"
              className="h-8"
            />
          </div>

          <div>
            <Label className="text-xs">Operator</Label>
            <Select
              value={filter.operator}
              onValueChange={(value) => {
                const newFilters = [...filters];
                newFilters[index] = {
                  ...filter,
                  operator: value as FilterOperator,
                };
                onUpdate({ filters: newFilters });
              }}
            >
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="equals">Equals</SelectItem>
                <SelectItem value="not_equals">Not Equals</SelectItem>
                <SelectItem value="contains">Contains</SelectItem>
                <SelectItem value="not_contains">Not Contains</SelectItem>
                <SelectItem value="greater_than">Greater Than</SelectItem>
                <SelectItem value="less_than">Less Than</SelectItem>
                <SelectItem value="in">In</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Value</Label>
            <Input
              value={filter.value}
              onChange={(e) => {
                const newFilters = [...filters];
                newFilters[index] = { ...filter, value: e.target.value };
                onUpdate({ filters: newFilters });
              }}
              placeholder="Filter value"
              className="h-8"
            />
          </div>
        </Card>
      ))}
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function WidgetConfigurator({
  widget,
  onUpdate,
  onClose,
}: WidgetConfiguratorProps) {
  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div>
          <h3 className="font-semibold">Configure Widget</h3>
          <p className="text-xs text-muted-foreground">{widget.type}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <Tabs defaultValue="general" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="general" className="text-xs">
                <Settings className="h-3 w-3 mr-1" />
                General
              </TabsTrigger>
              <TabsTrigger value="data" className="text-xs">
                <Database className="h-3 w-3 mr-1" />
                Data
              </TabsTrigger>
              <TabsTrigger value="style" className="text-xs">
                <Palette className="h-3 w-3 mr-1" />
                Style
              </TabsTrigger>
              <TabsTrigger value="filters" className="text-xs">
                <FilterIcon className="h-3 w-3 mr-1" />
                Filters
              </TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="mt-4">
              <GeneralSettings widget={widget} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="data" className="mt-4">
              <DataSourceSettings widget={widget} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="style" className="mt-4">
              <StylingSettings widget={widget} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="filters" className="mt-4">
              <FilterSettings widget={widget} onUpdate={onUpdate} />
            </TabsContent>
          </Tabs>
        </div>
      </ScrollArea>
    </div>
  );
}
