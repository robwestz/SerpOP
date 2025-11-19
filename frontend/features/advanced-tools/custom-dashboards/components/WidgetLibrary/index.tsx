/**
 * WidgetLibrary Component
 * Widget categories, search, preview, and drag-to-canvas functionality
 * 8 Categories: Metrics, Charts, Tables, Text, SEO, Analytics, Social, Custom
 */

'use client';

import React, { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useDraggable } from '@dnd-kit/core';
import { WidgetType, WidgetCategory, WidgetDefinition } from '../../types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Search,
  TrendingUp,
  BarChart3,
  Table2,
  Type,
  Search as SearchIcon,
  LineChart,
  Share2,
  Plus,
  Star,
  Clock,
  Activity,
  PieChart,
  AreaChart,
  Gauge,
  List,
  Heading,
  FileText,
  Link2,
  Users,
  Twitter,
  Image,
  Video,
  Code,
} from 'lucide-react';

// ============================================================================
// Widget Definitions
// ============================================================================

const widgetDefinitions: WidgetDefinition[] = [
  // Metrics Category
  {
    type: 'metric-single',
    name: 'Single Metric',
    description: 'Display a single key metric with trend',
    category: 'metrics',
    icon: <TrendingUp className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 3, h: 2, minW: 2, minH: 2 },
    customizable: true,
  },
  {
    type: 'metric-kpi',
    name: 'KPI Card',
    description: 'Key Performance Indicator with comparison',
    category: 'metrics',
    icon: <Activity className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 3, h: 2, minW: 2, minH: 2 },
    customizable: true,
  },
  {
    type: 'metric-stat',
    name: 'Stat Display',
    description: 'Simple statistic display',
    category: 'metrics',
    icon: <TrendingUp className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: false,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 2, h: 2, minW: 2, minH: 2 },
    customizable: true,
  },

  // Charts Category
  {
    type: 'chart-line',
    name: 'Line Chart',
    description: 'Visualize trends over time',
    category: 'charts',
    icon: <LineChart className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: true,
        showAxes: true,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'chart-bar',
    name: 'Bar Chart',
    description: 'Compare values across categories',
    category: 'charts',
    icon: <BarChart3 className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: true,
        showAxes: true,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'chart-pie',
    name: 'Pie Chart',
    description: 'Show proportions and percentages',
    category: 'charts',
    icon: <PieChart className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 4, h: 4, minW: 3, minH: 3 },
    customizable: true,
  },
  {
    type: 'chart-area',
    name: 'Area Chart',
    description: 'Show volume and trends',
    category: 'charts',
    icon: <AreaChart className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: true,
        showAxes: true,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'chart-gauge',
    name: 'Gauge Chart',
    description: 'Display progress or percentage',
    category: 'charts',
    icon: <Gauge className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 3, h: 3, minW: 3, minH: 3 },
    customizable: true,
  },

  // Tables Category
  {
    type: 'table-data',
    name: 'Data Table',
    description: 'Display tabular data with sorting',
    category: 'tables',
    icon: <Table2 className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: false,
        showLabels: true,
        showGrid: true,
        showAxes: false,
        responsive: true,
        limit: 10,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'table-leaderboard',
    name: 'Leaderboard',
    description: 'Ranked list with top performers',
    category: 'tables',
    icon: <List className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: false,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
        limit: 10,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 4, h: 4, minW: 3, minH: 3 },
    customizable: true,
  },

  // Text Category
  {
    type: 'text-heading',
    name: 'Heading',
    description: 'Section heading or title',
    category: 'text',
    icon: <Heading className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: false,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 12, h: 1, minW: 2, minH: 1 },
    customizable: true,
  },
  {
    type: 'text-paragraph',
    name: 'Paragraph',
    description: 'Text content block',
    category: 'text',
    icon: <Type className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: false,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 2, minW: 3, minH: 2 },
    customizable: true,
  },
  {
    type: 'text-markdown',
    name: 'Markdown',
    description: 'Rich text with markdown support',
    category: 'text',
    icon: <FileText className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 3, minW: 3, minH: 2 },
    customizable: true,
  },

  // SEO Category
  {
    type: 'seo-keywords',
    name: 'Keyword List',
    description: 'Display keyword rankings and metrics',
    category: 'seo',
    icon: <SearchIcon className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: true,
        showLabels: true,
        showGrid: true,
        showAxes: false,
        responsive: true,
        limit: 20,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'seo-rankings',
    name: 'Ranking Chart',
    description: 'Visualize ranking changes over time',
    category: 'seo',
    icon: <TrendingUp className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: true,
        showAxes: true,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'seo-backlinks',
    name: 'Backlink Count',
    description: 'Display backlink metrics',
    category: 'seo',
    icon: <Link2 className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 3, h: 2, minW: 2, minH: 2 },
    customizable: true,
  },

  // Analytics Category
  {
    type: 'analytics-traffic',
    name: 'Traffic Chart',
    description: 'Website traffic over time',
    category: 'analytics',
    icon: <Users className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: true,
        showAxes: true,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
  {
    type: 'analytics-funnel',
    name: 'Conversion Funnel',
    description: 'Visualize conversion stages',
    category: 'analytics',
    icon: <Activity className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
        animated: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 4, h: 4, minW: 3, minH: 3 },
    customizable: true,
  },

  // Social Category
  {
    type: 'social-twitter',
    name: 'Twitter Feed',
    description: 'Display Twitter feed or timeline',
    category: 'social',
    icon: <Twitter className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
        limit: 5,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 4, h: 5, minW: 3, minH: 4 },
    customizable: true,
  },
  {
    type: 'social-metrics',
    name: 'Social Metrics',
    description: 'Social media engagement metrics',
    category: 'social',
    icon: <Share2 className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: true,
        showTooltip: true,
        showLabels: true,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 3, minW: 4, minH: 3 },
    customizable: true,
  },

  // Custom Category
  {
    type: 'custom-embed',
    name: 'Embed',
    description: 'Embed external content',
    category: 'custom',
    icon: <Code className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: true,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 3, minH: 3 },
    customizable: true,
  },
  {
    type: 'custom-image',
    name: 'Image',
    description: 'Display an image',
    category: 'custom',
    icon: <Image className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: false,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 4, h: 3, minW: 2, minH: 2 },
    customizable: true,
  },
  {
    type: 'custom-video',
    name: 'Video',
    description: 'Embed video player',
    category: 'custom',
    icon: <Video className="h-4 w-4" />,
    defaultConfig: {
      displayOptions: {
        showTitle: false,
        showLegend: false,
        showTooltip: false,
        showLabels: false,
        showGrid: false,
        showAxes: false,
        responsive: true,
      },
    },
    defaultStyle: {},
    defaultSize: { w: 6, h: 4, minW: 4, minH: 3 },
    customizable: true,
  },
];

// ============================================================================
// Category Definitions
// ============================================================================

const categories = [
  {
    id: 'all',
    name: 'All Widgets',
    icon: <Plus className="h-4 w-4" />,
    description: 'All available widgets',
  },
  {
    id: 'metrics',
    name: 'Metrics',
    icon: <TrendingUp className="h-4 w-4" />,
    description: 'KPIs and single metrics',
  },
  {
    id: 'charts',
    name: 'Charts',
    icon: <BarChart3 className="h-4 w-4" />,
    description: 'Data visualizations',
  },
  {
    id: 'tables',
    name: 'Tables',
    icon: <Table2 className="h-4 w-4" />,
    description: 'Tabular data displays',
  },
  {
    id: 'text',
    name: 'Text',
    icon: <Type className="h-4 w-4" />,
    description: 'Text and content blocks',
  },
  {
    id: 'seo',
    name: 'SEO',
    icon: <SearchIcon className="h-4 w-4" />,
    description: 'SEO-specific widgets',
  },
  {
    id: 'analytics',
    name: 'Analytics',
    icon: <LineChart className="h-4 w-4" />,
    description: 'Analytics and tracking',
  },
  {
    id: 'social',
    name: 'Social',
    icon: <Share2 className="h-4 w-4" />,
    description: 'Social media widgets',
  },
  {
    id: 'custom',
    name: 'Custom',
    icon: <Code className="h-4 w-4" />,
    description: 'Custom and embeds',
  },
];

// ============================================================================
// Widget Card Component
// ============================================================================

interface WidgetCardProps {
  widget: WidgetDefinition;
  onAdd: (widget: WidgetDefinition) => void;
}

const WidgetCard: React.FC<WidgetCardProps> = ({ widget, onAdd }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:shadow-md',
        isHovered && 'ring-2 ring-blue-500'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onAdd(widget)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              {widget.icon}
            </div>
            <div>
              <CardTitle className="text-sm font-medium">
                {widget.name}
              </CardTitle>
            </div>
          </div>
          {isHovered && (
            <Button size="icon" variant="ghost" className="h-6 w-6">
              <Plus className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-xs">
          {widget.description}
        </CardDescription>
        <div className="flex items-center gap-1 mt-2">
          <Badge variant="outline" className="text-xs">
            {widget.defaultSize.w}x{widget.defaultSize.h}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};

// ============================================================================
// Main WidgetLibrary Component
// ============================================================================

interface WidgetLibraryProps {
  onWidgetAdd?: (widget: WidgetDefinition) => void;
  recentWidgets?: WidgetType[];
  className?: string;
}

export const WidgetLibrary: React.FC<WidgetLibraryProps> = ({
  onWidgetAdd,
  recentWidgets = [],
  className,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Filter widgets
  const filteredWidgets = useMemo(() => {
    let widgets = widgetDefinitions;

    // Filter by category
    if (selectedCategory !== 'all') {
      widgets = widgets.filter((w) => w.category === selectedCategory);
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      widgets = widgets.filter(
        (w) =>
          w.name.toLowerCase().includes(query) ||
          w.description.toLowerCase().includes(query) ||
          w.category.toLowerCase().includes(query)
      );
    }

    return widgets;
  }, [selectedCategory, searchQuery]);

  // Recent widgets
  const recentWidgetDefinitions = useMemo(() => {
    return recentWidgets
      .map((type) => widgetDefinitions.find((w) => w.type === type))
      .filter((w): w is WidgetDefinition => w !== undefined)
      .slice(0, 6);
  }, [recentWidgets]);

  const handleWidgetAdd = (widget: WidgetDefinition) => {
    onWidgetAdd?.(widget);
  };

  return (
    <div className={cn('flex flex-col h-full bg-white', className)}>
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-3">Widget Library</h2>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search widgets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="w-full grid grid-cols-3 lg:grid-cols-5 mb-4">
              {categories.slice(0, 5).map((category) => (
                <TabsTrigger key={category.id} value={category.id} className="text-xs">
                  {category.icon}
                  <span className="ml-1 hidden lg:inline">{category.name}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Recent Widgets */}
            {recentWidgetDefinitions.length > 0 && selectedCategory === 'all' && (
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <h3 className="text-sm font-medium text-gray-700">
                    Recently Used
                  </h3>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {recentWidgetDefinitions.map((widget) => (
                    <WidgetCard
                      key={widget.type}
                      widget={widget}
                      onAdd={handleWidgetAdd}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* All Widgets */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-700">
                  {categories.find((c) => c.id === selectedCategory)?.name}
                </h3>
                <Badge variant="secondary">{filteredWidgets.length}</Badge>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {filteredWidgets.map((widget) => (
                  <WidgetCard
                    key={widget.type}
                    widget={widget}
                    onAdd={handleWidgetAdd}
                  />
                ))}
              </div>

              {filteredWidgets.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <SearchIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No widgets found</p>
                </div>
              )}
            </div>
          </Tabs>
        </div>
      </ScrollArea>
    </div>
  );
};

export default WidgetLibrary;
