/**
 * ReportBuilder Component
 *
 * Main report builder interface with drag-and-drop functionality.
 * Features:
 * - Drag-and-drop canvas with grid layout
 * - Widget library sidebar
 * - Widget configuration panel
 * - Real-time preview
 * - Save/update functionality
 * - Undo/redo support
 * - Zoom controls
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
  PointerSensor,
} from '@dnd-kit/core';
import {
  restrictToWindowEdges,
  restrictToParentElement,
} from '@dnd-kit/modifiers';
import {
  Save,
  Undo,
  Redo,
  Eye,
  EyeOff,
  ZoomIn,
  ZoomOut,
  Grid3x3,
  Settings,
  MoreVertical,
  Download,
  Share2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { useReportBuilder } from '../../hooks/use-report-builder';
import { useReportManager } from '../../hooks/use-reports';
import type { Report, WidgetType } from '../../types';
import { ReportCanvas } from './ReportCanvas';
import { WidgetLibrary } from '../WidgetLibrary/WidgetLibrary';
import { WidgetConfigurator } from '../WidgetConfigurator/WidgetConfigurator';
import { ReportSettingsPanel } from './ReportSettingsPanel';

// ============================================================================
// TYPES
// ============================================================================

interface ReportBuilderProps {
  report?: Report;
  onSave?: (report: Report) => void;
  onCancel?: () => void;
  className?: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function ReportBuilder({
  report: initialReport,
  onSave,
  onCancel,
  className,
}: ReportBuilderProps) {
  const { toast } = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Report builder state
  const builder = useReportBuilder(initialReport);
  const reportManager = useReportManager(initialReport?.id);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 10,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    })
  );

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (!over) {
        setActiveId(null);
        return;
      }

      // If dropping a new widget from library
      if (active.data.current?.type === 'widget-library-item') {
        const widgetType = active.data.current.widgetType as WidgetType;
        const dropPosition = active.data.current.position;

        builder.addWidget(widgetType, dropPosition);

        toast({
          title: 'Widget added',
          description: `${widgetType} widget added to report`,
        });
      }

      // If moving existing widget
      if (active.data.current?.type === 'report-widget') {
        // Position update handled by ReportCanvas
      }

      setActiveId(null);
    },
    [builder, toast]
  );

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (!builder.report) return;

    try {
      await builder.saveReport();

      toast({
        title: 'Report saved',
        description: 'Your changes have been saved successfully.',
      });

      onSave?.(builder.report);
    } catch (error) {
      toast({
        title: 'Error saving report',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    }
  }, [builder, toast, onSave]);

  const handleExport = useCallback(
    async (format: 'pdf' | 'csv' | 'excel') => {
      if (!builder.report?.id) return;

      try {
        switch (format) {
          case 'pdf':
            await reportManager.exportPDF();
            break;
          case 'csv':
            await reportManager.exportCSV();
            break;
          case 'excel':
            await reportManager.exportExcel();
            break;
        }

        toast({
          title: 'Export started',
          description: `Exporting report as ${format.toUpperCase()}...`,
        });
      } catch (error) {
        toast({
          title: 'Export failed',
          description: error instanceof Error ? error.message : 'An error occurred',
          variant: 'destructive',
        });
      }
    },
    [builder.report, reportManager, toast]
  );

  const handleShare = useCallback(async () => {
    if (!builder.report?.id) return;

    try {
      const result = await reportManager.generateShareLink({
        expiresIn: 7 * 24 * 60 * 60, // 7 days
        allowDownload: true,
      });

      if (result) {
        await navigator.clipboard.writeText(result.shareUrl);
        toast({
          title: 'Share link copied',
          description: 'Share link has been copied to clipboard',
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to generate share link',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    }
  }, [builder.report, reportManager, toast]);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      // Already handled in useReportBuilder
    };

    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, []);

  // ============================================================================
  // RENDER
  // ============================================================================

  if (!builder.report) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">No report loaded</p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      modifiers={[restrictToWindowEdges]}
    >
      <div className={cn('flex h-full flex-col bg-background', className)}>
        {/* Header Toolbar */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              <Input
                value={builder.report.name}
                onChange={(e) =>
                  builder.updateReportSettings({ name: e.target.value })
                }
                className="text-lg font-semibold border-none shadow-none p-0 h-auto"
                placeholder="Untitled Report"
              />
              {builder.lastSaved && (
                <span className="text-xs text-muted-foreground">
                  Last saved: {builder.lastSaved.toLocaleTimeString()}
                </span>
              )}
            </div>

            {builder.isDirty && (
              <Badge variant="secondary" className="h-5">
                Unsaved changes
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Undo/Redo */}
            <div className="flex items-center gap-1 border-r pr-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={builder.undo}
                disabled={!builder.canUndo}
                title="Undo (Ctrl+Z)"
              >
                <Undo className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={builder.redo}
                disabled={!builder.canRedo}
                title="Redo (Ctrl+Y)"
              >
                <Redo className="h-4 w-4" />
              </Button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1 border-r pr-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => builder.setZoom(builder.zoom - 10)}
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground min-w-[50px] text-center">
                {builder.zoom}%
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => builder.setZoom(builder.zoom + 10)}
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>

            {/* Preview Mode */}
            <Button
              variant="ghost"
              size="sm"
              onClick={builder.togglePreviewMode}
              title={builder.isPreviewMode ? 'Edit Mode' : 'Preview Mode'}
            >
              {builder.isPreviewMode ? (
                <>
                  <EyeOff className="h-4 w-4 mr-2" />
                  Edit
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </>
              )}
            </Button>

            {/* Settings */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettings(true)}
              title="Report Settings"
            >
              <Settings className="h-4 w-4" />
            </Button>

            {/* Save Button */}
            <Button
              onClick={handleSave}
              disabled={!builder.isDirty || builder.isSaving}
              size="sm"
            >
              <Save className="h-4 w-4 mr-2" />
              {builder.isSaving ? 'Saving...' : 'Save'}
            </Button>

            {/* More Options */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExport('pdf')}>
                  <Download className="h-4 w-4 mr-2" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('csv')}>
                  <Download className="h-4 w-4 mr-2" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('excel')}>
                  <Download className="h-4 w-4 mr-2" />
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleShare}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Share Report
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {onCancel && (
                  <DropdownMenuItem onClick={onCancel}>Cancel</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex flex-1 overflow-hidden">
          {/* Widget Library Sidebar */}
          {builder.isWidgetLibraryOpen && !builder.isPreviewMode && (
            <div className="w-80 border-r overflow-y-auto">
              <WidgetLibrary
                onWidgetSelect={(widgetType) => builder.addWidget(widgetType)}
              />
            </div>
          )}

          {/* Canvas Area */}
          <div className="flex-1 overflow-auto bg-muted/20">
            <ReportCanvas
              report={builder.report}
              selectedWidgetId={builder.selectedWidgetId}
              zoom={builder.zoom}
              isPreviewMode={builder.isPreviewMode}
              onWidgetSelect={builder.selectWidget}
              onWidgetUpdate={builder.updateWidget}
              onWidgetDelete={builder.deleteWidget}
              onWidgetDuplicate={builder.duplicateWidget}
              onWidgetLayoutUpdate={builder.updateWidgetLayout}
              onBatchLayoutUpdate={builder.batchUpdateWidgetLayouts}
            />
          </div>

          {/* Configuration Panel */}
          {builder.isConfigPanelOpen && builder.selectedWidget && !builder.isPreviewMode && (
            <div className="w-96 border-l overflow-y-auto">
              <WidgetConfigurator
                widget={builder.selectedWidget}
                onUpdate={(updates) =>
                  builder.updateWidget(builder.selectedWidget!.id, updates)
                }
                onClose={() => builder.selectWidget(null)}
              />
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="flex items-center justify-between border-t px-4 py-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-4">
            <span>{builder.widgetCount} widgets</span>
            <Separator orientation="vertical" className="h-4" />
            <span>{builder.report.layout.columns} columns</span>
            {builder.selectedWidgetId && (
              <>
                <Separator orientation="vertical" className="h-4" />
                <span>Widget selected</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={builder.toggleWidgetLibrary}
              className="h-7"
            >
              <Grid3x3 className="h-3 w-3 mr-1" />
              {builder.isWidgetLibraryOpen ? 'Hide' : 'Show'} Library
            </Button>
          </div>
        </div>

        {/* Report Settings Modal */}
        {showSettings && (
          <ReportSettingsPanel
            settings={builder.report.settings}
            layout={builder.report.layout}
            onSettingsUpdate={builder.updateReportSettings}
            onLayoutUpdate={builder.updateReportLayout}
            onClose={() => setShowSettings(false)}
          />
        )}
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeId ? (
          <Card className="p-4 shadow-lg opacity-50">
            <p className="text-sm font-medium">Dragging widget...</p>
          </Card>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
