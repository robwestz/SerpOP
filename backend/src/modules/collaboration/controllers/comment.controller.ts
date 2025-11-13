import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CommentService } from '../services/comment.service';
import { CreateCommentDto, UpdateCommentDto, AddReactionDto } from '../dto/comment.dto';

/**
 * Comment Controller
 * Handles comment and thread endpoints
 */
@Controller('api/v1/teams/:teamId/comments')
@UseGuards(JwtAuthGuard)
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  /**
   * GET /api/v1/teams/:teamId/comments/threads
   * Get comment threads for a resource
   */
  @Get('threads')
  async getThreads(
    @Param('teamId') teamId: string,
    @Query('resourceType') resourceType: string,
    @Query('resourceId') resourceId: string,
  ) {
    return this.commentService.getThreads(teamId, resourceType, resourceId);
  }

  /**
   * GET /api/v1/teams/:teamId/comments/threads/:threadId/comments
   * Get comments in a thread
   */
  @Get('threads/:threadId/comments')
  async getCommentsInThread(@Param('teamId') teamId: string, @Param('threadId') threadId: string) {
    return this.commentService.getCommentsInThread(teamId, threadId);
  }

  /**
   * POST /api/v1/teams/:teamId/comments
   * Create comment
   */
  @Post()
  @UseInterceptors(FilesInterceptor('attachments', 5))
  async createComment(
    @Param('teamId') teamId: string,
    @Request() req,
    @Body() dto: CreateCommentDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.commentService.createComment(teamId, req.user.id, dto, files);
  }

  /**
   * GET /api/v1/teams/:teamId/comments/:id
   * Get single comment
   */
  @Get(':id')
  async getComment(@Param('teamId') teamId: string, @Param('id') id: string) {
    return this.commentService.getComment(teamId, id);
  }

  /**
   * PATCH /api/v1/teams/:teamId/comments/:id
   * Update comment
   */
  @Patch(':id')
  async updateComment(
    @Param('teamId') teamId: string,
    @Param('id') id: string,
    @Request() req,
    @Body() dto: UpdateCommentDto,
  ) {
    return this.commentService.updateComment(teamId, id, req.user.id, dto);
  }

  /**
   * DELETE /api/v1/teams/:teamId/comments/:id
   * Delete comment
   */
  @Delete(':id')
  async deleteComment(
    @Param('teamId') teamId: string,
    @Param('id') id: string,
    @Request() req,
    @Body() body?: { reason?: string },
  ) {
    await this.commentService.deleteComment(teamId, id, req.user.id, body?.reason);
    return { message: 'Comment deleted successfully' };
  }

  /**
   * POST /api/v1/teams/:teamId/comments/:id/reactions
   * Add reaction to comment
   */
  @Post(':id/reactions')
  async addReaction(
    @Param('teamId') teamId: string,
    @Param('id') id: string,
    @Request() req,
    @Body() dto: AddReactionDto,
  ) {
    return this.commentService.addReaction(teamId, id, req.user.id, dto);
  }

  /**
   * DELETE /api/v1/teams/:teamId/comments/:commentId/reactions/:reactionId
   * Remove reaction from comment
   */
  @Delete(':commentId/reactions/:reactionId')
  async removeReaction(
    @Param('teamId') teamId: string,
    @Param('commentId') commentId: string,
    @Param('reactionId') reactionId: string,
    @Request() req,
  ) {
    await this.commentService.removeReaction(teamId, commentId, reactionId, req.user.id);
    return { message: 'Reaction removed successfully' };
  }

  /**
   * POST /api/v1/teams/:teamId/comments/:id/pin
   * Toggle pin status
   */
  @Post(':id/pin')
  async togglePin(@Param('teamId') teamId: string, @Param('id') id: string, @Request() req) {
    return this.commentService.togglePin(teamId, id, req.user.id);
  }

  /**
   * POST /api/v1/teams/:teamId/comments/:id/resolve
   * Toggle resolve status
   */
  @Post(':id/resolve')
  async toggleResolve(@Param('teamId') teamId: string, @Param('id') id: string, @Request() req) {
    return this.commentService.toggleResolve(teamId, id, req.user.id);
  }

  /**
   * GET /api/v1/teams/:teamId/members/search
   * Search users for mentions
   */
  @Get('../members/search')
  async searchUsers(@Param('teamId') teamId: string, @Query('q') query: string) {
    return this.commentService.searchUsersForMentions(teamId, query);
  }
}
