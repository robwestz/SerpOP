import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';

// Entities
import { Team } from './entities/team.entity';
import { TeamMember } from './entities/team-member.entity';
import { TeamInvitation } from './entities/team-invitation.entity';
import { Permission } from './entities/permission.entity';
import { Activity } from './entities/activity.entity';
import { Comment } from './entities/comment.entity';
import { CommentReaction } from './entities/comment-reaction.entity';
import { CommentAttachment } from './entities/comment-attachment.entity';
import { User } from '../../database/entities/user.entity';

// Services
import { TeamService } from './services/team.service';
import { InvitationService } from './services/invitation.service';
import { PermissionService } from './services/permission.service';
import { ActivityService } from './services/activity.service';
import { CommentService } from './services/comment.service';

// Controllers
import { TeamController } from './controllers/team.controller';
import { InvitationController } from './controllers/invitation.controller';
import { PermissionController } from './controllers/permission.controller';
import { ActivityController } from './controllers/activity.controller';
import { CommentController } from './controllers/comment.controller';

// Guards
import { PermissionGuard } from './guards/permission.guard';
import { RoleGuard } from './guards/role.guard';

/**
 * Collaboration Module
 * Handles team collaboration, permissions, activity tracking, and commenting
 *
 * Features:
 * - Team management with roles (Owner, Admin, Member, Viewer)
 * - Email invitations with expiration
 * - RBAC with 66 permissions (11 categories × 6 actions)
 * - Activity logging and feed
 * - Threaded comments with mentions and reactions
 * - Real-time notifications via EventEmitter
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      // Team entities
      Team,
      TeamMember,
      TeamInvitation,

      // Permission entity
      Permission,

      // Activity entity
      Activity,

      // Comment entities
      Comment,
      CommentReaction,
      CommentAttachment,

      // User entity for relations
      User,
    ]),
    ConfigModule,
    EventEmitterModule.forRoot(),
  ],
  controllers: [
    TeamController,
    InvitationController,
    PermissionController,
    ActivityController,
    CommentController,
  ],
  providers: [
    // Services
    TeamService,
    InvitationService,
    PermissionService,
    ActivityService,
    CommentService,

    // Guards
    PermissionGuard,
    RoleGuard,
  ],
  exports: [
    // Export services for use in other modules
    TeamService,
    InvitationService,
    PermissionService,
    ActivityService,
    CommentService,
  ],
})
export class CollaborationModule {}
