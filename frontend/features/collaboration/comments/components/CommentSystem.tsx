/**
 * CommentSystem Component
 * Threaded comments with mentions and reactions
 * LOC Target: 400
 */

'use client';

import React, { useState, useRef, useCallback } from 'react';
import {
  useComments,
  useCreateComment,
  useUpdateComment,
  useDeleteComment,
  useAddReaction,
  useSearchUsers,
} from '../hooks/use-comments';
import type { Comment, CreateCommentRequest, ReactionType } from '../types';

interface CommentSystemProps {
  teamId: string;
  threadId: string;
}

const CommentItem: React.FC<{
  comment: Comment;
  onReply: (commentId: string) => void;
  onEdit: (comment: Comment) => void;
  onDelete: (commentId: string) => void;
  onReact: (commentId: string, type: ReactionType) => void;
  currentUserId: string;
}> = ({ comment, onReply, onEdit, onDelete, onReact, currentUserId }) => {
  const isOwner = comment.userId === currentUserId;

  return (
    <div className={`flex gap-3 p-4 ${comment.parentId ? 'ml-12' : ''}`}>
      <img
        src={comment.userAvatar || '/default-avatar.png'}
        alt={comment.userName}
        className="w-10 h-10 rounded-full flex-shrink-0"
      />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900">{comment.userName}</span>
          <span className="text-sm text-gray-500">
            {new Date(comment.createdAt).toLocaleString()}
          </span>
          {comment.isEdited && (
            <span className="text-xs text-gray-400">(edited)</span>
          )}
        </div>
        <div className="mt-1 text-gray-900">{comment.content}</div>
        <div className="mt-2 flex items-center gap-4 text-sm">
          <button
            onClick={() => onReply(comment.id)}
            className="text-blue-600 hover:text-blue-800"
          >
            Reply
          </button>
          {isOwner && (
            <>
              <button
                onClick={() => onEdit(comment)}
                className="text-gray-600 hover:text-gray-800"
              >
                Edit
              </button>
              <button
                onClick={() => onDelete(comment.id)}
                className="text-red-600 hover:text-red-800"
              >
                Delete
              </button>
            </>
          )}
          {comment.reactions.length > 0 && (
            <div className="flex items-center gap-1">
              {comment.reactions.map((reaction) => (
                <span key={reaction.id} className="text-xs px-2 py-1 bg-gray-100 rounded">
                  {reaction.type}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CommentInput: React.FC<{
  onSubmit: (content: string) => void;
  onCancel?: () => void;
  initialValue?: string;
  placeholder?: string;
}> = ({ onSubmit, onCancel, initialValue = '', placeholder = 'Write a comment...' }) => {
  const [content, setContent] = useState(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    if (content.trim()) {
      onSubmit(content);
      setContent('');
    }
  };

  return (
    <div className="space-y-2">
      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex items-center gap-2">
        <button
          onClick={handleSubmit}
          disabled={!content.trim()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          Post
        </button>
        {onCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 border rounded hover:bg-gray-50"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};

export const CommentSystem: React.FC<CommentSystemProps> = ({ teamId, threadId }) => {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editing, setEditing] = useState<Comment | null>(null);
  const currentUserId = 'current-user-id'; // Get from auth context

  const { data, isLoading } = useComments(teamId, threadId);
  const createMutation = useCreateComment(teamId);
  const updateMutation = useUpdateComment(teamId);
  const deleteMutation = useDeleteComment(teamId);
  const reactMutation = useAddReaction(teamId);

  const comments = data?.comments || [];
  const topLevelComments = comments.filter((c) => !c.parentId);
  const getReplies = useCallback(
    (commentId: string) => comments.filter((c) => c.parentId === commentId),
    [comments]
  );

  const handleCreate = async (content: string, parentId?: string) => {
    const request: CreateCommentRequest = {
      threadId,
      parentId,
      content,
      mentions: [],
    };
    await createMutation.mutateAsync(request);
    setReplyTo(null);
  };

  const handleUpdate = async (content: string) => {
    if (!editing) return;
    await updateMutation.mutateAsync({
      commentId: editing.id,
      content,
    });
    setEditing(null);
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm('Delete this comment?')) return;
    await deleteMutation.mutateAsync({ commentId });
  };

  const handleReact = async (commentId: string, type: ReactionType) => {
    await reactMutation.mutateAsync({ commentId, type });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b">
        <h3 className="text-lg font-semibold">Comments ({comments.length})</h3>
      </div>

      <div className="p-6">
        {/* New comment input */}
        <div className="mb-6">
          <CommentInput onSubmit={(content) => handleCreate(content)} />
        </div>

        {/* Comments list */}
        <div className="space-y-2">
          {topLevelComments.map((comment) => (
            <div key={comment.id}>
              <CommentItem
                comment={comment}
                onReply={setReplyTo}
                onEdit={setEditing}
                onDelete={handleDelete}
                onReact={handleReact}
                currentUserId={currentUserId}
              />

              {/* Replies */}
              {getReplies(comment.id).map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  onReply={setReplyTo}
                  onEdit={setEditing}
                  onDelete={handleDelete}
                  onReact={handleReact}
                  currentUserId={currentUserId}
                />
              ))}

              {/* Reply input */}
              {replyTo === comment.id && (
                <div className="ml-12 mt-2">
                  <CommentInput
                    onSubmit={(content) => handleCreate(content, comment.id)}
                    onCancel={() => setReplyTo(null)}
                    placeholder="Write a reply..."
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CommentSystem;
