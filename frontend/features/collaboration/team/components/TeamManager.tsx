/**
 * TeamManager Component
 * Comprehensive team member management interface
 * LOC Target: 600
 */

'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  useTeamMembers,
  useUpdateMemberRole,
  useRemoveMember,
  useBulkMemberOperations,
  useExportMembers,
} from '../hooks/use-team-members';
import type {
  TeamMember,
  TeamRole,
  MemberStatus,
  MemberFilters,
  BulkOperationRequest,
} from '../types';
import { getRoleColor, getStatusColor, canManageRole } from '../types';

// ============================================================================
// TYPES
// ============================================================================

interface TeamManagerProps {
  teamId: string;
  currentUserRole: TeamRole;
  currentUserId: string;
  onMemberClick?: (member: TeamMember) => void;
  onInviteClick?: () => void;
}

interface ColumnDefinition {
  key: string;
  label: string;
  sortable: boolean;
  width?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const COLUMNS: ColumnDefinition[] = [
  { key: 'select', label: '', sortable: false, width: '40px' },
  { key: 'member', label: 'Member', sortable: true, width: '30%' },
  { key: 'role', label: 'Role', sortable: true, width: '15%' },
  { key: 'status', label: 'Status', sortable: true, width: '15%' },
  { key: 'department', label: 'Department', sortable: true, width: '15%' },
  { key: 'joinedAt', label: 'Joined', sortable: true, width: '15%' },
  { key: 'actions', label: 'Actions', sortable: false, width: '10%' },
];

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

// ============================================================================
// COMPONENT
// ============================================================================

export const TeamManager: React.FC<TeamManagerProps> = ({
  teamId,
  currentUserRole,
  currentUserId,
  onMemberClick,
  onInviteClick,
}) => {
  // ============================================================================
  // STATE
  // ============================================================================

  const [filters, setFilters] = useState<MemberFilters>({
    search: '',
    roles: [],
    status: [],
    sortBy: 'name',
    sortOrder: 'asc',
    page: 1,
    limit: 25,
  });

  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);
  const [memberToChangeRole, setMemberToChangeRole] = useState<TeamMember | null>(
    null
  );

  // ============================================================================
  // QUERIES & MUTATIONS
  // ============================================================================

  const {
    data: membersData,
    isLoading,
    error,
  } = useTeamMembers(teamId, filters);

  const updateRoleMutation = useUpdateMemberRole(teamId);
  const removeMemberMutation = useRemoveMember(teamId);
  const bulkOperationsMutation = useBulkMemberOperations(teamId);
  const exportMembersMutation = useExportMembers(teamId);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================

  const members = useMemo(() => membersData?.members || [], [membersData]);
  const total = useMemo(() => membersData?.total || 0, [membersData]);
  const hasMore = useMemo(() => membersData?.hasMore || false, [membersData]);

  const selectedCount = selectedMembers.size;
  const allSelected = members.length > 0 && selectedMembers.size === members.length;
  const someSelected = selectedMembers.size > 0 && !allSelected;

  // Filter statistics
  const stats = useMemo(() => {
    return {
      total: members.length,
      active: members.filter((m) => m.status === MemberStatus.ACTIVE).length,
      idle: members.filter((m) => m.status === MemberStatus.IDLE).length,
      offline: members.filter((m) => m.status === MemberStatus.OFFLINE).length,
      byRole: {
        owner: members.filter((m) => m.role === TeamRole.OWNER).length,
        admin: members.filter((m) => m.role === TeamRole.ADMIN).length,
        member: members.filter((m) => m.role === TeamRole.MEMBER).length,
        viewer: members.filter((m) => m.role === TeamRole.VIEWER).length,
      },
    };
  }, [members]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleSearch = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, search: value, page: 1 }));
  }, []);

  const handleRoleFilter = useCallback((roles: TeamRole[]) => {
    setFilters((prev) => ({ ...prev, roles, page: 1 }));
  }, []);

  const handleStatusFilter = useCallback((status: MemberStatus[]) => {
    setFilters((prev) => ({ ...prev, status, page: 1 }));
  }, []);

  const handleSort = useCallback((sortBy: string) => {
    setFilters((prev) => ({
      ...prev,
      sortBy: sortBy as any,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  }, []);

  const handleLimitChange = useCallback((limit: number) => {
    setFilters((prev) => ({ ...prev, limit, page: 1 }));
  }, []);

  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedMembers(new Set());
    } else {
      setSelectedMembers(new Set(members.map((m) => m.id)));
    }
  }, [allSelected, members]);

  const handleSelectMember = useCallback((memberId: string) => {
    setSelectedMembers((prev) => {
      const next = new Set(prev);
      if (next.has(memberId)) {
        next.delete(memberId);
      } else {
        next.add(memberId);
      }
      return next;
    });
  }, []);

  const handleChangeRole = useCallback(
    async (member: TeamMember, newRole: TeamRole) => {
      if (!canManageRole(currentUserRole, member.role)) {
        alert('You do not have permission to change this member\'s role');
        return;
      }

      try {
        await updateRoleMutation.mutateAsync({
          memberId: member.id,
          newRole,
        });
        setMemberToChangeRole(null);
      } catch (error) {
        console.error('Failed to update role:', error);
      }
    },
    [currentUserRole, updateRoleMutation]
  );

  const handleRemoveMember = useCallback(
    async (member: TeamMember) => {
      if (!canManageRole(currentUserRole, member.role)) {
        alert('You do not have permission to remove this member');
        return;
      }

      if (!confirm(`Are you sure you want to remove ${member.name}?`)) {
        return;
      }

      try {
        await removeMemberMutation.mutateAsync({
          memberId: member.id,
        });
        setMemberToRemove(null);
      } catch (error) {
        console.error('Failed to remove member:', error);
      }
    },
    [currentUserRole, removeMemberMutation]
  );

  const handleBulkRoleChange = useCallback(
    async (newRole: TeamRole) => {
      const memberIds = Array.from(selectedMembers);
      const operation: BulkOperationRequest = {
        operations: [
          {
            type: 'role_change',
            memberIds,
            data: { newRole },
          },
        ],
      };

      try {
        await bulkOperationsMutation.mutateAsync(operation);
        setSelectedMembers(new Set());
        setShowBulkActions(false);
      } catch (error) {
        console.error('Bulk operation failed:', error);
      }
    },
    [selectedMembers, bulkOperationsMutation]
  );

  const handleBulkRemove = useCallback(async () => {
    if (
      !confirm(
        `Are you sure you want to remove ${selectedCount} member(s)?`
      )
    ) {
      return;
    }

    const memberIds = Array.from(selectedMembers);
    const operation: BulkOperationRequest = {
      operations: [
        {
          type: 'remove',
          memberIds,
          data: {},
        },
      ],
    };

    try {
      await bulkOperationsMutation.mutateAsync(operation);
      setSelectedMembers(new Set());
      setShowBulkActions(false);
    } catch (error) {
      console.error('Bulk remove failed:', error);
    }
  }, [selectedCount, selectedMembers, bulkOperationsMutation]);

  const handleExport = useCallback(async () => {
    try {
      await exportMembersMutation.mutateAsync();
    } catch (error) {
      console.error('Export failed:', error);
    }
  }, [exportMembersMutation]);

  const handleRefresh = useCallback(() => {
    setFilters((prev) => ({ ...prev }));
  }, []);

  const canManageMember = useCallback(
    (member: TeamMember): boolean => {
      // Can't manage yourself (except viewing)
      if (member.userId === currentUserId) return false;

      // Check role hierarchy
      return canManageRole(currentUserRole, member.role);
    },
    [currentUserId, currentUserRole]
  );

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderMemberRow = useCallback(
    (member: TeamMember) => {
      const isSelected = selectedMembers.has(member.id);
      const isCurrentUser = member.userId === currentUserId;
      const canManage = canManageMember(member);

      return (
        <tr
          key={member.id}
          className={`
            border-b hover:bg-gray-50 transition-colors
            ${isSelected ? 'bg-blue-50' : ''}
            ${isCurrentUser ? 'bg-yellow-50' : ''}
          `}
        >
          {/* Checkbox */}
          <td className="px-4 py-3">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => handleSelectMember(member.id)}
              disabled={isCurrentUser}
              className="rounded border-gray-300"
            />
          </td>

          {/* Member info */}
          <td
            className="px-4 py-3 cursor-pointer"
            onClick={() => onMemberClick?.(member)}
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <img
                  src={member.avatar || '/default-avatar.png'}
                  alt={member.name}
                  className="w-10 h-10 rounded-full"
                />
                {member.isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                )}
              </div>
              <div>
                <div className="font-medium text-gray-900">
                  {member.name}
                  {isCurrentUser && (
                    <span className="ml-2 text-xs text-gray-500">(You)</span>
                  )}
                </div>
                <div className="text-sm text-gray-500">{member.email}</div>
              </div>
            </div>
          </td>

          {/* Role */}
          <td className="px-4 py-3">
            <span
              className={`
                inline-flex px-2 py-1 text-xs font-semibold rounded-full
                bg-${getRoleColor(member.role)}-100 text-${getRoleColor(member.role)}-800
              `}
            >
              {member.role}
            </span>
          </td>

          {/* Status */}
          <td className="px-4 py-3">
            <span
              className={`
                inline-flex items-center gap-2 px-2 py-1 text-xs font-medium rounded-full
                bg-${getStatusColor(member.status)}-100 text-${getStatusColor(member.status)}-800
              `}
            >
              <span
                className={`w-2 h-2 rounded-full bg-${getStatusColor(member.status)}-500`}
              />
              {member.status}
            </span>
          </td>

          {/* Department */}
          <td className="px-4 py-3 text-sm text-gray-600">
            {member.metadata?.department || '-'}
          </td>

          {/* Joined date */}
          <td className="px-4 py-3 text-sm text-gray-600">
            {new Date(member.joinedAt).toLocaleDateString()}
          </td>

          {/* Actions */}
          <td className="px-4 py-3">
            {canManage && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMemberToChangeRole(member)}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                  title="Change role"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleRemoveMember(member)}
                  className="text-red-600 hover:text-red-800 text-sm"
                  title="Remove member"
                >
                  Remove
                </button>
              </div>
            )}
          </td>
        </tr>
      );
    },
    [
      selectedMembers,
      currentUserId,
      canManageMember,
      handleSelectMember,
      handleRemoveMember,
      onMemberClick,
    ]
  );

  const renderPagination = useCallback(() => {
    const totalPages = Math.ceil(total / (filters.limit || 25));
    const currentPage = filters.page || 1;

    return (
      <div className="flex items-center justify-between px-4 py-3 border-t">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-700">
            Showing {members.length} of {total} members
          </span>
          <select
            value={filters.limit}
            onChange={(e) => handleLimitChange(Number(e.target.value))}
            className="border rounded px-2 py-1 text-sm"
          >
            {ITEMS_PER_PAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option} per page
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={!hasMore}
            className="px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    );
  }, [total, filters, members.length, hasMore, handlePageChange, handleLimitChange]);

  // ============================================================================
  // RENDER
  // ============================================================================

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded">
        <p className="text-red-800">Error loading team members: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Team Members</h2>
            <p className="text-sm text-gray-500 mt-1">{total} total members</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
              disabled={isLoading}
            >
              Refresh
            </button>
            <button
              onClick={handleExport}
              className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
              disabled={exportMembersMutation.isPending}
            >
              Export
            </button>
            {onInviteClick && (
              <button
                onClick={onInviteClick}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Invite Members
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mt-4">
          <div className="p-3 bg-green-50 rounded">
            <div className="text-2xl font-bold text-green-800">{stats.active}</div>
            <div className="text-sm text-green-600">Active</div>
          </div>
          <div className="p-3 bg-yellow-50 rounded">
            <div className="text-2xl font-bold text-yellow-800">{stats.idle}</div>
            <div className="text-sm text-yellow-600">Idle</div>
          </div>
          <div className="p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-800">{stats.offline}</div>
            <div className="text-sm text-gray-600">Offline</div>
          </div>
          <div className="p-3 bg-blue-50 rounded">
            <div className="text-2xl font-bold text-blue-800">{stats.total}</div>
            <div className="text-sm text-blue-600">Total</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 border-b bg-gray-50">
        <div className="flex items-center gap-4">
          <input
            type="text"
            placeholder="Search members..."
            value={filters.search}
            onChange={(e) => handleSearch(e.target.value)}
            className="flex-1 px-4 py-2 border rounded"
          />
        </div>
      </div>

      {/* Bulk actions */}
      {selectedCount > 0 && (
        <div className="px-6 py-3 bg-blue-50 border-b">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-blue-900">
              {selectedCount} member(s) selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBulkActions(!showBulkActions)}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Bulk Actions
              </button>
              <button
                onClick={() => setSelectedMembers(new Set())}
                className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={handleSelectAll}
                  className="rounded border-gray-300"
                />
              </th>
              {COLUMNS.slice(1).map((column) => (
                <th
                  key={column.key}
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  style={{ width: column.width }}
                >
                  {column.sortable ? (
                    <button
                      onClick={() => handleSort(column.key)}
                      className="flex items-center gap-1 hover:text-gray-700"
                    >
                      {column.label}
                      {filters.sortBy === column.key && (
                        <span>{filters.sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-8 text-center">
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                  </div>
                </td>
              </tr>
            ) : members.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-8 text-center text-gray-500">
                  No members found
                </td>
              </tr>
            ) : (
              members.map(renderMemberRow)
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!isLoading && members.length > 0 && renderPagination()}
    </div>
  );
};

export default TeamManager;
