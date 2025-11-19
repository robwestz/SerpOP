/**
 * Role Management Hook
 * React Query hooks for managing team roles and their definitions
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { getTeamAPIService } from '../services/team-api.service';
import type { RoleDefinition, TeamRole, Permission } from '../types';
import { useCallback, useMemo } from 'react';
import { ROLE_HIERARCHY } from '../types';

const teamAPI = getTeamAPIService();

// ============================================================================
// QUERY KEYS
// ============================================================================

export const roleKeys = {
  all: ['team', 'roles'] as const,
  definitions: (teamId: string) => [...roleKeys.all, 'definitions', teamId] as const,
  definition: (teamId: string, role: string) =>
    [...roleKeys.all, 'definition', teamId, role] as const,
  hierarchy: () => [...roleKeys.all, 'hierarchy'] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to fetch role definitions
 */
export const useRoleDefinitions = (
  teamId: string,
  options?: Omit<UseQueryOptions<RoleDefinition[]>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<RoleDefinition[]>({
    queryKey: roleKeys.definitions(teamId),
    queryFn: () => teamAPI.getRoleDefinitions(teamId),
    staleTime: 600000, // 10 minutes
    ...options,
  });
};

/**
 * Hook to get a specific role definition
 */
export const useRoleDefinition = (teamId: string, role: TeamRole) => {
  const { data: definitions, ...rest } = useRoleDefinitions(teamId);

  const definition = useMemo(() => {
    return definitions?.find((d) => d.role === role);
  }, [definitions, role]);

  return { data: definition, ...rest };
};

// ============================================================================
// ROLE COMPARISON HOOKS
// ============================================================================

/**
 * Hook to check if a role can manage another role
 */
export const useCanManageRole = (managerRole: TeamRole, targetRole: TeamRole) => {
  return useMemo(() => {
    const managerLevel = ROLE_HIERARCHY[managerRole];
    const targetLevel = ROLE_HIERARCHY[targetRole];
    return managerLevel < targetLevel;
  }, [managerRole, targetRole]);
};

/**
 * Hook to get roles that can be managed by a given role
 */
export const useManageableRoles = (managerRole: TeamRole) => {
  return useMemo(() => {
    const managerLevel = ROLE_HIERARCHY[managerRole];
    return Object.entries(ROLE_HIERARCHY)
      .filter(([_, level]) => level > managerLevel)
      .map(([role]) => role as TeamRole);
  }, [managerRole]);
};

/**
 * Hook to get roles that can manage a given role
 */
export const useManagerRoles = (targetRole: TeamRole) => {
  return useMemo(() => {
    const targetLevel = ROLE_HIERARCHY[targetRole];
    return Object.entries(ROLE_HIERARCHY)
      .filter(([_, level]) => level < targetLevel)
      .map(([role]) => role as TeamRole);
  }, [targetRole]);
};

/**
 * Hook to compare two roles
 */
export const useCompareRoles = (role1: TeamRole, role2: TeamRole) => {
  return useMemo(() => {
    const level1 = ROLE_HIERARCHY[role1];
    const level2 = ROLE_HIERARCHY[role2];

    return {
      isHigher: level1 < level2,
      isLower: level1 > level2,
      isEqual: level1 === level2,
      difference: Math.abs(level1 - level2),
      role1Level: level1,
      role2Level: level2,
    };
  }, [role1, role2]);
};

// ============================================================================
// ROLE FILTERING HOOKS
// ============================================================================

/**
 * Hook to filter roles by hierarchy level
 */
export const useRolesByHierarchy = (minLevel?: number, maxLevel?: number) => {
  return useMemo(() => {
    const roles = Object.entries(ROLE_HIERARCHY);

    return roles
      .filter(([_, level]) => {
        if (minLevel !== undefined && level < minLevel) return false;
        if (maxLevel !== undefined && level > maxLevel) return false;
        return true;
      })
      .map(([role]) => role as TeamRole);
  }, [minLevel, maxLevel]);
};

/**
 * Hook to get available roles for assignment
 */
export const useAvailableRolesForAssignment = (
  assignerRole: TeamRole,
  excludeRoles?: TeamRole[]
) => {
  const manageableRoles = useManageableRoles(assignerRole);

  return useMemo(() => {
    return manageableRoles.filter((role) => !excludeRoles?.includes(role));
  }, [manageableRoles, excludeRoles]);
};

// ============================================================================
// ROLE DISPLAY HOOKS
// ============================================================================

/**
 * Hook to get role display information
 */
export const useRoleDisplay = () => {
  return useCallback((role: TeamRole) => {
    const displays: Record<
      TeamRole,
      {
        name: string;
        description: string;
        color: string;
        icon: string;
        badge: string;
      }
    > = {
      owner: {
        name: 'Owner',
        description: 'Full access to all features and settings',
        color: 'purple',
        icon: 'crown',
        badge: 'bg-purple-100 text-purple-800',
      },
      admin: {
        name: 'Administrator',
        description: 'Manage team members and most features',
        color: 'blue',
        icon: 'shield',
        badge: 'bg-blue-100 text-blue-800',
      },
      member: {
        name: 'Member',
        description: 'Standard access to features',
        color: 'green',
        icon: 'user',
        badge: 'bg-green-100 text-green-800',
      },
      viewer: {
        name: 'Viewer',
        description: 'Read-only access',
        color: 'gray',
        icon: 'eye',
        badge: 'bg-gray-100 text-gray-800',
      },
    };

    return displays[role];
  }, []);
};

/**
 * Hook to format role for display
 */
export const useFormatRole = () => {
  const getRoleDisplay = useRoleDisplay();

  return useCallback(
    (role: TeamRole) => {
      return getRoleDisplay(role).name;
    },
    [getRoleDisplay]
  );
};

/**
 * Hook to get role color
 */
export const useRoleColor = (role: TeamRole) => {
  const getRoleDisplay = useRoleDisplay();

  return useMemo(() => {
    return getRoleDisplay(role).color;
  }, [role, getRoleDisplay]);
};

/**
 * Hook to get role icon
 */
export const useRoleIcon = (role: TeamRole) => {
  const getRoleDisplay = useRoleDisplay();

  return useMemo(() => {
    return getRoleDisplay(role).icon;
  }, [role, getRoleDisplay]);
};

// ============================================================================
// ROLE VALIDATION HOOKS
// ============================================================================

/**
 * Hook to validate role change
 */
export const useValidateRoleChange = () => {
  return useCallback(
    (
      currentRole: TeamRole,
      newRole: TeamRole,
      assignerRole: TeamRole
    ): { valid: boolean; errors: string[] } => {
      const errors: string[] = [];

      // Check if assigner can manage both roles
      const canManageCurrent =
        ROLE_HIERARCHY[assignerRole] < ROLE_HIERARCHY[currentRole];
      const canManageNew = ROLE_HIERARCHY[assignerRole] < ROLE_HIERARCHY[newRole];

      if (!canManageCurrent) {
        errors.push(
          `You don't have permission to modify members with ${currentRole} role`
        );
      }

      if (!canManageNew) {
        errors.push(`You don't have permission to assign ${newRole} role`);
      }

      // Check for owner role restrictions
      if (newRole === TeamRole.OWNER) {
        errors.push('Owner role can only be transferred, not assigned directly');
      }

      if (currentRole === TeamRole.OWNER) {
        errors.push('Owner role cannot be changed directly. Use transfer ownership instead');
      }

      return {
        valid: errors.length === 0,
        errors,
      };
    },
    []
  );
};

/**
 * Hook to check if role change is an upgrade or downgrade
 */
export const useRoleChangeDirection = (
  currentRole: TeamRole,
  newRole: TeamRole
) => {
  return useMemo(() => {
    const currentLevel = ROLE_HIERARCHY[currentRole];
    const newLevel = ROLE_HIERARCHY[newRole];

    if (currentLevel < newLevel) {
      return {
        direction: 'downgrade',
        severity: newLevel - currentLevel,
        message: `Downgrading from ${currentRole} to ${newRole}`,
      };
    } else if (currentLevel > newLevel) {
      return {
        direction: 'upgrade',
        severity: currentLevel - newLevel,
        message: `Upgrading from ${currentRole} to ${newRole}`,
      };
    }

    return {
      direction: 'none',
      severity: 0,
      message: 'No role change',
    };
  }, [currentRole, newRole]);
};

// ============================================================================
// ROLE STATISTICS HOOKS
// ============================================================================

/**
 * Hook to calculate role distribution
 */
export const useRoleDistribution = (roles: TeamRole[]) => {
  return useMemo(() => {
    const distribution: Record<TeamRole, number> = {
      owner: 0,
      admin: 0,
      member: 0,
      viewer: 0,
    };

    roles.forEach((role) => {
      distribution[role]++;
    });

    const total = roles.length;
    const percentages: Record<TeamRole, number> = {
      owner: total > 0 ? (distribution.owner / total) * 100 : 0,
      admin: total > 0 ? (distribution.admin / total) * 100 : 0,
      member: total > 0 ? (distribution.member / total) * 100 : 0,
      viewer: total > 0 ? (distribution.viewer / total) * 100 : 0,
    };

    return {
      distribution,
      percentages,
      total,
    };
  }, [roles]);
};

/**
 * Hook to suggest role based on permissions
 */
export const useSuggestRoleFromPermissions = (permissions: Permission[]) => {
  return useMemo(() => {
    const enabledCount = permissions.filter((p) => p.enabled).length;
    const totalCount = permissions.length;
    const percentage = totalCount > 0 ? (enabledCount / totalCount) * 100 : 0;

    // Simple heuristic for role suggestion
    if (percentage === 100) return TeamRole.OWNER;
    if (percentage >= 75) return TeamRole.ADMIN;
    if (percentage >= 25) return TeamRole.MEMBER;
    return TeamRole.VIEWER;
  }, [permissions]);
};

/**
 * Hook to check if team has required roles
 */
export const useTeamRoleCompliance = (roles: TeamRole[]) => {
  return useMemo(() => {
    const hasOwner = roles.some((r) => r === TeamRole.OWNER);
    const ownerCount = roles.filter((r) => r === TeamRole.OWNER).length;
    const hasAdmin = roles.some((r) => r === TeamRole.ADMIN);

    const issues: string[] = [];
    const warnings: string[] = [];

    if (!hasOwner) {
      issues.push('Team must have at least one owner');
    }

    if (ownerCount > 1) {
      warnings.push('Team has multiple owners. Consider having only one owner.');
    }

    if (!hasAdmin && roles.length > 5) {
      warnings.push('Large teams should have at least one administrator');
    }

    return {
      compliant: issues.length === 0,
      issues,
      warnings,
      hasOwner,
      ownerCount,
      hasAdmin,
    };
  }, [roles]);
};

/**
 * Hook for role search and filtering
 */
export const useSearchRoles = (query: string, availableRoles: TeamRole[]) => {
  return useMemo(() => {
    if (!query) return availableRoles;

    const lowerQuery = query.toLowerCase();
    return availableRoles.filter((role) =>
      role.toLowerCase().includes(lowerQuery)
    );
  }, [query, availableRoles]);
};

export default {
  useRoleDefinitions,
  useRoleDefinition,
  useCanManageRole,
  useManageableRoles,
  useManagerRoles,
  useCompareRoles,
  useRolesByHierarchy,
  useAvailableRolesForAssignment,
  useRoleDisplay,
  useFormatRole,
  useRoleColor,
  useRoleIcon,
  useValidateRoleChange,
  useRoleChangeDirection,
  useRoleDistribution,
  useSuggestRoleFromPermissions,
  useTeamRoleCompliance,
  useSearchRoles,
};
