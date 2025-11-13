/**
 * Comments & Annotations Types
 * Type definitions for threaded comments and mentions
 */

export enum CommentType {
  COMMENT = 'comment',
  REPLY = 'reply',
  ANNOTATION = 'annotation',
}

export enum ReactionType {
  LIKE = 'like',
  LOVE = 'love',
  LAUGH = 'laugh',
  IDEA = 'idea',
  CONFUSED = 'confused',
}

export interface Comment {
  id: string;
  threadId: string;
  parentId?: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  mentions: string[];
  reactions: Reaction[];
  attachments: Attachment[];
  isEdited: boolean;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface Reaction {
  id: string;
  type: ReactionType;
  userId: string;
  userName: string;
  createdAt: Date;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface CommentThread {
  id: string;
  resourceType: string;
  resourceId: string;
  title?: string;
  comments: Comment[];
  replyCount: number;
  participantCount: number;
  lastActivity: Date;
  isResolved: boolean;
  createdAt: Date;
}

export interface Mention {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  start: number;
  length: number;
}

export interface CreateCommentRequest {
  threadId?: string;
  parentId?: string;
  content: string;
  mentions?: string[];
  attachments?: File[];
}

export interface UpdateCommentRequest {
  commentId: string;
  content: string;
  mentions?: string[];
}

export interface DeleteCommentRequest {
  commentId: string;
  reason?: string;
}

export interface AddReactionRequest {
  commentId: string;
  type: ReactionType;
}

export interface CommentsResponse {
  comments: Comment[];
  total: number;
}

export interface CommentThreadsResponse {
  threads: CommentThread[];
  total: number;
}

export default {
  CommentType,
  ReactionType,
};
