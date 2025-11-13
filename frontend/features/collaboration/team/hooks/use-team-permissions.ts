/**
 * Team Permissions Hook
 * React Query hooks for managing team permissions
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { getTeamAPIService } from '../services/team-api.service';
import type {
  Permission,
  PermissionMatrix,
  PermissionMatrixResponse,
  PermissionCategory,
  PermissionAction,
} from '../types';
import { useCallback, useMemo } from 'react';

const teamAPI = getTeamAPIService();

// ============================================================================
// QUERY KEYS
// ============================================================================

export const permissionKeys = {
  all: ['team', 'permissions'] as const,
  matrix: (teamId: string) => [...permissionKeys.all, 'matrix', teamId] as const,
  available: (teamId: string) => [...permissionKeys.all, 'available', teamId] as const,
  check: (teamId: string, memberId: string, category: string, action: string) =>
    [...permissionKeys.all, 'check', teamId, memberId, category, action] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to fetch permission matrix
 */
export const usePermissionMatrix = (
  teamId: string,
  options?: Omit<UseQueryOptions<PermissionMatrixResponse>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<PermissionMatrixResponse>({
    queryKey: permissionKeys.matrix(teamId),
    queryFn: () => teamAPI.getPermissionMatrix(teamId),
    staleTime: 300000, // 5 minutes
    ...options,
  });
};

/**
 * Hook to fetch available permissions
 */
export const useAvailablePermissions = (
  teamId: string,
  options?: Omit<UseQueryOptions<Permission[]>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<Permission[]>({
    queryKey: permissionKeys.available(teamId),
    queryFn: () => teamAPI.getAvailablePermissions(teamId),
    staleTime: 600000, // 10 minutes
    ...options,
  });
};

/**
 * Hook to check specific permission
 */
export const useCheckPermission = (
  teamId: string,
  memberId: string,
  category: PermissionCategory,
  action: PermissionAction,
  options?: Omit<UseQueryOptions<boolean>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<boolean>({
    queryKey: permissionKeys.check(teamId, memberId, category, action),
    queryFn: () => teamAPI.checkPermission(teamId, memberId, category, action),
    staleTime: 60000, // 1 minute
    ...options,
  });
};

/**
 * Hook to update role permissions
 */
export const useUpdateRolePermissions = (teamId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      role,
      permissions,
    }: {
      role: string;
      permissions: Permission[];
    }) => teamAPI.updateRolePermissions(teamId, role, permissions),
    onSuccess: () => {
      // Invalidate permission matrix
      queryClient.invalidateQueries({ queryKey: permissionKeys.matrix(teamId) });

      // Invalidate role definitions
      queryClient.invalidateQueries({ queryKey: ['team', 'roles', teamId] });

      // Invalidate all permission checks
      queryClient.invalidateQueries({ queryKey: permissionKeys.all });
    },
  });
};

// ============================================================================
// PERMISSION CHECKING HOOKS
// ============================================================================

/**
 * Hook to check if user has permission (client-side)
 */
export const useHasPermission = (
  permissions: Permission[],
  category: PermissionCategory,
  action: PermissionAction
) => {
  return useMemo(() => {
    return permissions.some(
      (p) =>
        p.category === category &&
        p.action === action &&
        p.enabled
    );
  }, [permissions, category, action]);
};

/**
 * Hook to check multiple permissions
 */
export const useHasAnyPermission = (
  permissions: Permission[],
  checks: Array<{ category: PermissionCategory; action: PermissionAction }>
) => {
  return useMemo(() => {
    return checks.some(({ category, action }) =>
      permissions.some(
        (p) =>
          p.category === category &&
          p.action === action &&
          p.enabled
      )
    );
  }, [permissions, checks]);
};

/**
 * Hook to check all permissions
 */
export const useHasAllPermissions = (
  permissions: Permission[],
  checks: Array<{ category: PermissionCategory; action: PermissionAction }>
) => {
  return useMemo(() => {
    return checks.every(({ category, action }) =>
      permissions.some(
        (p) =>
          p.category === category &&
          p.action === action &&
          p.enabled
      )
    );
  }, [permissions, checks]);
};

/**
 * Hook to get permissions by category
 */
export const usePermissionsByCategory = (
  permissions: Permission[],
  category: PermissionCategory
) => {
  return useMemo(() => {
    return permissions.filter((p) => p.category === category);
  }, [permissions, category]);
};

/**
 * Hook to get enabled permissions
 */
export const useEnabledPermissions = (permissions: Permission[]) => {
  return useMemo(() => {
    return permissions.filter((p) => p.enabled);
  }, [permissions]);
};

// ============================================================================
// PERMISSION UTILITIES
// ============================================================================

/**
 * Hook to format permission for display
 */
export const useFormatPermission = () => {
  return useCallback(
    (category: PermissionCategory, action: PermissionAction): string => {
      const categoryNames: Record<PermissionCategory, string> = {
        projects: 'Projects',
        keywords: 'Keywords',
        rankings: 'Rankings',
        audit: 'SEO Audit',
        backlinks: 'Backlinks',
        competitors: 'Competitors',
        reports: 'Reports',
        integrations: 'Integrations',
        team: 'Team',
        billing: 'Billing',
        settings: 'Settings',
      };

      const actionNames: Record<PermissionAction, string> = {
        view: 'View',
        create: 'Create',
        edit: 'Edit',
        delete: 'Delete',
        manage: 'Manage',
        export: 'Export',
      };

      return `${actionNames[action]} ${categoryNames[category]}`;
    },
    []
  );
};

/**
 * Hook to get permission icon
 */
export const usePermissionIcon = () => {
  return useCallback((action: PermissionAction): string => {
    const icons: Record<PermissionAction, string> = {
      view: 'eye',
      create: 'plus',
      edit: 'edit',
      delete: 'trash',
      manage: 'settings',
      export: 'download',
    };
    return icons[action];
  }, []);
};

/**
 * Hook to group permissions by category
 */
export const useGroupPermissionsByCategory = (permissions: Permission[]) => {
  return useMemo(() => {
    const grouped: Record<PermissionCategory, Permission[]> = {} as any;

    permissions.forEach((permission) => {
      if (!grouped[permission.category]) {
        grouped[permission.category] = [];
      }
      grouped[permission.category].push(permission);
    });

    return grouped;
  }, [permissions]);
};

/**
 * Hook to calculate permission coverage
 */
export const usePermissionCoverage = (permissions: Permission[]) => {
  return useMemo(() => {
    const enabled = permissions.filter((p) => p.enabled).length;
    const total = permissions.length;
    const percentage = total > 0 ? (enabled / total) * 100 : 0;

    return {
      enabled,
      total,
      percentage: Math.round(percentage),
      level:
        percentage === 100
          ? 'full'
          : percentage >= 75
          ? 'high'
          : percentage >= 50
          ? 'medium'
          : percentage >= 25
          ? 'low'
          : 'minimal',
    };
  }, [permissions]);
};

/**
 * Hook to compare permissions between roles
 */
export const useComparePermissions = (
  permissions1: Permission[],
  permissions2: Permission[]
) => {
  return useMemo(() => {
    const p1Set = new Set(
      permissions1.filter((p) => p.enabled).map((p) => `${p.category}:${p.action}`)
    );
    const p2Set = new Set(
      permissions2.filter((p) => p.enabled).map((p) => `${p.category}:${p.action}`)
    );

    const onlyInFirst = [...p1Set].filter((p) => !p2Set.has(p));
    const onlyInSecond = [...p2Set].filter((p) => !p1Set.has(p));
    const inBoth = [...p1Set].filter((p) => p2Set.has(p));

    return {
      onlyInFirst,
      onlyInSecond,
      inBoth,
      identical: onlyInFirst.length === 0 && onlyInSecond.length === 0,
    };
  }, [permissions1, permissions2]);
};

/**
 * Hook to validate permission changes
 */
export const useValidatePermissionChanges = () => {
  return useCallback(
    (
      currentPermissions: Permission[],
      newPermissions: Permission[]
    ): { valid: boolean; errors: string[] } => {
      const errors: string[] = [];

      // Check if at least one permission is enabled
      const hasEnabledPermissions = newPermissions.some((p) => p.enabled);
      if (!hasEnabledPermissions) {
        errors.push('At least one permission must be enabled');
      }

      // Check for required permission combinations
      const hasViewPermission = (category: PermissionCategory) =>
        newPermissions.some(
          (p) => p.category === category && p.action === 'view' && p.enabled
        );

      const hasNonViewPermission = (category: PermissionCategory) =>
        newPermissions.some(
          (p) =>
            p.category === category &&
            p.action !== 'view' &&
            p.enabled
        );

      // If user has any non-view permission, they must have view permission
      const categories = new Set(newPermissions.map((p) => p.category));
      categories.forEach((category) => {
        if (hasNonViewPermission(category) && !hasViewPermission(category)) {
          errors.push(
            `View permission required for ${category} when other permissions are enabled`
          );
        }
      });

      return {
        valid: errors.length === 0,
        errors,
      };
    },
    []
  );
};

/**
 * Hook to suggest permission preset based on role
 */
export const usePermissionPresets = () => {
  return useCallback((role: string, allPermissions: Permission[]): Permission[] => {
    const presets: Record<string, (p: Permission) => boolean> = {
      owner: () => true, // All permissions
      admin: (p) =>
        p.category !== 'billing' || p.action === 'view', // All except billing management
      member: (p) =>
        (p.category !== 'team' &&
          p.category !== 'billing' &&
          p.category !== 'settings') ||
        p.action === 'view', // Limited to operational features
      viewer: (p) => p.action === 'view', // View-only
    };

    const preset = presets[role.toLowerCase()];
    if (!preset) return allPermissions;

    return allPermissions.map((p) => ({
      ...p,
      enabled: preset(p),
    }));
  }, []);
};

/**
 * Hook for optimistic permission updates
 */
export const useOptimisticPermissionUpdate = (teamId: string) => {
  const queryClient = useQueryClient();

  return useCallback(
    (role: string, newPermissions: Permission[]) => {
      const matrixKey = permissionKeys.matrix(teamId);

      queryClient.setQueryData<PermissionMatrixResponse>(matrixKey, (old) => {
        if (!old) return old;

        return {
          ...old,
          matrix: {
            ...old.matrix,
            permissions: {
              ...old.matrix.permissions,
              [role]: newPermissions.reduce((acc, p) => {
                if (!acc[p.category]) acc[p.category] = {};
                acc[p.category][p.action] = p.enabled;
                return acc;
              }, {} as any),
            },
          },
        };
      });
    },
    [queryClient, teamId]
  );
};

export default {
  usePermissionMatrix,
  useAvailablePermissions,
  useCheckPermission,
  useUpdateRolePermissions,
  useHasPermission,
  useHasAnyPermission,
  useHasAllPermissions,
  usePermissionsByCategory,
  useEnabledPermissions,
  useFormatPermission,
  usePermissionIcon,
  useGroupPermissionsByCategory,
  usePermissionCoverage,
  useComparePermissions,
  useValidatePermissionChanges,
  usePermissionPresets,
  useOptimisticPermissionUpdate,
};
