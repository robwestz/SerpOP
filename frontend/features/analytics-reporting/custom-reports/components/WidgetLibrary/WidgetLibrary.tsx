/**
 * WidgetLibrary Component
 *
 * Sidebar displaying available widgets organized by category.
 * Supports drag-to-canvas and search functionality.
 */

'use client';

import React, { useState, useMemo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  BarChart3,
  LineChart,
  PieChart,
  Table,
  Type,
  Gauge,
  Hash,
  TrendingUp,
  Grid3x3,
  Image,
  Minus,
  Space,
  Activity,
  Map,
  Target,
  Search,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import type { WidgetType } from '../../types';
import { WIDGET_CATEGORIES } from '../../types';

// ============================================================================
// WIDGET LIBRARY DATA
// ============================================================================

interface WidgetDefinition {
  type: WidgetType;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: string;
  isPremium?: boolean;
}

const WIDGET_LIBRARY: WidgetDefinition[] = [
  // Metrics
  {
    type: 'single_metric' as WidgetType,
    name: 'Single Metric',
    description: 'Display a single key metric',
    icon: <Hash className="h-4 w-4" />,
    category: 'metrics',
  },
  {
    type: 'metric_card' as WidgetType,
    name: 'Metric Card',
    description: 'Card with metric and trend',
    icon: <Target className="h-4 w-4" />,
    category: 'metrics',
  },
  {
    type: 'metric_comparison' as WidgetType,
    name: 'Metric Comparison',
    description: 'Compare metrics side-by-side',
    icon: <TrendingUp className="h-4 w-4" />,
    category: 'metrics',
  },
  {
    type: 'kpi_grid' as WidgetType,
    name: 'KPI Grid',
    description: 'Grid of key performance indicators',
    icon: <Grid3x3 className="h-4 w-4" />,
    category: 'metrics',
  },

  // Charts
  {
    type: 'line_chart' as WidgetType,
    name: 'Line Chart',
    description: 'Show trends over time',
    icon: <LineChart className="h-4 w-4" />,
    category: 'charts',
  },
  {
    type: 'bar_chart' as WidgetType,
    name: 'Bar Chart',
    description: 'Compare values across categories',
    icon: <BarChart3 className="h-4 w-4" />,
    category: 'charts',
  },
  {
    type: 'area_chart' as WidgetType,
    name: 'Area Chart',
    description: 'Filled line chart for volume data',
    icon: <Activity className="h-4 w-4" />,
    category: 'charts',
  },
  {
    type: 'pie_chart' as WidgetType,
    name: 'Pie Chart',
    description: 'Show proportions',
    icon: <PieChart className="h-4 w-4" />,
    category: 'charts',
  },
  {
    type: 'donut_chart' as WidgetType,
    name: 'Donut Chart',
    description: 'Pie chart with center hole',
    icon: <PieChart className="h-4 w-4" />,
    category: 'charts',
  },
  {
    type: 'funnel_chart' as WidgetType,
    name: 'Funnel Chart',
    description: 'Show conversion stages',
    icon: <TrendingUp className="h-4 w-4" />,
    category: 'charts',
  },

  // Tables
  {
    type: 'data_table' as WidgetType,
    name: 'Data Table',
    description: 'Tabular data display',
    icon: <Table className="h-4 w-4" />,
    category: 'tables',
  },
  {
    type: 'ranking_table' as WidgetType,
    name: 'Ranking Table',
    description: 'Table with ranking column',
    icon: <Table className="h-4 w-4" />,
    category: 'tables',
  },

  // Text
  {
    type: 'heading' as WidgetType,
    name: 'Heading',
    description: 'Section heading',
    icon: <Type className="h-4 w-4" />,
    category: 'text',
  },
  {
    type: 'text_block' as WidgetType,
    name: 'Text Block',
    description: 'Formatted text content',
    icon: <Type className="h-4 w-4" />,
    category: 'text',
  },
  {
    type: 'divider' as WidgetType,
    name: 'Divider',
    description: 'Horizontal line separator',
    icon: <Minus className="h-4 w-4" />,
    category: 'text',
  },
  {
    type: 'spacer' as WidgetType,
    name: 'Spacer',
    description: 'Empty space',
    icon: <Space className="h-4 w-4" />,
    category: 'text',
  },
  {
    type: 'image' as WidgetType,
    name: 'Image',
    description: 'Display an image',
    icon: <Image className="h-4 w-4" />,
    category: 'text',
  },

  // Advanced
  {
    type: 'gauge' as WidgetType,
    name: 'Gauge',
    description: 'Circular progress indicator',
    icon: <Gauge className="h-4 w-4" />,
    category: 'advanced',
  },
  {
    type: 'progress_bar' as WidgetType,
    name: 'Progress Bar',
    description: 'Linear progress indicator',
    icon: <Activity className="h-4 w-4" />,
    category: 'advanced',
  },
  {
    type: 'map' as WidgetType,
    name: 'Map',
    description: 'Geographic data visualization',
    icon: <Map className="h-4 w-4" />,
    category: 'advanced',
    isPremium: true,
  },
];

const CATEGORY_LABELS = {
  metrics: 'Metrics',
  charts: 'Charts',
  tables: 'Tables',
  text: 'Text & Media',
  advanced: 'Advanced',
};

// ============================================================================
// DRAGGABLE WIDGET ITEM
// ============================================================================

function WidgetLibraryItem({ widget }: { widget: WidgetDefinition }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `widget-library-${widget.type}`,
    data: {
      type: 'widget-library-item',
      widgetType: widget.type,
    },
  });

  return (
    <Card
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        'p-3 cursor-grab active:cursor-grabbing transition-all hover:shadow-md',
        isDragging && 'opacity-50'
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center text-primary">
          {widget.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium truncate">{widget.name}</h4>
            {widget.isPremium && (
              <Badge variant="secondary" className="h-4 text-[10px]">
                PRO
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {widget.description}
          </p>
        </div>
      </div>
    </Card>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface WidgetLibraryProps {
  onWidgetSelect?: (widgetType: WidgetType) => void;
}

export function WidgetLibrary({ onWidgetSelect }: WidgetLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<string[]>([
    'metrics',
    'charts',
  ]);

  // Filter widgets based on search
  const filteredWidgets = useMemo(() => {
    if (!searchQuery) return WIDGET_LIBRARY;

    const query = searchQuery.toLowerCase();
    return WIDGET_LIBRARY.filter(
      (widget) =>
        widget.name.toLowerCase().includes(query) ||
        widget.description.toLowerCase().includes(query) ||
        widget.category.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  // Group widgets by category
  const widgetsByCategory = useMemo(() => {
    const grouped: Record<string, WidgetDefinition[]> = {};

    filteredWidgets.forEach((widget) => {
      if (!grouped[widget.category]) {
        grouped[widget.category] = [];
      }
      grouped[widget.category].push(widget);
    });

    return grouped;
  }, [filteredWidgets]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-3">Widget Library</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search widgets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Widget Categories */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <Accordion
            type="multiple"
            value={expandedCategories}
            onValueChange={setExpandedCategories}
          >
            {Object.entries(widgetsByCategory).map(([category, widgets]) => (
              <AccordionItem key={category} value={category}>
                <AccordionTrigger className="text-sm font-medium">
                  {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] ||
                    category}
                  <Badge variant="secondary" className="ml-2 h-5">
                    {widgets.length}
                  </Badge>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2 pt-2">
                    {widgets.map((widget) => (
                      <WidgetLibraryItem key={widget.type} widget={widget} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {/* Empty State */}
          {filteredWidgets.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">
                No widgets found matching "{searchQuery}"
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t bg-muted/20">
        <p className="text-xs text-muted-foreground text-center">
          Drag widgets onto the canvas to add them to your report
        </p>
      </div>
    </div>
  );
}
