/**
 * Team Management Types
 * Comprehensive type definitions for team collaboration, roles, and permissions
 */

// ============================================================================
// ENUMS
// ============================================================================

/**
 * Team member roles with hierarchical permissions
 */
export enum TeamRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
  VIEWER = 'viewer',
}

/**
 * Invitation status lifecycle
 */
export enum InvitationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  EXPIRED = 'expired',
  REVOKED = 'revoked',
}

/**
 * Permission categories for granular access control
 */
export enum PermissionCategory {
  PROJECTS = 'projects',
  KEYWORDS = 'keywords',
  RANKINGS = 'rankings',
  AUDIT = 'audit',
  BACKLINKS = 'backlinks',
  COMPETITORS = 'competitors',
  REPORTS = 'reports',
  INTEGRATIONS = 'integrations',
  TEAM = 'team',
  BILLING = 'billing',
  SETTINGS = 'settings',
}

/**
 * Permission actions
 */
export enum PermissionAction {
  VIEW = 'view',
  CREATE = 'create',
  EDIT = 'edit',
  DELETE = 'delete',
  MANAGE = 'manage',
  EXPORT = 'export',
}

/**
 * Member activity status
 */
export enum MemberStatus {
  ACTIVE = 'active',
  IDLE = 'idle',
  AWAY = 'away',
  OFFLINE = 'offline',
}

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Team member with full profile and permissions
 */
export interface TeamMember {
  id: string;
  userId: string;
  teamId: string;
  email: string;
  name: string;
  avatar?: string;
  role: TeamRole;
  status: MemberStatus;
  permissions: Permission[];
  customPermissions?: CustomPermission[];
  joinedAt: Date;
  lastActiveAt: Date;
  invitedBy: string;
  isOnline: boolean;
  metadata: {
    department?: string;
    title?: string;
    location?: string;
    timezone?: string;
  };
}

/**
 * Team invitation with expiration tracking
 */
export interface TeamInvitation {
  id: string;
  teamId: string;
  email: string;
  role: TeamRole;
  status: InvitationStatus;
  invitedBy: string;
  invitedByName: string;
  invitedAt: Date;
  expiresAt: Date;
  acceptedAt?: Date;
  declinedAt?: Date;
  revokedAt?: Date;
  token: string;
  message?: string;
  permissions?: Permission[];
}

/**
 * Permission definition
 */
export interface Permission {
  id: string;
  category: PermissionCategory;
  action: PermissionAction;
  resource?: string;
  enabled: boolean;
  description: string;
}

/**
 * Custom permission override
 */
export interface CustomPermission {
  memberId: string;
  permissionId: string;
  category: PermissionCategory;
  action: PermissionAction;
  enabled: boolean;
  reason?: string;
  createdAt: Date;
  createdBy: string;
}

/**
 * Role definition with default permissions
 */
export interface RoleDefinition {
  role: TeamRole;
  name: string;
  description: string;
  permissions: Permission[];
  hierarchy: number; // Lower number = higher privilege
  canInvite: boolean;
  canRemove: boolean;
  canModifyPermissions: boolean;
}

/**
 * Permission matrix for bulk management
 */
export interface PermissionMatrix {
  roles: TeamRole[];
  categories: PermissionCategory[];
  permissions: {
    [role: string]: {
      [category: string]: {
        [action: string]: boolean;
      };
    };
  };
}

/**
 * Team statistics
 */
export interface TeamStats {
  totalMembers: number;
  activeMembers: number;
  pendingInvitations: number;
  membersByRole: {
    [K in TeamRole]: number;
  };
  averageActiveTime: number;
  recentActivity: number;
}

/**
 * Bulk member operation
 */
export interface BulkMemberOperation {
  type: 'role_change' | 'permission_update' | 'remove';
  memberIds: string[];
  data: {
    newRole?: TeamRole;
    permissions?: Permission[];
  };
}

/**
 * Member filter options
 */
export interface MemberFilters {
  search?: string;
  roles?: TeamRole[];
  status?: MemberStatus[];
  departments?: string[];
  sortBy?: 'name' | 'role' | 'joinedAt' | 'lastActiveAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/**
 * Invitation filters
 */
export interface InvitationFilters {
  search?: string;
  status?: InvitationStatus[];
  roles?: TeamRole[];
  sortBy?: 'email' | 'invitedAt' | 'expiresAt';
  sortOrder?: 'asc' | 'desc';
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

/**
 * Create invitation request
 */
export interface CreateInvitationRequest {
  email: string;
  role: TeamRole;
  permissions?: Permission[];
  message?: string;
  expiresIn?: number; // Hours until expiration
}

/**
 * Update member role request
 */
export interface UpdateMemberRoleRequest {
  memberId: string;
  newRole: TeamRole;
  reason?: string;
}

/**
 * Update member permissions request
 */
export interface UpdateMemberPermissionsRequest {
  memberId: string;
  permissions: Permission[];
  reason?: string;
}

/**
 * Remove member request
 */
export interface RemoveMemberRequest {
  memberId: string;
  reason?: string;
  transferOwnership?: string; // Transfer to this member ID if removing owner
}

/**
 * Bulk operation request
 */
export interface BulkOperationRequest {
  operations: BulkMemberOperation[];
  reason?: string;
}

/**
 * Accept invitation request
 */
export interface AcceptInvitationRequest {
  token: string;
  name?: string;
}

/**
 * Resend invitation request
 */
export interface ResendInvitationRequest {
  invitationId: string;
  expiresIn?: number;
}

/**
 * Revoke invitation request
 */
export interface RevokeInvitationRequest {
  invitationId: string;
  reason?: string;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface TeamMembersResponse {
  members: TeamMember[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface TeamInvitationsResponse {
  invitations: TeamInvitation[];
  total: number;
  pending: number;
  expired: number;
}

export interface PermissionMatrixResponse {
  matrix: PermissionMatrix;
  roleDefinitions: RoleDefinition[];
}

export interface TeamStatsResponse {
  stats: TeamStats;
  recentMembers: TeamMember[];
  recentInvitations: TeamInvitation[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Default role definitions with permissions
 */
export const DEFAULT_ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    role: TeamRole.OWNER,
    name: 'Owner',
    description: 'Full access to all features and settings',
    hierarchy: 0,
    canInvite: true,
    canRemove: true,
    canModifyPermissions: true,
    permissions: [], // All permissions enabled
  },
  {
    role: TeamRole.ADMIN,
    name: 'Administrator',
    description: 'Manage team members and most features',
    hierarchy: 1,
    canInvite: true,
    canRemove: true,
    canModifyPermissions: false,
    permissions: [], // Most permissions enabled
  },
  {
    role: TeamRole.MEMBER,
    name: 'Member',
    description: 'Standard access to features',
    hierarchy: 2,
    canInvite: false,
    canRemove: false,
    canModifyPermissions: false,
    permissions: [], // Limited permissions
  },
  {
    role: TeamRole.VIEWER,
    name: 'Viewer',
    description: 'Read-only access',
    hierarchy: 3,
    canInvite: false,
    canRemove: false,
    canModifyPermissions: false,
    permissions: [], // View-only permissions
  },
];

/**
 * Permission descriptions for UI
 */
export const PERMISSION_DESCRIPTIONS: Record<
  PermissionCategory,
  { name: string; description: string; icon: string }
> = {
  [PermissionCategory.PROJECTS]: {
    name: 'Projects',
    description: 'Manage projects and domains',
    icon: 'folder',
  },
  [PermissionCategory.KEYWORDS]: {
    name: 'Keywords',
    description: 'Keyword research and tracking',
    icon: 'hash',
  },
  [PermissionCategory.RANKINGS]: {
    name: 'Rankings',
    description: 'Rank tracking and monitoring',
    icon: 'trending-up',
  },
  [PermissionCategory.AUDIT]: {
    name: 'SEO Audit',
    description: 'Technical SEO audits',
    icon: 'search',
  },
  [PermissionCategory.BACKLINKS]: {
    name: 'Backlinks',
    description: 'Backlink analysis and monitoring',
    icon: 'link',
  },
  [PermissionCategory.COMPETITORS]: {
    name: 'Competitors',
    description: 'Competitor analysis and tracking',
    icon: 'users',
  },
  [PermissionCategory.REPORTS]: {
    name: 'Reports',
    description: 'Generate and export reports',
    icon: 'file-text',
  },
  [PermissionCategory.INTEGRATIONS]: {
    name: 'Integrations',
    description: 'Connect third-party services',
    icon: 'plug',
  },
  [PermissionCategory.TEAM]: {
    name: 'Team',
    description: 'Manage team members and roles',
    icon: 'users',
  },
  [PermissionCategory.BILLING]: {
    name: 'Billing',
    description: 'Billing and subscription settings',
    icon: 'credit-card',
  },
  [PermissionCategory.SETTINGS]: {
    name: 'Settings',
    description: 'Account and platform settings',
    icon: 'settings',
  },
};

/**
 * Default invitation expiration (in hours)
 */
export const DEFAULT_INVITATION_EXPIRATION = 168; // 7 days

/**
 * Maximum members per team (can be adjusted per plan)
 */
export const MAX_TEAM_MEMBERS = 100;

/**
 * Role hierarchy map for permission checks
 */
export const ROLE_HIERARCHY: Record<TeamRole, number> = {
  [TeamRole.OWNER]: 0,
  [TeamRole.ADMIN]: 1,
  [TeamRole.MEMBER]: 2,
  [TeamRole.VIEWER]: 3,
};

/**
 * Check if a role can manage another role
 */
export const canManageRole = (managerRole: TeamRole, targetRole: TeamRole): boolean => {
  return ROLE_HIERARCHY[managerRole] < ROLE_HIERARCHY[targetRole];
};

/**
 * Get role display color
 */
export const getRoleColor = (role: TeamRole): string => {
  const colors: Record<TeamRole, string> = {
    [TeamRole.OWNER]: 'purple',
    [TeamRole.ADMIN]: 'blue',
    [TeamRole.MEMBER]: 'green',
    [TeamRole.VIEWER]: 'gray',
  };
  return colors[role];
};

/**
 * Get status display color
 */
export const getStatusColor = (status: MemberStatus): string => {
  const colors: Record<MemberStatus, string> = {
    [MemberStatus.ACTIVE]: 'green',
    [MemberStatus.IDLE]: 'yellow',
    [MemberStatus.AWAY]: 'orange',
    [MemberStatus.OFFLINE]: 'gray',
  };
  return colors[status];
};

export default {
  TeamRole,
  InvitationStatus,
  PermissionCategory,
  PermissionAction,
  MemberStatus,
  DEFAULT_ROLE_DEFINITIONS,
  PERMISSION_DESCRIPTIONS,
  canManageRole,
  getRoleColor,
  getStatusColor,
};
