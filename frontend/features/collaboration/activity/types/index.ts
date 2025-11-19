/**
 * Activity & Audit Log Types
 * Comprehensive type definitions for activity tracking and audit logging
 */

// ============================================================================
// ENUMS
// ============================================================================

/**
 * Activity type categories
 */
export enum ActivityType {
  // User actions
  USER_LOGIN = 'user.login',
  USER_LOGOUT = 'user.logout',
  USER_CREATED = 'user.created',
  USER_UPDATED = 'user.updated',
  USER_DELETED = 'user.deleted',

  // Team actions
  TEAM_MEMBER_ADDED = 'team.member.added',
  TEAM_MEMBER_REMOVED = 'team.member.removed',
  TEAM_MEMBER_ROLE_CHANGED = 'team.member.role_changed',
  TEAM_INVITATION_SENT = 'team.invitation.sent',
  TEAM_INVITATION_ACCEPTED = 'team.invitation.accepted',
  TEAM_INVITATION_REVOKED = 'team.invitation.revoked',

  // Project actions
  PROJECT_CREATED = 'project.created',
  PROJECT_UPDATED = 'project.updated',
  PROJECT_DELETED = 'project.deleted',
  PROJECT_SHARED = 'project.shared',

  // Keyword actions
  KEYWORD_ADDED = 'keyword.added',
  KEYWORD_REMOVED = 'keyword.removed',
  KEYWORD_UPDATED = 'keyword.updated',
  KEYWORD_BULK_IMPORT = 'keyword.bulk_import',

  // Ranking actions
  RANKING_UPDATED = 'ranking.updated',
  RANKING_ALERT = 'ranking.alert',

  // Report actions
  REPORT_GENERATED = 'report.generated',
  REPORT_EXPORTED = 'report.exported',
  REPORT_SHARED = 'report.shared',

  // Settings actions
  SETTINGS_UPDATED = 'settings.updated',
  INTEGRATION_CONNECTED = 'integration.connected',
  INTEGRATION_DISCONNECTED = 'integration.disconnected',

  // Billing actions
  SUBSCRIPTION_CREATED = 'subscription.created',
  SUBSCRIPTION_UPDATED = 'subscription.updated',
  SUBSCRIPTION_CANCELLED = 'subscription.cancelled',
  PAYMENT_SUCCEEDED = 'payment.succeeded',
  PAYMENT_FAILED = 'payment.failed',

  // Security actions
  PASSWORD_CHANGED = 'security.password_changed',
  TWO_FACTOR_ENABLED = 'security.2fa_enabled',
  TWO_FACTOR_DISABLED = 'security.2fa_disabled',
  API_KEY_CREATED = 'security.api_key_created',
  API_KEY_REVOKED = 'security.api_key_revoked',

  // System actions
  SYSTEM_ERROR = 'system.error',
  SYSTEM_WARNING = 'system.warning',
}

/**
 * Activity severity levels
 */
export enum ActivitySeverity {
  INFO = 'info',
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

/**
 * Audit log action types
 */
export enum AuditAction {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  EXECUTE = 'execute',
  EXPORT = 'export',
  IMPORT = 'import',
}

/**
 * Resource types for audit logs
 */
export enum ResourceType {
  USER = 'user',
  TEAM = 'team',
  PROJECT = 'project',
  KEYWORD = 'keyword',
  RANKING = 'ranking',
  REPORT = 'report',
  INTEGRATION = 'integration',
  SETTINGS = 'settings',
  BILLING = 'billing',
  API_KEY = 'api_key',
}

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Activity feed item
 */
export interface Activity {
  id: string;
  type: ActivityType;
  userId: string;
  userName: string;
  userAvatar?: string;
  teamId: string;
  title: string;
  description: string;
  severity: ActivitySeverity;
  metadata: {
    [key: string]: any;
  };
  resourceType?: ResourceType;
  resourceId?: string;
  resourceName?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
  createdAt: Date;
}

/**
 * Audit log entry with detailed tracking
 */
export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  teamId: string;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId: string;
  resourceName?: string;
  before?: any; // State before change
  after?: any; // State after change
  changes?: Array<{
    field: string;
    oldValue: any;
    newValue: any;
  }>;
  ipAddress: string;
  userAgent: string;
  location?: {
    country?: string;
    city?: string;
    region?: string;
  };
  success: boolean;
  errorMessage?: string;
  duration?: number; // ms
  metadata: {
    [key: string]: any;
  };
  timestamp: Date;
  createdAt: Date;
}

/**
 * Change history entry
 */
export interface ChangeHistory {
  id: string;
  resourceType: ResourceType;
  resourceId: string;
  resourceName?: string;
  field: string;
  oldValue: any;
  newValue: any;
  changedBy: string;
  changedByName: string;
  reason?: string;
  timestamp: Date;
}

/**
 * Activity timeline grouping
 */
export interface ActivityTimeline {
  date: string; // ISO date string
  label: string; // "Today", "Yesterday", "June 15, 2024"
  activities: Activity[];
}

/**
 * Activity statistics
 */
export interface ActivityStats {
  total: number;
  today: number;
  thisWeek: number;
  thisMonth: number;
  byType: {
    [K in ActivityType]?: number;
  };
  bySeverity: {
    [K in ActivitySeverity]: number;
  };
  byUser: Array<{
    userId: string;
    userName: string;
    count: number;
  }>;
  trending: Activity[];
}

/**
 * Audit log filters
 */
export interface AuditLogFilters {
  search?: string;
  userId?: string;
  action?: AuditAction[];
  resourceType?: ResourceType[];
  resourceId?: string;
  success?: boolean;
  startDate?: Date;
  endDate?: Date;
  sortBy?: 'timestamp' | 'action' | 'resourceType' | 'userId';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/**
 * Activity filters
 */
export interface ActivityFilters {
  search?: string;
  type?: ActivityType[];
  severity?: ActivitySeverity[];
  userId?: string;
  resourceType?: ResourceType[];
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ActivityFeedResponse {
  activities: Activity[];
  total: number;
  hasMore: boolean;
  nextOffset?: number;
}

export interface AuditLogsResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ChangeHistoryResponse {
  changes: ChangeHistory[];
  total: number;
}

export interface ActivityStatsResponse {
  stats: ActivityStats;
  timeline: ActivityTimeline[];
}

export interface ExportAuditLogsResponse {
  url: string;
  expiresAt: Date;
}

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Activity type metadata for display
 */
export const ACTIVITY_TYPE_METADATA: Record<
  ActivityType,
  {
    label: string;
    icon: string;
    color: string;
    category: string;
  }
> = {
  [ActivityType.USER_LOGIN]: {
    label: 'User Login',
    icon: 'log-in',
    color: 'blue',
    category: 'User',
  },
  [ActivityType.USER_LOGOUT]: {
    label: 'User Logout',
    icon: 'log-out',
    color: 'gray',
    category: 'User',
  },
  [ActivityType.USER_CREATED]: {
    label: 'User Created',
    icon: 'user-plus',
    color: 'green',
    category: 'User',
  },
  [ActivityType.USER_UPDATED]: {
    label: 'User Updated',
    icon: 'user-check',
    color: 'blue',
    category: 'User',
  },
  [ActivityType.USER_DELETED]: {
    label: 'User Deleted',
    icon: 'user-x',
    color: 'red',
    category: 'User',
  },
  [ActivityType.TEAM_MEMBER_ADDED]: {
    label: 'Member Added',
    icon: 'user-plus',
    color: 'green',
    category: 'Team',
  },
  [ActivityType.TEAM_MEMBER_REMOVED]: {
    label: 'Member Removed',
    icon: 'user-minus',
    color: 'red',
    category: 'Team',
  },
  [ActivityType.TEAM_MEMBER_ROLE_CHANGED]: {
    label: 'Role Changed',
    icon: 'shield',
    color: 'orange',
    category: 'Team',
  },
  [ActivityType.TEAM_INVITATION_SENT]: {
    label: 'Invitation Sent',
    icon: 'mail',
    color: 'blue',
    category: 'Team',
  },
  [ActivityType.TEAM_INVITATION_ACCEPTED]: {
    label: 'Invitation Accepted',
    icon: 'check-circle',
    color: 'green',
    category: 'Team',
  },
  [ActivityType.TEAM_INVITATION_REVOKED]: {
    label: 'Invitation Revoked',
    icon: 'x-circle',
    color: 'red',
    category: 'Team',
  },
  [ActivityType.PROJECT_CREATED]: {
    label: 'Project Created',
    icon: 'folder-plus',
    color: 'green',
    category: 'Project',
  },
  [ActivityType.PROJECT_UPDATED]: {
    label: 'Project Updated',
    icon: 'folder',
    color: 'blue',
    category: 'Project',
  },
  [ActivityType.PROJECT_DELETED]: {
    label: 'Project Deleted',
    icon: 'folder-minus',
    color: 'red',
    category: 'Project',
  },
  [ActivityType.PROJECT_SHARED]: {
    label: 'Project Shared',
    icon: 'share-2',
    color: 'purple',
    category: 'Project',
  },
  [ActivityType.KEYWORD_ADDED]: {
    label: 'Keyword Added',
    icon: 'hash',
    color: 'green',
    category: 'Keyword',
  },
  [ActivityType.KEYWORD_REMOVED]: {
    label: 'Keyword Removed',
    icon: 'hash',
    color: 'red',
    category: 'Keyword',
  },
  [ActivityType.KEYWORD_UPDATED]: {
    label: 'Keyword Updated',
    icon: 'hash',
    color: 'blue',
    category: 'Keyword',
  },
  [ActivityType.KEYWORD_BULK_IMPORT]: {
    label: 'Bulk Import',
    icon: 'upload',
    color: 'purple',
    category: 'Keyword',
  },
  [ActivityType.RANKING_UPDATED]: {
    label: 'Ranking Updated',
    icon: 'trending-up',
    color: 'blue',
    category: 'Ranking',
  },
  [ActivityType.RANKING_ALERT]: {
    label: 'Ranking Alert',
    icon: 'alert-triangle',
    color: 'orange',
    category: 'Ranking',
  },
  [ActivityType.REPORT_GENERATED]: {
    label: 'Report Generated',
    icon: 'file-text',
    color: 'green',
    category: 'Report',
  },
  [ActivityType.REPORT_EXPORTED]: {
    label: 'Report Exported',
    icon: 'download',
    color: 'blue',
    category: 'Report',
  },
  [ActivityType.REPORT_SHARED]: {
    label: 'Report Shared',
    icon: 'share',
    color: 'purple',
    category: 'Report',
  },
  [ActivityType.SETTINGS_UPDATED]: {
    label: 'Settings Updated',
    icon: 'settings',
    color: 'blue',
    category: 'Settings',
  },
  [ActivityType.INTEGRATION_CONNECTED]: {
    label: 'Integration Connected',
    icon: 'plug',
    color: 'green',
    category: 'Integration',
  },
  [ActivityType.INTEGRATION_DISCONNECTED]: {
    label: 'Integration Disconnected',
    icon: 'plug',
    color: 'red',
    category: 'Integration',
  },
  [ActivityType.SUBSCRIPTION_CREATED]: {
    label: 'Subscription Created',
    icon: 'credit-card',
    color: 'green',
    category: 'Billing',
  },
  [ActivityType.SUBSCRIPTION_UPDATED]: {
    label: 'Subscription Updated',
    icon: 'credit-card',
    color: 'blue',
    category: 'Billing',
  },
  [ActivityType.SUBSCRIPTION_CANCELLED]: {
    label: 'Subscription Cancelled',
    icon: 'x-circle',
    color: 'red',
    category: 'Billing',
  },
  [ActivityType.PAYMENT_SUCCEEDED]: {
    label: 'Payment Succeeded',
    icon: 'check-circle',
    color: 'green',
    category: 'Billing',
  },
  [ActivityType.PAYMENT_FAILED]: {
    label: 'Payment Failed',
    icon: 'alert-circle',
    color: 'red',
    category: 'Billing',
  },
  [ActivityType.PASSWORD_CHANGED]: {
    label: 'Password Changed',
    icon: 'lock',
    color: 'orange',
    category: 'Security',
  },
  [ActivityType.TWO_FACTOR_ENABLED]: {
    label: '2FA Enabled',
    icon: 'shield',
    color: 'green',
    category: 'Security',
  },
  [ActivityType.TWO_FACTOR_DISABLED]: {
    label: '2FA Disabled',
    icon: 'shield-off',
    color: 'orange',
    category: 'Security',
  },
  [ActivityType.API_KEY_CREATED]: {
    label: 'API Key Created',
    icon: 'key',
    color: 'green',
    category: 'Security',
  },
  [ActivityType.API_KEY_REVOKED]: {
    label: 'API Key Revoked',
    icon: 'key',
    color: 'red',
    category: 'Security',
  },
  [ActivityType.SYSTEM_ERROR]: {
    label: 'System Error',
    icon: 'alert-circle',
    color: 'red',
    category: 'System',
  },
  [ActivityType.SYSTEM_WARNING]: {
    label: 'System Warning',
    icon: 'alert-triangle',
    color: 'yellow',
    category: 'System',
  },
};

/**
 * Severity color mapping
 */
export const SEVERITY_COLORS: Record<ActivitySeverity, string> = {
  [ActivitySeverity.INFO]: 'blue',
  [ActivitySeverity.LOW]: 'green',
  [ActivitySeverity.MEDIUM]: 'yellow',
  [ActivitySeverity.HIGH]: 'orange',
  [ActivitySeverity.CRITICAL]: 'red',
};

/**
 * Get activity metadata
 */
export const getActivityMetadata = (type: ActivityType) => {
  return ACTIVITY_TYPE_METADATA[type] || {
    label: type,
    icon: 'activity',
    color: 'gray',
    category: 'Unknown',
  };
};

/**
 * Get severity color
 */
export const getSeverityColor = (severity: ActivitySeverity): string => {
  return SEVERITY_COLORS[severity] || 'gray';
};

/**
 * Format timestamp for display
 */
export const formatActivityTime = (timestamp: Date): string => {
  const now = new Date();
  const diff = now.getTime() - new Date(timestamp).getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return new Date(timestamp).toLocaleDateString();
};

export default {
  ActivityType,
  ActivitySeverity,
  AuditAction,
  ResourceType,
  ACTIVITY_TYPE_METADATA,
  SEVERITY_COLORS,
  getActivityMetadata,
  getSeverityColor,
  formatActivityTime,
};
