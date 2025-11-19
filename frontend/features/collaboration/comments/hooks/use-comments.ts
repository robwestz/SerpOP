/**
 * Comments Hooks
 * React Query hooks for comment management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getCommentAPIService } from '../services/comment-api.service';
import type {
  CreateCommentRequest,
  UpdateCommentRequest,
  DeleteCommentRequest,
  AddReactionRequest,
} from '../types';

const commentAPI = getCommentAPIService();

export const commentKeys = {
  all: ['comments'] as const,
  threads: (teamId: string, resourceType: string, resourceId: string) =>
    [...commentKeys.all, 'threads', teamId, resourceType, resourceId] as const,
  comments: (teamId: string, threadId: string) =>
    [...commentKeys.all, 'list', teamId, threadId] as const,
};

export const useCommentThreads = (teamId: string, resourceType: string, resourceId: string) => {
  return useQuery({
    queryKey: commentKeys.threads(teamId, resourceType, resourceId),
    queryFn: () => commentAPI.getThreads(teamId, resourceType, resourceId),
    staleTime: 30000,
  });
};

export const useComments = (teamId: string, threadId: string) => {
  return useQuery({
    queryKey: commentKeys.comments(teamId, threadId),
    queryFn: () => commentAPI.getComments(teamId, threadId),
    staleTime: 10000,
  });
};

export const useCreateComment = (teamId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateCommentRequest) =>
      commentAPI.createComment(teamId, request),
    onSuccess: (_, variables) => {
      if (variables.threadId) {
        queryClient.invalidateQueries({
          queryKey: commentKeys.comments(teamId, variables.threadId),
        });
      }
    },
  });
};

export const useUpdateComment = (teamId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: UpdateCommentRequest) =>
      commentAPI.updateComment(teamId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
};

export const useDeleteComment = (teamId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: DeleteCommentRequest) =>
      commentAPI.deleteComment(teamId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
};

export const useAddReaction = (teamId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: AddReactionRequest) =>
      commentAPI.addReaction(teamId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
};

export const useSearchUsers = (teamId: string, query: string) => {
  return useQuery({
    queryKey: ['users', 'search', teamId, query],
    queryFn: () => commentAPI.searchUsers(teamId, query),
    enabled: query.length > 1,
    staleTime: 60000,
  });
};

export default {
  useCommentThreads,
  useComments,
  useCreateComment,
  useUpdateComment,
  useDeleteComment,
  useAddReaction,
  useSearchUsers,
};
