/**
 * Team Collaboration & Permission Management System
 * Central export file for all collaboration features
 *
 * @module collaboration
 * @version 1.0.0
 */

// ============================================================================
// MODULE 1: TEAM MANAGEMENT
// ============================================================================

// Types
export * from './team/types';

// Hooks
export * from './team/hooks/use-team-members';
export * from './team/hooks/use-team-invitations';
export * from './team/hooks/use-team-permissions';
export * from './team/hooks/use-role-management';

// Components
export { TeamManager } from './team/components/TeamManager';
export { InvitationSystem } from './team/components/InvitationSystem';
export { PermissionManager } from './team/components/PermissionManager';

// Services
export { getTeamAPIService } from './team/services/team-api.service';

// ============================================================================
// MODULE 2: ACTIVITY & AUDIT LOGS
// ============================================================================

// Types
export * from './activity/types';

// Hooks
export * from './activity/hooks/use-activity-feed';
export * from './activity/hooks/use-audit-logs';
export * from './activity/hooks/use-change-history';

// Components
export { ActivityFeed } from './activity/components/ActivityFeed';
export { AuditLogViewer } from './activity/components/AuditLogViewer';

// Services
export { getActivityAPIService } from './activity/services/activity-api.service';

// ============================================================================
// MODULE 3: COMMENTS & ANNOTATIONS
// ============================================================================

// Types
export * from './comments/types';

// Hooks
export * from './comments/hooks/use-comments';

// Components
export { CommentSystem } from './comments/components/CommentSystem';

// Services
export { getCommentAPIService } from './comments/services/comment-api.service';

// ============================================================================
// MODULE 4: REAL-TIME COLLABORATION
// ============================================================================

// Types
export * from './real-time/types';

// Hooks
export { usePresence } from './real-time/hooks/use-presence';
export { useCollaborativeState } from './real-time/hooks/use-collaborative-state';

// Components
export { PresenceIndicator } from './real-time/components/PresenceIndicator';
export { LiveCursor } from './real-time/components/LiveCursor';
export { CollaborativeEditor } from './real-time/components/CollaborativeEditor';

// Services
export { getRealtimeService } from './real-time/services/realtime-service';

// ============================================================================
// CONVENIENCE EXPORTS
// ============================================================================

/**
 * All team management components
 */
export const TeamComponents = {
  TeamManager: require('./team/components/TeamManager').TeamManager,
  InvitationSystem: require('./team/components/InvitationSystem').InvitationSystem,
  PermissionManager: require('./team/components/PermissionManager').PermissionManager,
};

/**
 * All activity & audit components
 */
export const ActivityComponents = {
  ActivityFeed: require('./activity/components/ActivityFeed').ActivityFeed,
  AuditLogViewer: require('./activity/components/AuditLogViewer').AuditLogViewer,
};

/**
 * All comment components
 */
export const CommentComponents = {
  CommentSystem: require('./comments/components/CommentSystem').CommentSystem,
};

/**
 * All real-time collaboration components
 */
export const RealtimeComponents = {
  PresenceIndicator: require('./real-time/components/PresenceIndicator').PresenceIndicator,
  LiveCursor: require('./real-time/components/LiveCursor').LiveCursor,
  CollaborativeEditor: require('./real-time/components/CollaborativeEditor').CollaborativeEditor,
};
