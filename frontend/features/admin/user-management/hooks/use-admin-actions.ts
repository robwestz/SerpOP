/**
 * Admin Actions Hook
 * Common administrative actions and utilities
 */

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { adminApiService } from '../../services/admin-api.service';

/**
 * Hook for managing admin action states and confirmations
 */
export function useAdminActions() {
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    variant?: 'default' | 'destructive';
  } | null>(null);

  const openConfirmDialog = useCallback(
    (
      title: string,
      message: string,
      onConfirm: () => void,
      variant: 'default' | 'destructive' = 'default'
    ) => {
      setConfirmAction({ title, message, onConfirm, variant });
      setIsConfirmDialogOpen(true);
    },
    []
  );

  const closeConfirmDialog = useCallback(() => {
    setIsConfirmDialogOpen(false);
    setConfirmAction(null);
  }, []);

  const handleConfirm = useCallback(() => {
    if (confirmAction) {
      confirmAction.onConfirm();
    }
    closeConfirmDialog();
  }, [confirmAction, closeConfirmDialog]);

  return {
    isConfirmDialogOpen,
    confirmAction,
    openConfirmDialog,
    closeConfirmDialog,
    handleConfirm,
  };
}

/**
 * Hook for exporting data
 */
export function useExportData() {
  const [isExporting, setIsExporting] = useState(false);

  const exportData = useCallback(
    async (
      type: string,
      filters: any,
      format: 'csv' | 'xlsx' | 'json' = 'csv'
    ) => {
      setIsExporting(true);
      try {
        const blob = await adminApiService.exportAnalytics(type, filters, format);

        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${type}-export-${Date.now()}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        toast.success('Data exported successfully');
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to export data');
      } finally {
        setIsExporting(false);
      }
    },
    []
  );

  return { exportData, isExporting };
}

/**
 * Hook for managing filters
 */
export function useAdminFilters<T extends Record<string, any>>(
  initialFilters: T
) {
  const [filters, setFilters] = useState<T>(initialFilters);

  const updateFilter = useCallback((key: keyof T, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateFilters = useCallback((newFilters: Partial<T>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  const clearFilter = useCallback((key: keyof T) => {
    setFilters((prev) => {
      const newFilters = { ...prev };
      delete newFilters[key];
      return newFilters;
    });
  }, []);

  return {
    filters,
    updateFilter,
    updateFilters,
    resetFilters,
    clearFilter,
  };
}

/**
 * Hook for pagination
 */
export function usePagination(initialPage: number = 1, initialLimit: number = 20) {
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);

  const nextPage = useCallback(() => {
    setPage((prev) => prev + 1);
  }, []);

  const prevPage = useCallback(() => {
    setPage((prev) => Math.max(1, prev - 1));
  }, []);

  const goToPage = useCallback((newPage: number) => {
    setPage(Math.max(1, newPage));
  }, []);

  const changeLimit = useCallback((newLimit: number) => {
    setLimit(newLimit);
    setPage(1); // Reset to first page when changing limit
  }, []);

  const reset = useCallback(() => {
    setPage(initialPage);
    setLimit(initialLimit);
  }, [initialPage, initialLimit]);

  return {
    page,
    limit,
    nextPage,
    prevPage,
    goToPage,
    changeLimit,
    reset,
  };
}

/**
 * Hook for search/filter with debounce
 */
export function useSearchDebounce(delay: number = 300) {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');

  const updateSearch = useCallback(
    (value: string) => {
      setSearchTerm(value);
      const timer = setTimeout(() => {
        setDebouncedTerm(value);
      }, delay);

      return () => clearTimeout(timer);
    },
    [delay]
  );

  return {
    searchTerm,
    debouncedTerm,
    updateSearch,
    setSearchTerm,
  };
}

/**
 * Hook for clipboard operations
 */
export function useClipboard() {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Copied to clipboard');

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  }, []);

  return { copy, copied };
}
