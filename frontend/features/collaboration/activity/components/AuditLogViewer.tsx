/**
 * AuditLogViewer Component
 * Comprehensive audit log table with filters and export
 * LOC Target: 400
 */

'use client';

import React, { useState, useMemo } from 'react';
import { useAuditLogs, useExportAuditLogs } from '../hooks/use-audit-logs';
import type { AuditLog, AuditLogFilters, AuditAction, ResourceType } from '../types';

interface AuditLogViewerProps {
  teamId: string;
}

const AuditLogRow: React.FC<{ log: AuditLog; onViewDetails: (log: AuditLog) => void }> = ({
  log,
  onViewDetails,
}) => {
  const getActionColor = (action: AuditAction) => {
    const colors: Record<AuditAction, string> = {
      create: 'green',
      read: 'blue',
      update: 'yellow',
      delete: 'red',
      execute: 'purple',
      export: 'indigo',
      import: 'pink',
    };
    return colors[action] || 'gray';
  };

  return (
    <tr className="border-b hover:bg-gray-50">
      <td className="px-4 py-3 text-sm">
        {new Date(log.timestamp).toLocaleString()}
      </td>
      <td className="px-4 py-3 text-sm font-medium">{log.userName}</td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-${getActionColor(log.action)}-100 text-${getActionColor(log.action)}-800`}
        >
          {log.action}
        </span>
      </td>
      <td className="px-4 py-3 text-sm">{log.resourceType}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{log.resourceName || log.resourceId}</td>
      <td className="px-4 py-3">
        {log.success ? (
          <span className="text-green-600 text-sm">✓</span>
        ) : (
          <span className="text-red-600 text-sm">✗</span>
        )}
      </td>
      <td className="px-4 py-3">
        <button
          onClick={() => onViewDetails(log)}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          View
        </button>
      </td>
    </tr>
  );
};

export const AuditLogViewer: React.FC<AuditLogViewerProps> = ({ teamId }) => {
  const [filters, setFilters] = useState<AuditLogFilters>({
    page: 1,
    limit: 25,
    sortBy: 'timestamp',
    sortOrder: 'desc',
  });
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const { data, isLoading } = useAuditLogs(teamId, filters);
  const exportMutation = useExportAuditLogs(teamId);

  const logs = useMemo(() => data?.logs || [], [data]);

  const handleExport = () => {
    exportMutation.mutate(filters);
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const handleSearch = (search: string) => {
    setFilters((prev) => ({ ...prev, search, page: 1 }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Audit Logs</h2>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search logs..."
              onChange={(e) => handleSearch(e.target.value)}
              className="px-4 py-2 border rounded"
            />
            <button
              onClick={handleExport}
              disabled={exportMutation.isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {exportMutation.isPending ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resource Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resource</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  No audit logs found
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <AuditLogRow
                  key={log.id}
                  log={log}
                  onViewDetails={setSelectedLog}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.total > filters.limit! && (
        <div className="px-6 py-4 border-t flex items-center justify-between">
          <span className="text-sm text-gray-700">
            Showing {logs.length} of {data.total} logs
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => handlePageChange(filters.page! - 1)}
              disabled={filters.page === 1}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-3 py-1">
              Page {filters.page} of {Math.ceil(data.total / filters.limit!)}
            </span>
            <button
              onClick={() => handlePageChange(filters.page! + 1)}
              disabled={!data.hasMore}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">Audit Log Details</h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">User</label>
                <p className="text-sm text-gray-900">{selectedLog.userName} ({selectedLog.userEmail})</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Action</label>
                <p className="text-sm text-gray-900">{selectedLog.action}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Resource</label>
                <p className="text-sm text-gray-900">
                  {selectedLog.resourceType}: {selectedLog.resourceName || selectedLog.resourceId}
                </p>
              </div>
              {selectedLog.changes && selectedLog.changes.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Changes</label>
                  <div className="mt-2 space-y-2">
                    {selectedLog.changes.map((change, idx) => (
                      <div key={idx} className="p-2 bg-gray-50 rounded text-sm">
                        <div className="font-medium">{change.field}</div>
                        <div className="text-red-600">- {JSON.stringify(change.oldValue)}</div>
                        <div className="text-green-600">+ {JSON.stringify(change.newValue)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogViewer;
