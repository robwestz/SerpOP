import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Permission, PermissionCategory, PermissionAction } from '../entities/permission.entity';
import { TeamMember, TeamRole } from '../entities/team-member.entity';

/**
 * Permission Service
 * Handles RBAC with 66 permissions across 11 categories
 */
@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(TeamMember)
    private readonly memberRepository: Repository<TeamMember>,
  ) {}

  /**
   * Initialize all 66 permissions (11 categories × 6 actions)
   */
  async initializePermissions(): Promise<void> {
    const categories = Object.values(PermissionCategory);
    const actions = Object.values(PermissionAction);

    const permissions: Partial<Permission>[] = [];

    for (const category of categories) {
      for (const action of actions) {
        const existing = await this.permissionRepository.findOne({
          where: { category, action },
        });

        if (!existing) {
          permissions.push({
            name: `${category}.${action}`,
            category,
            action,
            description: this.getPermissionDescription(category, action),
            enabled: true,
          });
        }
      }
    }

    if (permissions.length > 0) {
      await this.permissionRepository.save(permissions);
    }
  }

  /**
   * Get all permissions
   */
  async getAllPermissions(): Promise<Permission[]> {
    return this.permissionRepository.find({
      where: { enabled: true },
      order: { category: 'ASC', action: 'ASC' },
    });
  }

  /**
   * Get permissions by category
   */
  async getPermissionsByCategory(category: PermissionCategory): Promise<Permission[]> {
    return this.permissionRepository.find({
      where: { category, enabled: true },
      order: { action: 'ASC' },
    });
  }

  /**
   * Get role definition with default permissions
   */
  async getRoleDefinition(role: TeamRole): Promise<{
    role: TeamRole;
    name: string;
    description: string;
    permissions: Permission[];
    hierarchy: number;
    canInvite: boolean;
    canRemove: boolean;
    canModifyPermissions: boolean;
  }> {
    const allPermissions = await this.getAllPermissions();
    const rolePermissions = this.getRolePermissions(role, allPermissions);

    const definitions = {
      [TeamRole.OWNER]: {
        role: TeamRole.OWNER,
        name: 'Owner',
        description: 'Full access to all features and settings',
        permissions: allPermissions, // All permissions
        hierarchy: 0,
        canInvite: true,
        canRemove: true,
        canModifyPermissions: true,
      },
      [TeamRole.ADMIN]: {
        role: TeamRole.ADMIN,
        name: 'Administrator',
        description: 'Manage team members and most features',
        permissions: rolePermissions,
        hierarchy: 1,
        canInvite: true,
        canRemove: true,
        canModifyPermissions: false,
      },
      [TeamRole.MEMBER]: {
        role: TeamRole.MEMBER,
        name: 'Member',
        description: 'Standard access to features',
        permissions: rolePermissions,
        hierarchy: 2,
        canInvite: false,
        canRemove: false,
        canModifyPermissions: false,
      },
      [TeamRole.VIEWER]: {
        role: TeamRole.VIEWER,
        name: 'Viewer',
        description: 'Read-only access',
        permissions: rolePermissions,
        hierarchy: 3,
        canInvite: false,
        canRemove: false,
        canModifyPermissions: false,
      },
    };

    return definitions[role];
  }

  /**
   * Get all role definitions
   */
  async getAllRoleDefinitions(): Promise<any[]> {
    const roles = Object.values(TeamRole);
    const definitions = [];

    for (const role of roles) {
      definitions.push(await this.getRoleDefinition(role));
    }

    return definitions;
  }

  /**
   * Get permission matrix for all roles
   */
  async getPermissionMatrix(): Promise<{
    roles: TeamRole[];
    categories: PermissionCategory[];
    permissions: {
      [role: string]: {
        [category: string]: {
          [action: string]: boolean;
        };
      };
    };
  }> {
    const roles = Object.values(TeamRole);
    const categories = Object.values(PermissionCategory);
    const allPermissions = await this.getAllPermissions();

    const matrix: any = {};

    for (const role of roles) {
      matrix[role] = {};

      for (const category of categories) {
        matrix[role][category] = {};

        for (const action of Object.values(PermissionAction)) {
          matrix[role][category][action] = this.hasRolePermission(role, category, action, allPermissions);
        }
      }
    }

    return {
      roles,
      categories,
      permissions: matrix,
    };
  }

  /**
   * Check if user has specific permission
   */
  async checkPermission(teamId: string, userId: string, category: string, action: string): Promise<boolean> {
    const member = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: null },
    });

    if (!member) {
      return false;
    }

    // Owner has all permissions
    if (member.role === TeamRole.OWNER) {
      return true;
    }

    // Check custom permissions first
    const customPermission = member.customPermissions?.find(
      (p) => p.category === category && p.action === action,
    );

    if (customPermission !== undefined) {
      return customPermission.enabled;
    }

    // Check role-based permissions
    const allPermissions = await this.getAllPermissions();
    return this.hasRolePermission(member.role, category as PermissionCategory, action as PermissionAction, allPermissions);
  }

  /**
   * Get user permissions
   */
  async getUserPermissions(teamId: string, userId: string): Promise<Permission[]> {
    const member = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: null },
    });

    if (!member) {
      return [];
    }

    const allPermissions = await this.getAllPermissions();

    // Owner gets all permissions
    if (member.role === TeamRole.OWNER) {
      return allPermissions;
    }

    // Get role permissions
    const rolePermissions = this.getRolePermissions(member.role, allPermissions);

    // Apply custom permissions
    if (member.customPermissions && member.customPermissions.length > 0) {
      const customPerms = member.customPermissions;

      return allPermissions.filter((perm) => {
        const custom = customPerms.find(
          (cp) => cp.category === perm.category && cp.action === perm.action,
        );

        if (custom) {
          return custom.enabled;
        }

        return rolePermissions.some(
          (rp) => rp.category === perm.category && rp.action === perm.action,
        );
      });
    }

    return rolePermissions;
  }

  /**
   * Update role permissions (admin only - modifies default role permissions)
   */
  async updateRolePermissions(role: TeamRole, permissions: string[]): Promise<void> {
    // This would be stored in a separate role_permissions table in production
    // For now, we just validate the permissions exist
    const validPermissions = await this.permissionRepository.find({
      where: { id: In(permissions) },
    });

    if (validPermissions.length !== permissions.length) {
      throw new NotFoundException('Some permissions not found');
    }
  }

  /**
   * Check permission inheritance (if parent permission is granted, child permissions are too)
   */
  checkPermissionInheritance(category: PermissionCategory, action: PermissionAction, grantedPermissions: Permission[]): boolean {
    // MANAGE permission includes all other permissions in the category
    if (action !== PermissionAction.MANAGE) {
      const managePermission = grantedPermissions.find(
        (p) => p.category === category && p.action === PermissionAction.MANAGE,
      );

      if (managePermission) {
        return true;
      }
    }

    // EDIT permission includes VIEW permission
    if (action === PermissionAction.VIEW) {
      const editPermission = grantedPermissions.find(
        (p) => p.category === category && p.action === PermissionAction.EDIT,
      );

      if (editPermission) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get default role permissions
   */
  private getRolePermissions(role: TeamRole, allPermissions: Permission[]): Permission[] {
    const rolePermissionMap = {
      [TeamRole.OWNER]: allPermissions, // All permissions

      [TeamRole.ADMIN]: allPermissions.filter((p) => {
        // Admin has all permissions except billing management
        if (p.category === PermissionCategory.BILLING && p.action === PermissionAction.MANAGE) {
          return false;
        }
        return true;
      }),

      [TeamRole.MEMBER]: allPermissions.filter((p) => {
        // Member can view, create, edit most things but not delete or manage
        if (p.action === PermissionAction.DELETE || p.action === PermissionAction.MANAGE) {
          return false;
        }
        // Cannot manage team
        if (p.category === PermissionCategory.TEAM) {
          return p.action === PermissionAction.VIEW;
        }
        // Cannot access billing
        if (p.category === PermissionCategory.BILLING) {
          return false;
        }
        return true;
      }),

      [TeamRole.VIEWER]: allPermissions.filter((p) => {
        // Viewer can only view, no modifications
        return p.action === PermissionAction.VIEW;
      }),
    };

    return rolePermissionMap[role] || [];
  }

  /**
   * Check if role has permission
   */
  private hasRolePermission(
    role: TeamRole,
    category: PermissionCategory,
    action: PermissionAction,
    allPermissions: Permission[],
  ): boolean {
    const rolePermissions = this.getRolePermissions(role, allPermissions);
    return rolePermissions.some((p) => p.category === category && p.action === action);
  }

  /**
   * Get permission description
   */
  private getPermissionDescription(category: PermissionCategory, action: PermissionAction): string {
    const categoryNames = {
      [PermissionCategory.PROJECTS]: 'Projects',
      [PermissionCategory.KEYWORDS]: 'Keywords',
      [PermissionCategory.RANKINGS]: 'Rankings',
      [PermissionCategory.AUDIT]: 'SEO Audit',
      [PermissionCategory.BACKLINKS]: 'Backlinks',
      [PermissionCategory.COMPETITORS]: 'Competitors',
      [PermissionCategory.REPORTS]: 'Reports',
      [PermissionCategory.INTEGRATIONS]: 'Integrations',
      [PermissionCategory.TEAM]: 'Team',
      [PermissionCategory.BILLING]: 'Billing',
      [PermissionCategory.SETTINGS]: 'Settings',
    };

    const actionVerbs = {
      [PermissionAction.VIEW]: 'View',
      [PermissionAction.CREATE]: 'Create',
      [PermissionAction.EDIT]: 'Edit',
      [PermissionAction.DELETE]: 'Delete',
      [PermissionAction.MANAGE]: 'Manage',
      [PermissionAction.EXPORT]: 'Export',
    };

    return `${actionVerbs[action]} ${categoryNames[category]}`;
  }

  /**
   * Bulk check permissions
   */
  async bulkCheckPermissions(
    teamId: string,
    userId: string,
    checks: Array<{ category: string; action: string }>,
  ): Promise<Array<{ category: string; action: string; hasPermission: boolean }>> {
    const results = [];

    for (const check of checks) {
      const hasPermission = await this.checkPermission(teamId, userId, check.category, check.action);
      results.push({
        ...check,
        hasPermission,
      });
    }

    return results;
  }

  /**
   * Get permission summary for user
   */
  async getPermissionSummary(teamId: string, userId: string): Promise<{
    role: TeamRole;
    totalPermissions: number;
    grantedPermissions: number;
    customPermissions: number;
    categories: {
      [category: string]: {
        granted: number;
        total: number;
      };
    };
  }> {
    const member = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: null },
    });

    if (!member) {
      throw new NotFoundException('Team member not found');
    }

    const userPermissions = await this.getUserPermissions(teamId, userId);
    const allPermissions = await this.getAllPermissions();

    const categories: any = {};
    const categoryValues = Object.values(PermissionCategory);

    for (const category of categoryValues) {
      const totalInCategory = allPermissions.filter((p) => p.category === category).length;
      const grantedInCategory = userPermissions.filter((p) => p.category === category).length;

      categories[category] = {
        granted: grantedInCategory,
        total: totalInCategory,
      };
    }

    return {
      role: member.role,
      totalPermissions: allPermissions.length,
      grantedPermissions: userPermissions.length,
      customPermissions: member.customPermissions?.length || 0,
      categories,
    };
  }
}
