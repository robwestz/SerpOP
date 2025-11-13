/**
 * DashboardBuilder Component
 * Main canvas with drag-and-drop grid layout, toolbar, and real-time preview
 * Features: react-grid-layout, undo/redo, keyboard shortcuts, responsive breakpoints
 */

'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Responsive, WidthProvider, Layout } from 'react-grid-layout';
import { cn } from '@/lib/utils';
import { useDashboard, useUpdateDashboard, useSaveDashboardLayout } from '../../hooks/use-dashboards';
import { useDashboardBuilder } from '../../hooks/use-dashboard-builder';
import { Dashboard, DashboardWidget, GridLayoutItem } from '../../types';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Save,
  Undo,
  Redo,
  Eye,
  EyeOff,
  Settings,
  Share2,
  Download,
  Grid3x3,
  Lock,
  Unlock,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Monitor,
  Tablet,
  Smartphone,
  Plus,
  Trash2,
  Copy,
  Layout as LayoutIcon,
} from 'lucide-react';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

// Responsive Grid Layout
const ResponsiveGridLayout = WidthProvider(Responsive);

// ============================================================================
// Props Interface
// ============================================================================

interface DashboardBuilderProps {
  dashboardId: string;
  onWidgetClick?: (widgetId: string) => void;
  onSettingsClick?: () => void;
  onShareClick?: () => void;
  onExportClick?: () => void;
  className?: string;
}

// ============================================================================
// Toolbar Component
// ============================================================================

interface ToolbarProps {
  dashboard: Dashboard | undefined;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  preview: boolean;
  showGrid: boolean;
  snapToGrid: boolean;
  currentBreakpoint: 'desktop' | 'tablet' | 'mobile';
  zoomLevel: number;
  canUndo: boolean;
  canRedo: boolean;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onTogglePreview: () => void;
  onToggleGrid: () => void;
  onToggleSnapToGrid: () => void;
  onBreakpointChange: (breakpoint: 'desktop' | 'tablet' | 'mobile') => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onSettingsClick?: () => void;
  onShareClick?: () => void;
  onExportClick?: () => void;
}

const Toolbar: React.FC<ToolbarProps> = ({
  dashboard,
  hasUnsavedChanges,
  isSaving,
  preview,
  showGrid,
  snapToGrid,
  currentBreakpoint,
  zoomLevel,
  canUndo,
  canRedo,
  onSave,
  onUndo,
  onRedo,
  onTogglePreview,
  onToggleGrid,
  onToggleSnapToGrid,
  onBreakpointChange,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onSettingsClick,
  onShareClick,
  onExportClick,
}) => {
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
      {/* Left: Dashboard Info */}
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold text-gray-900">
          {dashboard?.name || 'Untitled Dashboard'}
        </h1>
        {hasUnsavedChanges && (
          <Badge variant="outline" className="text-xs">
            Unsaved
          </Badge>
        )}
      </div>

      {/* Center: Main Actions */}
      <div className="flex items-center gap-2">
        <TooltipProvider>
          {/* Save */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSave}
                disabled={!hasUnsavedChanges || isSaving}
                className="gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Save dashboard (Ctrl+S)</p>
            </TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" className="h-6" />

          {/* Undo */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onUndo}
                disabled={!canUndo}
              >
                <Undo className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Undo (Ctrl+Z)</p>
            </TooltipContent>
          </Tooltip>

          {/* Redo */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onRedo}
                disabled={!canRedo}
              >
                <Redo className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Redo (Ctrl+Y)</p>
            </TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" className="h-6" />

          {/* Preview */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={preview ? 'default' : 'ghost'}
                size="icon"
                onClick={onTogglePreview}
              >
                {preview ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Toggle Preview (Ctrl+P)</p>
            </TooltipContent>
          </Tooltip>

          {/* Grid */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showGrid ? 'default' : 'ghost'}
                size="icon"
                onClick={onToggleGrid}
              >
                <Grid3x3 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Toggle Grid (Ctrl+G)</p>
            </TooltipContent>
          </Tooltip>

          {/* Snap to Grid */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={snapToGrid ? 'default' : 'ghost'}
                size="icon"
                onClick={onToggleSnapToGrid}
              >
                {snapToGrid ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Unlock className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Snap to Grid</p>
            </TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" className="h-6" />

          {/* Breakpoints */}
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={currentBreakpoint === 'desktop' ? 'default' : 'ghost'}
                  size="icon"
                  onClick={() => onBreakpointChange('desktop')}
                >
                  <Monitor className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Desktop View</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={currentBreakpoint === 'tablet' ? 'default' : 'ghost'}
                  size="icon"
                  onClick={() => onBreakpointChange('tablet')}
                >
                  <Tablet className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Tablet View</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={currentBreakpoint === 'mobile' ? 'default' : 'ghost'}
                  size="icon"
                  onClick={() => onBreakpointChange('mobile')}
                >
                  <Smartphone className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Mobile View</p>
              </TooltipContent>
            </Tooltip>
          </div>

          <Separator orientation="vertical" className="h-6" />

          {/* Zoom */}
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onZoomOut}>
                  <ZoomOut className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Zoom Out</p>
              </TooltipContent>
            </Tooltip>

            <Button
              variant="ghost"
              size="sm"
              onClick={onResetZoom}
              className="min-w-[60px]"
            >
              {zoomLevel}%
            </Button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onZoomIn}>
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Zoom In</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {/* Right: Secondary Actions */}
      <div className="flex items-center gap-2">
        <TooltipProvider>
          {/* Settings */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onSettingsClick}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Settings</p>
            </TooltipContent>
          </Tooltip>

          {/* Share */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onShareClick}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Share</p>
            </TooltipContent>
          </Tooltip>

          {/* Export */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onExportClick}
              >
                <Download className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Export</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
};

// ============================================================================
// Widget Wrapper Component
// ============================================================================

interface WidgetWrapperProps {
  widget: DashboardWidget;
  isSelected: boolean;
  isPreview: boolean;
  onSelect: (widgetId: string) => void;
  onDelete: (widgetId: string) => void;
  onDuplicate: (widgetId: string) => void;
  children?: React.ReactNode;
}

const WidgetWrapper: React.FC<WidgetWrapperProps> = ({
  widget,
  isSelected,
  isPreview,
  onSelect,
  onDelete,
  onDuplicate,
  children,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={cn(
        'relative h-full w-full rounded-lg border bg-white shadow-sm transition-all',
        isSelected && 'ring-2 ring-blue-500 ring-offset-2',
        isHovered && !isPreview && 'shadow-md',
        widget.isLocked && 'cursor-not-allowed opacity-70'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => !isPreview && onSelect(widget.id)}
    >
      {/* Widget Header */}
      {!isPreview && (
        <div className="flex items-center justify-between px-3 py-2 border-b bg-gray-50">
          <div className="flex items-center gap-2">
            {widget.isLocked && <Lock className="h-3 w-3 text-gray-400" />}
            <span className="text-sm font-medium text-gray-700">
              {widget.title}
            </span>
          </div>

          {isHovered && (
            <div className="flex items-center gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicate(widget.id);
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Duplicate</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(widget.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Delete</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </div>
      )}

      {/* Widget Content */}
      <div className="p-4 h-full overflow-auto">
        {children || (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              <LayoutIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">{widget.type}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Main DashboardBuilder Component
// ============================================================================

export const DashboardBuilder: React.FC<DashboardBuilderProps> = ({
  dashboardId,
  onWidgetClick,
  onSettingsClick,
  onShareClick,
  onExportClick,
  className,
}) => {
  // Fetch dashboard data
  const { data: dashboardData, isLoading } = useDashboard(dashboardId);
  const dashboard = dashboardData?.dashboard;

  // Mutations
  const updateDashboard = useUpdateDashboard();
  const saveDashboardLayout = useSaveDashboardLayout();

  // Builder state
  const {
    mode,
    selectedWidgetId,
    preview,
    showGrid,
    snapToGrid,
    currentBreakpoint,
    zoomLevel,
    hasUnsavedChanges,
    isSaving,
    canUndo,
    canRedo,
    addWidget,
    removeWidget,
    duplicateWidget,
    updateLayout,
    setSelectedWidget,
    togglePreview,
    toggleGrid,
    toggleSnapToGrid,
    setBreakpoint,
    setZoom,
    undo,
    redo,
    setDragging,
    setResizing,
  } = useDashboardBuilder(dashboard);

  // Container ref
  const containerRef = useRef<HTMLDivElement>(null);

  // ============================================================================
  // Layout Calculations
  // ============================================================================

  const breakpoints = useMemo(
    () => ({
      desktop: 1200,
      tablet: 768,
      mobile: 480,
    }),
    []
  );

  const cols = useMemo(
    () => ({
      desktop: 12,
      tablet: 8,
      mobile: 4,
    }),
    []
  );

  const layouts = useMemo(() => {
    if (!dashboard?.widgets) return { desktop: [], tablet: [], mobile: [] };

    const widgetLayouts = dashboard.widgets.map((widget) => widget.position);

    return {
      desktop: widgetLayouts,
      tablet: widgetLayouts,
      mobile: widgetLayouts,
    };
  }, [dashboard?.widgets]);

  // ============================================================================
  // Event Handlers
  // ============================================================================

  const handleLayoutChange = useCallback(
    (layout: Layout[], layouts: any) => {
      if (!dashboard || preview) return;
      updateLayout(layout as GridLayoutItem[]);
    },
    [dashboard, preview, updateLayout]
  );

  const handleSave = useCallback(() => {
    if (!dashboard) return;

    saveDashboardLayout.mutate({
      dashboardId: dashboard.id,
      layout: dashboard.layout,
    });
  }, [dashboard, saveDashboardLayout]);

  const handleWidgetSelect = useCallback(
    (widgetId: string) => {
      setSelectedWidget(widgetId);
      onWidgetClick?.(widgetId);
    },
    [setSelectedWidget, onWidgetClick]
  );

  const handleWidgetDelete = useCallback(
    (widgetId: string) => {
      removeWidget(widgetId);
    },
    [removeWidget]
  );

  const handleWidgetDuplicate = useCallback(
    (widgetId: string) => {
      duplicateWidget(widgetId);
    },
    [duplicateWidget]
  );

  const handleZoomIn = useCallback(() => {
    setZoom(Math.min(200, zoomLevel + 10));
  }, [zoomLevel, setZoom]);

  const handleZoomOut = useCallback(() => {
    setZoom(Math.max(25, zoomLevel - 10));
  }, [zoomLevel, setZoom]);

  const handleResetZoom = useCallback(() => {
    setZoom(100);
  }, [setZoom]);

  // ============================================================================
  // Keyboard Shortcuts
  // ============================================================================

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  // ============================================================================
  // Render
  // ============================================================================

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-lg text-gray-600">Dashboard not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-screen bg-gray-50', className)}>
      {/* Toolbar */}
      <Toolbar
        dashboard={dashboard}
        hasUnsavedChanges={hasUnsavedChanges}
        isSaving={isSaving}
        preview={preview}
        showGrid={showGrid}
        snapToGrid={snapToGrid}
        currentBreakpoint={currentBreakpoint}
        zoomLevel={zoomLevel}
        canUndo={canUndo}
        canRedo={canRedo}
        onSave={handleSave}
        onUndo={undo}
        onRedo={redo}
        onTogglePreview={togglePreview}
        onToggleGrid={toggleGrid}
        onToggleSnapToGrid={toggleSnapToGrid}
        onBreakpointChange={setBreakpoint}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
        onSettingsClick={onSettingsClick}
        onShareClick={onShareClick}
        onExportClick={onExportClick}
      />

      {/* Canvas */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-6"
        style={{
          transform: `scale(${zoomLevel / 100})`,
          transformOrigin: 'top left',
        }}
      >
        <ResponsiveGridLayout
          className={cn(
            'layout',
            showGrid && 'grid-visible',
            snapToGrid && 'snap-to-grid'
          )}
          layouts={layouts}
          breakpoints={breakpoints}
          cols={cols}
          rowHeight={dashboard.layout.rowHeight}
          margin={dashboard.layout.margin}
          containerPadding={dashboard.layout.padding}
          isDraggable={!preview && dashboard.layout.isDraggable}
          isResizable={!preview && dashboard.layout.isResizable}
          compactType={dashboard.layout.compactType}
          preventCollision={dashboard.settings.preventCollision}
          onLayoutChange={handleLayoutChange}
          onDragStart={() => setDragging(true)}
          onDragStop={() => setDragging(false)}
          onResizeStart={() => setResizing(true)}
          onResizeStop={() => setResizing(false)}
        >
          {dashboard.widgets.map((widget) => (
            <div key={widget.id} data-grid={widget.position}>
              <WidgetWrapper
                widget={widget}
                isSelected={selectedWidgetId === widget.id}
                isPreview={preview}
                onSelect={handleWidgetSelect}
                onDelete={handleWidgetDelete}
                onDuplicate={handleWidgetDuplicate}
              >
                {/* Widget content will be rendered here */}
              </WidgetWrapper>
            </div>
          ))}
        </ResponsiveGridLayout>
      </div>
    </div>
  );
};

export default DashboardBuilder;
