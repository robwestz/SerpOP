/**
 * Collaboration Module Exports
 * Central export point for all collaboration module components
 */

// Module
export { CollaborationModule } from './collaboration.module';

// Services
export { TeamService } from './services/team.service';
export { InvitationService } from './services/invitation.service';
export { PermissionService } from './services/permission.service';
export { ActivityService } from './services/activity.service';
export { CommentService } from './services/comment.service';

// Controllers
export { TeamController } from './controllers/team.controller';
export { InvitationController } from './controllers/invitation.controller';
export { PermissionController } from './controllers/permission.controller';
export { ActivityController } from './controllers/activity.controller';
export { CommentController } from './controllers/comment.controller';

// Entities
export { Team } from './entities/team.entity';
export { TeamMember, TeamRole, MemberStatus } from './entities/team-member.entity';
export { TeamInvitation, InvitationStatus } from './entities/team-invitation.entity';
export { Permission, PermissionCategory, PermissionAction } from './entities/permission.entity';
export { Activity, ActivityType, ActivitySeverity, ResourceType } from './entities/activity.entity';
export { Comment, CommentType } from './entities/comment.entity';
export { CommentReaction, ReactionType } from './entities/comment-reaction.entity';
export { CommentAttachment } from './entities/comment-attachment.entity';

// DTOs
export * from './dto/team.dto';
export * from './dto/invitation.dto';
export * from './dto/comment.dto';
export * from './dto/activity.dto';

// Guards
export { PermissionGuard } from './guards/permission.guard';
export { RoleGuard } from './guards/role.guard';

// Decorators
export { Permissions } from './decorators/permissions.decorator';
export { Roles } from './decorators/roles.decorator';
export { CurrentUser } from './decorators/current-user.decorator';
export { TeamId } from './decorators/team-id.decorator';
