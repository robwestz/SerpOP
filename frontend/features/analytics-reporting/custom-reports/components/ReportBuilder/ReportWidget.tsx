/**
 * ReportWidget Component
 *
 * Individual widget renderer with drag, resize, and interaction capabilities.
 */

'use client';

import React, { useCallback, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  Copy,
  Trash2,
  GripVertical,
  Settings,
  Eye,
  EyeOff,
  MoreVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Widget, WidgetLayout } from '../../types';
import { WidgetRenderer } from '../WidgetRenderer/WidgetRenderer';

// ============================================================================
// TYPES
// ============================================================================

interface ReportWidgetProps {
  widget: Widget;
  reportId: string;
  isSelected: boolean;
  isPreviewMode: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<Widget>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (widgetId: string, layout: Partial<WidgetLayout>) => void;
  onResize: (widgetId: string, layout: Partial<WidgetLayout>) => void;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function ReportWidget({
  widget,
  reportId,
  isSelected,
  isPreviewMode,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onMove,
  onResize,
}: ReportWidgetProps) {
  const [isHovered, setIsHovered] = useState(false);

  // Drag configuration
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: widget.id,
    data: {
      type: 'report-widget',
      widget,
    },
    disabled: isPreviewMode || !widget.layout.isDraggable,
  });

  // Calculate widget position and size
  const widgetStyle: React.CSSProperties = {
    gridColumn: `span ${widget.layout.w}`,
    gridRow: `span ${widget.layout.h}`,
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : widget.isVisible ? 1 : 0.5,
    transition: 'opacity 0.2s, transform 0.2s',
    zIndex: isSelected ? 10 : widget.layout.zIndex || 1,
  };

  // Handle visibility toggle
  const handleToggleVisibility = useCallback(() => {
    onUpdate({ isVisible: !widget.isVisible });
  }, [widget.isVisible, onUpdate]);

  // Handle click
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (isPreviewMode) return;
      e.stopPropagation();
      onSelect();
    },
    [isPreviewMode, onSelect]
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div
      ref={setNodeRef}
      style={widgetStyle}
      className={cn(
        'report-widget relative group',
        isSelected && 'ring-2 ring-primary',
        isDragging && 'cursor-grabbing'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      <Card
        className={cn(
          'h-full overflow-hidden transition-shadow',
          isSelected && 'shadow-lg',
          !isPreviewMode && 'hover:shadow-md'
        )}
        style={{
          backgroundColor: widget.styling?.backgroundColor,
          borderColor: widget.styling?.borderColor,
          borderWidth: widget.styling?.borderWidth,
          borderRadius: widget.styling?.borderRadius,
          padding: widget.styling?.padding,
          opacity: widget.styling?.opacity,
        }}
      >
        {/* Widget Controls (Edit Mode Only) */}
        {!isPreviewMode && (isHovered || isSelected) && (
          <div className="absolute top-2 right-2 z-20 flex items-center gap-1">
            {/* Drag Handle */}
            {widget.layout.isDraggable && (
              <Button
                variant="secondary"
                size="sm"
                className="h-7 w-7 cursor-grab active:cursor-grabbing"
                {...attributes}
                {...listeners}
              >
                <GripVertical className="h-4 w-4" />
              </Button>
            )}

            {/* More Options */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm" className="h-7 w-7">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onSelect}>
                  <Settings className="h-4 w-4 mr-2" />
                  Configure
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleToggleVisibility}>
                  {widget.isVisible ? (
                    <>
                      <EyeOff className="h-4 w-4 mr-2" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 mr-2" />
                      Show
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onDuplicate}>
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onDelete} className="text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {/* Widget Content */}
        <div className="h-full overflow-auto">
          <WidgetRenderer widget={widget} reportId={reportId} />
        </div>

        {/* Resize Handle (Edit Mode Only) */}
        {!isPreviewMode && widget.layout.isResizable && (isHovered || isSelected) && (
          <div
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
            style={{
              background:
                'linear-gradient(135deg, transparent 50%, hsl(var(--primary)) 50%)',
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
              // Implement resize logic
            }}
          />
        )}
      </Card>
    </div>
  );
}
