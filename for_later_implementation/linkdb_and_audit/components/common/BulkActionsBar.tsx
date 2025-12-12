/**
 * BulkActionsBar Component
 * 
 * Floating action bar that appears when items are selected.
 * Provides bulk operations like delete, export, etc.
 * 
 * @component
 * @example
 * ```tsx
 * <BulkActionsBar
 *   selectedCount={5}
 *   onDelete={() => handleBulkDelete()}
 *   onExport={() => handleExport()}
 *   onClearSelection={() => setSelected([])}
 * />
 * ```
 */

import { X, Trash2, Download, Edit } from 'lucide-react';

interface BulkActionsBarProps {
  /** Number of selected items */
  selectedCount: number;
  
  /** Delete handler */
  onDelete?: () => void;
  
  /** Export handler */
  onExport?: () => void;
  
  /** Bulk edit handler */
  onEdit?: () => void;
  
  /** Clear selection handler */
  onClearSelection: () => void;
  
  /** Custom actions */
  customActions?: React.ReactNode;
  
  /** Loading state */
  isLoading?: boolean;
}

export default function BulkActionsBar({
  selectedCount,
  onDelete,
  onExport,
  onEdit,
  onClearSelection,
  customActions,
  isLoading = false,
}: BulkActionsBarProps) {
  // Don't show if nothing selected
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 animate-slide-up">
      <div className="bg-blue-600 dark:bg-blue-700 text-white rounded-lg shadow-2xl px-6 py-4 flex items-center gap-4">
        {/* Selection count */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-semibold">
            {selectedCount}
          </div>
          <span className="font-medium">
            {selectedCount === 1 ? '1 item selected' : `${selectedCount} items selected`}
          </span>
        </div>

        {/* Divider */}
        <div className="w-px h-8 bg-white/30" />

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Export */}
          {onExport && (
            <button
              onClick={onExport}
              disabled={isLoading}
              className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Export selected"
            >
              <Download className="w-4 h-4" />
              <span className="text-sm font-medium">Export</span>
            </button>
          )}

          {/* Bulk Edit */}
          {onEdit && (
            <button
              onClick={onEdit}
              disabled={isLoading}
              className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Bulk edit"
            >
              <Edit className="w-4 h-4" />
              <span className="text-sm font-medium">Edit</span>
            </button>
          )}

          {/* Delete */}
          {onDelete && (
            <button
              onClick={onDelete}
              disabled={isLoading}
              className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Delete selected"
            >
              <Trash2 className="w-4 h-4" />
              <span className="text-sm font-medium">Delete</span>
            </button>
          )}

          {/* Custom actions */}
          {customActions}
        </div>

        {/* Clear selection */}
        <button
          onClick={onClearSelection}
          disabled={isLoading}
          className="ml-2 p-2 rounded-lg hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title="Clear selection"
          aria-label="Clear selection"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
