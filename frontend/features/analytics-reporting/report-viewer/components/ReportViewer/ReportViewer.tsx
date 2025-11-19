/**
 * ReportViewer Component - Full-screen report viewing
 */

'use client';

import React, { useState } from 'react';
import { X, Download, Share2, Printer, Maximize2, Minimize2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useReportViewer } from '../../hooks/use-viewer';
import { WidgetRenderer } from '../../../custom-reports/components/WidgetRenderer';
import { ExportManager } from '../ExportManager/ExportManager';

interface ReportViewerProps {
  reportId: string;
  onClose?: () => void;
}

export function ReportViewer({ reportId, onClose }: ReportViewerProps) {
  const { report, isLoading, isFullScreen, isPrintMode, toggleFullScreen, togglePrintMode, handlePrint } =
    useReportViewer(reportId);
  const [showExportManager, setShowExportManager] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Loading report...</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Report not found</p>
      </div>
    );
  }

  return (
    <div className={cn('fixed inset-0 z-50 bg-background', isPrintMode && 'print-mode')}>
      {/* Header */}
      {!isPrintMode && (
        <div className="flex items-center justify-between px-6 py-4 border-b print:hidden">
          <div>
            <h1 className="text-xl font-semibold">{report.name}</h1>
            {report.description && (
              <p className="text-sm text-muted-foreground">{report.description}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={togglePrintMode}>
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Button>
            <Button variant="ghost" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowExportManager(true)}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="ghost" size="sm" onClick={toggleFullScreen}>
              {isFullScreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Report Content */}
      <ScrollArea className="h-[calc(100vh-73px)] print:h-auto">
        <div
          className={cn(
            'max-w-7xl mx-auto p-8',
            isPrintMode && 'print:max-w-full print:p-0'
          )}
          style={{
            backgroundColor: report.layout.backgroundColor,
            padding: `${report.layout.padding}px`,
          }}
        >
          {/* Report Header */}
          {report.settings.logo && (
            <div className={cn('mb-8', `text-${report.settings.logoPosition || 'left'}`)}>
              <img
                src={report.settings.logo}
                alt="Logo"
                className="h-16 object-contain"
              />
            </div>
          )}

          {report.settings.headerText && (
            <div className="mb-8">
              <p className="text-sm text-muted-foreground">{report.settings.headerText}</p>
            </div>
          )}

          {/* Widgets Grid */}
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(${report.layout.columns}, 1fr)`,
              gap: `${report.layout.gap}px`,
            }}
          >
            {report.widgets
              .filter((widget) => widget.isVisible)
              .map((widget) => (
                <div
                  key={widget.id}
                  style={{
                    gridColumn: `span ${widget.layout.w}`,
                    gridRow: `span ${widget.layout.h}`,
                  }}
                >
                  <Card className="h-full overflow-hidden">
                    <WidgetRenderer widget={widget} reportId={report.id} />
                  </Card>
                </div>
              ))}
          </div>

          {/* Report Footer */}
          {report.settings.footerText && (
            <div className="mt-8 pt-8 border-t">
              <p className="text-sm text-muted-foreground text-center">
                {report.settings.footerText}
              </p>
            </div>
          )}

          {report.settings.showPageNumbers && (
            <div className="mt-4 text-center text-sm text-muted-foreground print:fixed print:bottom-4 print:right-4">
              Generated: {new Date().toLocaleDateString()}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Export Manager */}
      {showExportManager && (
        <ExportManager
          reportId={reportId}
          reportName={report.name}
          onClose={() => setShowExportManager(false)}
        />
      )}
    </div>
  );
}
