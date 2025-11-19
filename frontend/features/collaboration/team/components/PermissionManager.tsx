/**
 * PermissionManager Component
 * Permission matrix editor for roles
 * LOC Target: 400
 */

'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  usePermissionMatrix,
  useUpdateRolePermissions,
  useValidatePermissionChanges,
  usePermissionPresets,
} from '../hooks/use-team-permissions';
import type {
  Permission,
  PermissionCategory,
  PermissionAction,
  TeamRole,
} from '../types';
import { PERMISSION_DESCRIPTIONS } from '../types';

// ============================================================================
// TYPES
// ============================================================================

interface PermissionManagerProps {
  teamId: string;
  currentUserRole: TeamRole;
}

interface PermissionChanges {
  [role: string]: {
    [permissionId: string]: boolean;
  };
}

// ============================================================================
// COMPONENT
// ============================================================================

export const PermissionManager: React.FC<PermissionManagerProps> = ({
  teamId,
  currentUserRole,
}) => {
  const [selectedRole, setSelectedRole] = useState<TeamRole | null>(null);
  const [changes, setChanges] = useState<PermissionChanges>({});
  const [hasChanges, setHasChanges] = useState(false);

  // Hooks
  const { data: matrixData, isLoading } = usePermissionMatrix(teamId);
  const updatePermissionsMutation = useUpdateRolePermissions(teamId);
  const validateChanges = useValidatePermissionChanges();
  const getPermissionPresets = usePermissionPresets();

  const matrix = matrixData?.matrix;
  const roleDefinitions = matrixData?.roleDefinitions || [];

  // Get permissions for selected role
  const selectedRolePermissions = useMemo(() => {
    if (!selectedRole || !matrix) return [];

    const roleData = matrix.permissions[selectedRole];
    if (!roleData) return [];

    const permissions: Permission[] = [];
    Object.entries(roleData).forEach(([category, actions]) => {
      Object.entries(actions).forEach(([action, enabled]) => {
        const desc = PERMISSION_DESCRIPTIONS[category as PermissionCategory];
        permissions.push({
          id: `${category}-${action}`,
          category: category as PermissionCategory,
          action: action as PermissionAction,
          enabled: enabled as boolean,
          description: `${action} ${desc?.name || category}`,
        });
      });
    });

    return permissions;
  }, [selectedRole, matrix]);

  // Apply changes to permissions
  const modifiedPermissions = useMemo(() => {
    if (!selectedRole) return [];

    const roleChanges = changes[selectedRole] || {};
    return selectedRolePermissions.map((perm) => ({
      ...perm,
      enabled:
        roleChanges[perm.id] !== undefined
          ? roleChanges[perm.id]
          : perm.enabled,
    }));
  }, [selectedRole, selectedRolePermissions, changes]);

  // Group permissions by category
  const groupedPermissions = useMemo(() => {
    const grouped: Record<PermissionCategory, Permission[]> = {} as any;

    modifiedPermissions.forEach((perm) => {
      if (!grouped[perm.category]) {
        grouped[perm.category] = [];
      }
      grouped[perm.category].push(perm);
    });

    return grouped;
  }, [modifiedPermissions]);

  // Check if there are unsaved changes
  useEffect(() => {
    const hasAnyChanges = Object.keys(changes).some((role) => {
      const roleChanges = changes[role];
      return Object.keys(roleChanges).length > 0;
    });
    setHasChanges(hasAnyChanges);
  }, [changes]);

  // Handlers
  const handleRoleSelect = useCallback((role: TeamRole) => {
    setSelectedRole(role);
  }, []);

  const handlePermissionToggle = useCallback(
    (permissionId: string, enabled: boolean) => {
      if (!selectedRole) return;

      setChanges((prev) => ({
        ...prev,
        [selectedRole]: {
          ...(prev[selectedRole] || {}),
          [permissionId]: enabled,
        },
      }));
    },
    [selectedRole]
  );

  const handleCategoryToggle = useCallback(
    (category: PermissionCategory, enabled: boolean) => {
      if (!selectedRole) return;

      const categoryPerms = groupedPermissions[category] || [];
      const newChanges: Record<string, boolean> = {};

      categoryPerms.forEach((perm) => {
        newChanges[perm.id] = enabled;
      });

      setChanges((prev) => ({
        ...prev,
        [selectedRole]: {
          ...(prev[selectedRole] || {}),
          ...newChanges,
        },
      }));
    },
    [selectedRole, groupedPermissions]
  );

  const handleApplyPreset = useCallback(
    (role: TeamRole) => {
      if (!selectedRole) return;

      const allPermissions: Permission[] = [];
      Object.values(groupedPermissions).forEach((perms) => {
        allPermissions.push(...perms);
      });

      const preset = getPermissionPresets(role, allPermissions);
      const presetChanges: Record<string, boolean> = {};

      preset.forEach((perm) => {
        presetChanges[perm.id] = perm.enabled;
      });

      setChanges((prev) => ({
        ...prev,
        [selectedRole]: presetChanges,
      }));
    },
    [selectedRole, groupedPermissions, getPermissionPresets]
  );

  const handleReset = useCallback(() => {
    if (!selectedRole) return;

    setChanges((prev) => {
      const next = { ...prev };
      delete next[selectedRole];
      return next;
    });
  }, [selectedRole]);

  const handleResetAll = useCallback(() => {
    if (!confirm('Are you sure you want to discard all changes?')) {
      return;
    }
    setChanges({});
  }, []);

  const handleSave = useCallback(async () => {
    if (!selectedRole) return;

    // Validate changes
    const validation = validateChanges(
      selectedRolePermissions,
      modifiedPermissions
    );

    if (!validation.valid) {
      alert(`Invalid permissions:\n${validation.errors.join('\n')}`);
      return;
    }

    // Save changes
    try {
      await updatePermissionsMutation.mutateAsync({
        role: selectedRole,
        permissions: modifiedPermissions,
      });

      // Clear changes for this role
      setChanges((prev) => {
        const next = { ...prev };
        delete next[selectedRole];
        return next;
      });

      alert('Permissions updated successfully!');
    } catch (error) {
      console.error('Failed to update permissions:', error);
      alert('Failed to update permissions');
    }
  }, [
    selectedRole,
    selectedRolePermissions,
    modifiedPermissions,
    validateChanges,
    updatePermissionsMutation,
  ]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = modifiedPermissions.length;
    const enabled = modifiedPermissions.filter((p) => p.enabled).length;
    const percentage = total > 0 ? Math.round((enabled / total) * 100) : 0;

    return {
      total,
      enabled,
      disabled: total - enabled,
      percentage,
    };
  }, [modifiedPermissions]);

  // Render loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  // Render
  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Permission Management
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Configure role-based permissions
            </p>
          </div>
          {hasChanges && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetAll}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
              >
                Discard All Changes
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex">
        {/* Role Selector Sidebar */}
        <div className="w-64 border-r bg-gray-50">
          <div className="p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Select Role</h3>
            <div className="space-y-2">
              {roleDefinitions.map((roleDef) => {
                const hasRoleChanges = changes[roleDef.role] &&
                  Object.keys(changes[roleDef.role]).length > 0;

                return (
                  <button
                    key={roleDef.role}
                    onClick={() => handleRoleSelect(roleDef.role)}
                    className={`
                      w-full px-4 py-3 text-left rounded transition-colors
                      ${
                        selectedRole === roleDef.role
                          ? 'bg-blue-600 text-white'
                          : 'bg-white hover:bg-gray-100'
                      }
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{roleDef.name}</div>
                        <div className="text-xs mt-1 opacity-75">
                          {roleDef.description}
                        </div>
                      </div>
                      {hasRoleChanges && (
                        <span className="w-2 h-2 bg-yellow-500 rounded-full" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Permission Matrix */}
        <div className="flex-1">
          {!selectedRole ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              Select a role to manage permissions
            </div>
          ) : (
            <div className="p-6">
              {/* Role Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {roleDefinitions.find((r) => r.role === selectedRole)?.name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {stats.enabled} of {stats.total} permissions enabled (
                    {stats.percentage}%)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    onChange={(e) =>
                      handleApplyPreset(e.target.value as TeamRole)
                    }
                    className="px-3 py-2 text-sm border rounded"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Apply preset...
                    </option>
                    {roleDefinitions.map((roleDef) => (
                      <option key={roleDef.role} value={roleDef.role}>
                        {roleDef.name} preset
                      </option>
                    ))}
                  </select>
                  {hasChanges && (
                    <>
                      <button
                        onClick={handleReset}
                        className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
                      >
                        Reset
                      </button>
                      <button
                        onClick={handleSave}
                        disabled={updatePermissionsMutation.isPending}
                        className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        {updatePermissionsMutation.isPending ? 'Saving...' : 'Save Changes'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Permission Categories */}
              <div className="space-y-6">
                {Object.entries(groupedPermissions).map(([category, permissions]) => {
                  const categoryInfo =
                    PERMISSION_DESCRIPTIONS[category as PermissionCategory];
                  const allEnabled = permissions.every((p) => p.enabled);
                  const someEnabled = permissions.some((p) => p.enabled);

                  return (
                    <div key={category} className="border rounded-lg overflow-hidden">
                      {/* Category Header */}
                      <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={allEnabled}
                            ref={(el) => {
                              if (el) el.indeterminate = someEnabled && !allEnabled;
                            }}
                            onChange={(e) =>
                              handleCategoryToggle(
                                category as PermissionCategory,
                                e.target.checked
                              )
                            }
                            className="rounded border-gray-300"
                          />
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {categoryInfo?.name || category}
                            </h4>
                            <p className="text-xs text-gray-500">
                              {categoryInfo?.description}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm text-gray-500">
                          {permissions.filter((p) => p.enabled).length} /{' '}
                          {permissions.length} enabled
                        </span>
                      </div>

                      {/* Permissions */}
                      <div className="divide-y">
                        {permissions.map((permission) => (
                          <div
                            key={permission.id}
                            className="px-4 py-3 flex items-center justify-between hover:bg-gray-50"
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={permission.enabled}
                                onChange={(e) =>
                                  handlePermissionToggle(
                                    permission.id,
                                    e.target.checked
                                  )
                                }
                                className="rounded border-gray-300"
                              />
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {permission.description}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {permission.action} access
                                </div>
                              </div>
                            </div>
                            <span
                              className={`
                                text-xs px-2 py-1 rounded
                                ${
                                  permission.enabled
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-100 text-gray-800'
                                }
                              `}
                            >
                              {permission.enabled ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PermissionManager;
