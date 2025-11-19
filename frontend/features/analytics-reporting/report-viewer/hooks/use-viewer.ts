/**
 * Report Viewer Hooks
 */

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportAPIService } from '../../custom-reports/services/report-api.service';
import type { Report, ExportOptions } from '../types';

export function useReportViewer(reportId?: string) {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isPrintMode, setIsPrintMode] = useState(false);

  const { data: report, isLoading, error } = useQuery({
    queryKey: ['report-viewer', reportId],
    queryFn: () => reportAPIService.getReport(reportId!),
    enabled: !!reportId,
  });

  const toggleFullScreen = useCallback(() => {
    setIsFullScreen((prev) => !prev);
    if (!isFullScreen) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, [isFullScreen]);

  const togglePrintMode = useCallback(() => {
    setIsPrintMode((prev) => !prev);
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return {
    report,
    isLoading,
    error,
    isFullScreen,
    isPrintMode,
    toggleFullScreen,
    togglePrintMode,
    handlePrint,
  };
}

export function useExportReport() {
  const exportReport = useCallback(
    async (reportId: string, options: ExportOptions) => {
      switch (options.format) {
        case 'pdf':
          return reportAPIService.exportToPDF(reportId, options);
        case 'csv':
          return reportAPIService.exportToCSV(reportId);
        case 'excel':
          return reportAPIService.exportToExcel(reportId);
        case 'json':
          return reportAPIService.exportToJSON(reportId);
        default:
          throw new Error(`Unsupported format: ${options.format}`);
      }
    },
    []
  );

  return { exportReport };
}
