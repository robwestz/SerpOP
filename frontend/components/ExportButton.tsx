'use client';

import React, { useState } from 'react';
import { Download, FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiClient } from '@/lib/api/client';
import { useToast } from '@/hooks/useToast';

export type ExportFormat = 'pdf' | 'excel';
export type ExportType = 'keywords' | 'rankings' | 'analytics' | 'custom';

export interface ExportButtonProps {
  /**
   * Type of export (determines API endpoint and data structure)
   */
  type: ExportType;

  /**
   * Data to export
   */
  data: any;

  /**
   * Title for the exported file
   */
  title: string;

  /**
   * Optional metadata to include in export
   */
  metadata?: {
    tenant?: string;
    project?: string;
    dateRange?: { from: Date; to: Date };
  };

  /**
   * Button variant
   * @default 'outline'
   */
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';

  /**
   * Button size
   * @default 'default'
   */
  size?: 'default' | 'sm' | 'lg' | 'icon';

  /**
   * Custom class name
   */
  className?: string;

  /**
   * Show format selection dropdown
   * @default true
   */
  showFormatSelection?: boolean;

  /**
   * Default format if showFormatSelection is false
   * @default 'pdf'
   */
  defaultFormat?: ExportFormat;

  /**
   * Callback when export starts
   */
  onExportStart?: () => void;

  /**
   * Callback when export completes
   */
  onExportComplete?: (format: ExportFormat) => void;

  /**
   * Callback when export fails
   */
  onExportError?: (error: Error) => void;
}

/**
 * ExportButton Component
 *
 * Provides export functionality with support for PDF and Excel formats
 *
 * @example
 * ```tsx
 * <ExportButton
 *   type="keywords"
 *   data={keywordsData}
 *   title="Keywords Report"
 *   metadata={{ project: "My Project" }}
 * />
 * ```
 */
export function ExportButton({
  type,
  data,
  title,
  metadata,
  variant = 'outline',
  size = 'default',
  className = '',
  showFormatSelection = true,
  defaultFormat = 'pdf',
  onExportStart,
  onExportComplete,
  onExportError,
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  /**
   * Handle export action
   */
  const handleExport = async (format: ExportFormat) => {
    setIsExporting(true);
    onExportStart?.();

    try {
      // Prepare export request
      const exportData = {
        format,
        type,
        title,
        data,
        metadata,
      };

      // Make API request
      const response = await apiClient.post('/export', exportData, {
        responseType: 'blob',
      });

      // Create download link
      const blob = new Blob([response.data], {
        type:
          format === 'pdf'
            ? 'application/pdf'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${
        format === 'pdf' ? 'pdf' : 'xlsx'
      }`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      // Show success message
      toast({
        title: 'Export successful',
        description: `Your ${format.toUpperCase()} file has been downloaded.`,
        variant: 'default',
      });

      onExportComplete?.(format);
    } catch (error) {
      console.error('Export error:', error);

      toast({
        title: 'Export failed',
        description:
          error instanceof Error
            ? error.message
            : 'Failed to export data. Please try again.',
        variant: 'destructive',
      });

      onExportError?.(
        error instanceof Error ? error : new Error('Export failed')
      );
    } finally {
      setIsExporting(false);
    }
  };

  if (!showFormatSelection) {
    return (
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => handleExport(defaultFormat)}
        disabled={isExporting}
      >
        {isExporting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Exporting...
          </>
        ) : (
          <>
            <Download className="mr-2 h-4 w-4" />
            Export {defaultFormat.toUpperCase()}
          </>
        )}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={className}
          disabled={isExporting}
        >
          {isExporting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="mr-2 h-4 w-4" />
              Export
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() => handleExport('pdf')}
          disabled={isExporting}
        >
          <FileText className="mr-2 h-4 w-4" />
          <span>Export as PDF</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleExport('excel')}
          disabled={isExporting}
        >
          <FileSpreadsheet className="mr-2 h-4 w-4" />
          <span>Export as Excel</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Quick Export Buttons - Pre-configured for common use cases
 */
export function ExportKeywordsButton({
  keywords,
  title = 'Keywords Report',
  ...props
}: Omit<ExportButtonProps, 'type' | 'data' | 'title'> & {
  keywords: any[];
  title?: string;
}) {
  return (
    <ExportButton type="keywords" data={{ keywords }} title={title} {...props} />
  );
}

export function ExportRankingsButton({
  rankings,
  title = 'Rankings Report',
  ...props
}: Omit<ExportButtonProps, 'type' | 'data' | 'title'> & {
  rankings: any[];
  title?: string;
}) {
  return (
    <ExportButton type="rankings" data={{ rankings }} title={title} {...props} />
  );
}

export function ExportAnalyticsButton({
  analyticsData,
  title = 'Analytics Report',
  ...props
}: Omit<ExportButtonProps, 'type' | 'data' | 'title'> & {
  analyticsData: any;
  title?: string;
}) {
  return (
    <ExportButton
      type="analytics"
      data={analyticsData}
      title={title}
      {...props}
    />
  );
}
