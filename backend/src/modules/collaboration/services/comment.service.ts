import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Comment, CommentType } from '../entities/comment.entity';
import { CommentReaction, ReactionType } from '../entities/comment-reaction.entity';
import { CommentAttachment } from '../entities/comment-attachment.entity';
import { User } from '../../../database/entities/user.entity';
import { TeamMember } from '../entities/team-member.entity';
import { CreateCommentDto, UpdateCommentDto, AddReactionDto } from '../dto/comment.dto';
import { ActivityService } from './activity.service';
import { ActivityType, ActivitySeverity } from '../entities/activity.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Comment Service
 * Handles threaded comments, mentions, reactions, and attachments
 */
@Injectable()
export class CommentService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    @InjectRepository(CommentReaction)
    private readonly reactionRepository: Repository<CommentReaction>,
    @InjectRepository(CommentAttachment)
    private readonly attachmentRepository: Repository<CommentAttachment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(TeamMember)
    private readonly memberRepository: Repository<TeamMember>,
    private readonly activityService: ActivityService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Create comment
   */
  async createComment(teamId: string, userId: string, dto: CreateCommentDto, files?: Express.Multer.File[]): Promise<Comment> {
    // Verify user is team member
    const member = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: IsNull() },
    });

    if (!member) {
      throw new ForbiddenException('User is not a member of this team');
    }

    // If replying to comment, verify parent exists
    let parentComment: Comment;
    if (dto.parentId) {
      parentComment = await this.commentRepository.findOne({
        where: { id: dto.parentId, teamId },
      });

      if (!parentComment) {
        throw new NotFoundException('Parent comment not found');
      }
    }

    const comment = this.commentRepository.create({
      threadId: dto.threadId || dto.parentId,
      parentId: dto.parentId,
      userId,
      teamId,
      resourceType: dto.resourceType,
      resourceId: dto.resourceId,
      content: dto.content,
      mentions: dto.mentions || [],
      type: dto.parentId ? CommentType.REPLY : CommentType.COMMENT,
    });

    const saved = await this.commentRepository.save(comment);

    // Handle file attachments
    if (files && files.length > 0) {
      for (const file of files) {
        const attachment = this.attachmentRepository.create({
          commentId: saved.id,
          name: file.originalname,
          url: `/uploads/comments/${file.filename}`,
          size: file.size,
          type: file.mimetype,
        });
        await this.attachmentRepository.save(attachment);
      }
    }

    // Send mention notifications
    if (dto.mentions && dto.mentions.length > 0) {
      await this.sendMentionNotifications(saved, dto.mentions);
    }

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.PROJECT_CREATED,
      title: 'Comment added',
      description: `${user.fullName} added a comment`,
      severity: ActivitySeverity.LOW,
      resourceType: null,
      resourceId: saved.id,
      metadata: { commentId: saved.id },
    });

    // Emit real-time event
    this.eventEmitter.emit('comment.created', {
      teamId,
      comment: saved,
    });

    return this.getComment(teamId, saved.id);
  }

  /**
   * Get comment threads for a resource
   */
  async getThreads(
    teamId: string,
    resourceType: string,
    resourceId: string,
  ): Promise<{
    threads: Array<{
      id: string;
      resourceType: string;
      resourceId: string;
      comments: Comment[];
      replyCount: number;
      participantCount: number;
      lastActivity: Date;
      isResolved: boolean;
    }>;
    total: number;
  }> {
    const comments = await this.commentRepository.find({
      where: { teamId, resourceType, resourceId, deletedAt: IsNull() },
      relations: ['user', 'replies', 'reactions', 'attachments'],
      order: { createdAt: 'DESC' },
    });

    // Group by thread
    const threadsMap = new Map<string, Comment[]>();

    comments.forEach((comment) => {
      const threadId = comment.threadId || comment.id;
      if (!threadsMap.has(threadId)) {
        threadsMap.set(threadId, []);
      }
      threadsMap.get(threadId).push(comment);
    });

    const threads = Array.from(threadsMap.entries()).map(([threadId, threadComments]) => {
      const rootComment = threadComments.find((c) => c.id === threadId);
      const participants = new Set(threadComments.map((c) => c.userId));

      return {
        id: threadId,
        resourceType,
        resourceId,
        comments: threadComments,
        replyCount: threadComments.length - 1,
        participantCount: participants.size,
        lastActivity: threadComments[0]?.createdAt,
        isResolved: rootComment?.isResolved || false,
      };
    });

    return {
      threads,
      total: threads.length,
    };
  }

  /**
   * Get comments in a thread
   */
  async getCommentsInThread(teamId: string, threadId: string): Promise<{
    comments: Comment[];
    total: number;
  }> {
    const comments = await this.commentRepository.find({
      where: { teamId, threadId, deletedAt: IsNull() },
      relations: ['user', 'reactions', 'reactions.user', 'attachments'],
      order: { createdAt: 'ASC' },
    });

    return {
      comments,
      total: comments.length,
    };
  }

  /**
   * Get single comment
   */
  async getComment(teamId: string, commentId: string): Promise<Comment> {
    const comment = await this.commentRepository.findOne({
      where: { id: commentId, teamId, deletedAt: IsNull() },
      relations: ['user', 'reactions', 'reactions.user', 'attachments', 'replies'],
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    return comment;
  }

  /**
   * Update comment
   */
  async updateComment(teamId: string, commentId: string, userId: string, dto: UpdateCommentDto): Promise<Comment> {
    const comment = await this.getComment(teamId, commentId);

    // Only comment author can edit
    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    comment.content = dto.content;
    comment.mentions = dto.mentions || comment.mentions;
    comment.isEdited = true;

    const updated = await this.commentRepository.save(comment);

    // Send new mention notifications
    if (dto.mentions && dto.mentions.length > 0) {
      await this.sendMentionNotifications(updated, dto.mentions);
    }

    // Emit real-time event
    this.eventEmitter.emit('comment.updated', {
      teamId,
      comment: updated,
    });

    return this.getComment(teamId, updated.id);
  }

  /**
   * Delete comment (soft delete)
   */
  async deleteComment(teamId: string, commentId: string, userId: string, reason?: string): Promise<void> {
    const comment = await this.getComment(teamId, commentId);

    // Check permission: owner or admin or comment author
    const member = await this.memberRepository.findOne({
      where: { teamId, userId },
    });

    if (comment.userId !== userId && member.role !== 'owner' && member.role !== 'admin') {
      throw new ForbiddenException('Insufficient permissions to delete this comment');
    }

    comment.deletedAt = new Date();
    await this.commentRepository.save(comment);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.PROJECT_DELETED,
      title: 'Comment deleted',
      description: `${user.fullName} deleted a comment`,
      severity: ActivitySeverity.LOW,
      resourceType: null,
      resourceId: commentId,
      metadata: { reason },
    });

    // Emit real-time event
    this.eventEmitter.emit('comment.deleted', {
      teamId,
      commentId,
    });
  }

  /**
   * Add reaction to comment
   */
  async addReaction(teamId: string, commentId: string, userId: string, dto: AddReactionDto): Promise<Comment> {
    const comment = await this.getComment(teamId, commentId);

    // Check if user already reacted with this type
    const existing = await this.reactionRepository.findOne({
      where: { commentId, userId, type: dto.type },
    });

    if (existing) {
      throw new BadRequestException('You already added this reaction');
    }

    const reaction = this.reactionRepository.create({
      commentId,
      userId,
      type: dto.type,
    });

    await this.reactionRepository.save(reaction);

    // Emit real-time event
    this.eventEmitter.emit('comment.reaction.added', {
      teamId,
      commentId,
      reaction,
    });

    return this.getComment(teamId, commentId);
  }

  /**
   * Remove reaction from comment
   */
  async removeReaction(teamId: string, commentId: string, reactionId: string, userId: string): Promise<void> {
    const reaction = await this.reactionRepository.findOne({
      where: { id: reactionId, commentId },
    });

    if (!reaction) {
      throw new NotFoundException('Reaction not found');
    }

    if (reaction.userId !== userId) {
      throw new ForbiddenException('You can only remove your own reactions');
    }

    await this.reactionRepository.remove(reaction);

    // Emit real-time event
    this.eventEmitter.emit('comment.reaction.removed', {
      teamId,
      commentId,
      reactionId,
    });
  }

  /**
   * Pin/unpin comment
   */
  async togglePin(teamId: string, commentId: string, userId: string): Promise<Comment> {
    const comment = await this.getComment(teamId, commentId);

    // Check permission: owner or admin
    const member = await this.memberRepository.findOne({
      where: { teamId, userId },
    });

    if (member.role !== 'owner' && member.role !== 'admin') {
      throw new ForbiddenException('Only owners and admins can pin comments');
    }

    comment.isPinned = !comment.isPinned;
    await this.commentRepository.save(comment);

    return this.getComment(teamId, commentId);
  }

  /**
   * Resolve/unresolve thread
   */
  async toggleResolve(teamId: string, commentId: string, userId: string): Promise<Comment> {
    const comment = await this.getComment(teamId, commentId);

    // Can only resolve root comments
    if (comment.parentId) {
      throw new BadRequestException('Can only resolve root comments');
    }

    comment.isResolved = !comment.isResolved;
    await this.commentRepository.save(comment);

    // Emit real-time event
    this.eventEmitter.emit('comment.resolved', {
      teamId,
      commentId,
      isResolved: comment.isResolved,
    });

    return this.getComment(teamId, commentId);
  }

  /**
   * Search users for mentions
   */
  async searchUsersForMentions(teamId: string, query: string): Promise<Array<{
    id: string;
    name: string;
    avatar?: string;
  }>> {
    const members = await this.memberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.teamId = :teamId', { teamId })
      .andWhere('member.deletedAt IS NULL')
      .andWhere('(user.firstName ILIKE :query OR user.lastName ILIKE :query)', {
        query: `%${query}%`,
      })
      .limit(10)
      .getMany();

    return members.map((m) => ({
      id: m.userId,
      name: m.user.fullName,
      avatar: m.user.avatar,
    }));
  }

  /**
   * Send mention notifications
   */
  private async sendMentionNotifications(comment: Comment, mentionedUserIds: string[]): Promise<void> {
    for (const mentionedUserId of mentionedUserIds) {
      this.eventEmitter.emit('comment.mention', {
        teamId: comment.teamId,
        commentId: comment.id,
        userId: comment.userId,
        mentionedUserId,
      });
    }
  }

  /**
   * Get comment statistics
   */
  async getCommentStats(teamId: string, resourceType: string, resourceId: string): Promise<{
    totalComments: number;
    totalThreads: number;
    totalReplies: number;
    totalReactions: number;
    participants: number;
  }> {
    const comments = await this.commentRepository.find({
      where: { teamId, resourceType, resourceId, deletedAt: IsNull() },
    });

    const threads = new Set(comments.map((c) => c.threadId || c.id));
    const replies = comments.filter((c) => c.parentId);
    const participants = new Set(comments.map((c) => c.userId));

    const reactions = await this.reactionRepository.count({
      where: {
        commentId: In(comments.map((c) => c.id)),
      },
    });

    return {
      totalComments: comments.length,
      totalThreads: threads.size,
      totalReplies: replies.length,
      totalReactions: reactions,
      participants: participants.size,
    };
  }
}

function In(arg0: string[]) {
  throw new Error('Function not implemented.');
}
