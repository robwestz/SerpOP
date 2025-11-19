/**
 * DragDropEditor Component
 * Grid layout engine with breakpoints, alignment tools, and layer management
 */

'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { DashboardWidget, GridLayoutItem } from '../../types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignTop,
  AlignVerticalCenter,
  AlignBottom,
  Layers,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Grid3x3,
} from 'lucide-react';

interface DragDropEditorProps {
  widgets: DashboardWidget[];
  selectedWidgetIds: string[];
  onAlignWidgets?: (alignment: string) => void;
  onDistributeWidgets?: (direction: 'horizontal' | 'vertical') => void;
  onToggleWidgetLock?: (widgetId: string) => void;
  onToggleWidgetVisibility?: (widgetId: string) => void;
  onLayerChange?: (widgetId: string, direction: 'up' | 'down') => void;
  onSpacingChange?: (value: number) => void;
  className?: string;
}

export const DragDropEditor: React.FC<DragDropEditorProps> = ({
  widgets,
  selectedWidgetIds,
  onAlignWidgets,
  onDistributeWidgets,
  onToggleWidgetLock,
  onToggleWidgetVisibility,
  onLayerChange,
  onSpacingChange,
  className,
}) => {
  const [spacing, setSpacing] = useState(10);

  const handleSpacingChange = (value: number[]) => {
    setSpacing(value[0]);
    onSpacingChange?.(value[0]);
  };

  const selectedCount = selectedWidgetIds.length;

  return (
    <div className={cn('flex flex-col h-full bg-white border-l', className)}>
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-1">Layout Tools</h2>
        <p className="text-sm text-gray-500">
          {selectedCount > 0
            ? `${selectedCount} widget${selectedCount > 1 ? 's' : ''} selected`
            : 'Select widgets to use layout tools'}
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Alignment Tools */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Alignment</CardTitle>
              <CardDescription className="text-xs">
                Align selected widgets
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs mb-2 block">Horizontal</Label>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onAlignWidgets?.('left')}
                    disabled={selectedCount < 2}
                  >
                    <AlignLeft className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onAlignWidgets?.('center')}
                    disabled={selectedCount < 2}
                  >
                    <AlignCenter className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onAlignWidgets?.('right')}
                    disabled={selectedCount < 2}
                  >
                    <AlignRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-xs mb-2 block">Vertical</Label>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onAlignWidgets?.('top')}
                    disabled={selectedCount < 2}
                  >
                    <AlignTop className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onAlignWidgets?.('middle')}
                    disabled={selectedCount < 2}
                  >
                    <AlignVerticalCenter className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onAlignWidgets?.('bottom')}
                    disabled={selectedCount < 2}
                  >
                    <AlignBottom className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Distribution</CardTitle>
              <CardDescription className="text-xs">
                Distribute selected widgets evenly
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => onDistributeWidgets?.('horizontal')}
                  disabled={selectedCount < 3}
                >
                  Horizontal
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => onDistributeWidgets?.('vertical')}
                  disabled={selectedCount < 3}
                >
                  Vertical
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Spacing */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Spacing</CardTitle>
              <CardDescription className="text-xs">
                Adjust grid spacing
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Grid Gap</Label>
                  <span className="text-xs text-gray-600">{spacing}px</span>
                </div>
                <Slider
                  value={[spacing]}
                  onValueChange={handleSpacingChange}
                  min={0}
                  max={50}
                  step={5}
                />
              </div>
            </CardContent>
          </Card>

          {/* Layer Management */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Layers className="h-4 w-4" />
                Layers
              </CardTitle>
              <CardDescription className="text-xs">
                Manage widget order and visibility
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-64 overflow-auto">
                {widgets.map((widget, index) => (
                  <div
                    key={widget.id}
                    className={cn(
                      'flex items-center justify-between p-2 rounded-md hover:bg-gray-50',
                      selectedWidgetIds.includes(widget.id) && 'bg-blue-50'
                    )}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Grid3x3 className="h-3 w-3 text-gray-400 flex-shrink-0" />
                      <span className="text-xs truncate">{widget.title}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => onToggleWidgetVisibility?.(widget.id)}
                      >
                        {widget.isVisible ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => onToggleWidgetLock?.(widget.id)}
                      >
                        {widget.isLocked ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          <Unlock className="h-3 w-3" />
                        )}
                      </Button>
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 p-0"
                          onClick={() => onLayerChange?.(widget.id, 'up')}
                          disabled={index === 0}
                        >
                          <MoveUp className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 p-0"
                          onClick={() => onLayerChange?.(widget.id, 'down')}
                          disabled={index === widgets.length - 1}
                        >
                          <MoveDown className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
};

export default DragDropEditor;
