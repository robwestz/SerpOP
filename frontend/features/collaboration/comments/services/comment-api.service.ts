/**
 * Comment API Service
 * API client for comments and threads
 */

import axios, { AxiosInstance } from 'axios';
import type {
  Comment,
  CommentThread,
  CreateCommentRequest,
  UpdateCommentRequest,
  DeleteCommentRequest,
  AddReactionRequest,
  CommentsResponse,
  CommentThreadsResponse,
} from '../types';

class CommentAPIService {
  private client: AxiosInstance;

  constructor() {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    this.client = axios.create({
      baseURL: `${baseURL}/api/v1`,
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use((config) => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null;
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });
  }

  async getThreads(teamId: string, resourceType: string, resourceId: string): Promise<CommentThreadsResponse> {
    const response = await this.client.get<CommentThreadsResponse>(
      `/teams/${teamId}/comments/threads`,
      { params: { resourceType, resourceId } }
    );
    return response.data;
  }

  async getComments(teamId: string, threadId: string): Promise<CommentsResponse> {
    const response = await this.client.get<CommentsResponse>(
      `/teams/${teamId}/comments/threads/${threadId}/comments`
    );
    return response.data;
  }

  async createComment(teamId: string, request: CreateCommentRequest): Promise<Comment> {
    const formData = new FormData();
    formData.append('content', request.content);
    if (request.parentId) formData.append('parentId', request.parentId);
    if (request.mentions) formData.append('mentions', JSON.stringify(request.mentions));
    if (request.attachments) {
      request.attachments.forEach((file) => formData.append('attachments', file));
    }

    const response = await this.client.post<Comment>(
      `/teams/${teamId}/comments`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  }

  async updateComment(teamId: string, request: UpdateCommentRequest): Promise<Comment> {
    const response = await this.client.patch<Comment>(
      `/teams/${teamId}/comments/${request.commentId}`,
      { content: request.content, mentions: request.mentions }
    );
    return response.data;
  }

  async deleteComment(teamId: string, request: DeleteCommentRequest): Promise<void> {
    await this.client.delete(`/teams/${teamId}/comments/${request.commentId}`, {
      data: { reason: request.reason },
    });
  }

  async addReaction(teamId: string, request: AddReactionRequest): Promise<Comment> {
    const response = await this.client.post<Comment>(
      `/teams/${teamId}/comments/${request.commentId}/reactions`,
      { type: request.type }
    );
    return response.data;
  }

  async removeReaction(teamId: string, commentId: string, reactionId: string): Promise<void> {
    await this.client.delete(
      `/teams/${teamId}/comments/${commentId}/reactions/${reactionId}`
    );
  }

  async searchUsers(teamId: string, query: string): Promise<Array<{ id: string; name: string; avatar?: string }>> {
    const response = await this.client.get(
      `/teams/${teamId}/members/search`,
      { params: { q: query } }
    );
    return response.data;
  }
}

let instance: CommentAPIService;
export const getCommentAPIService = (): CommentAPIService => {
  if (!instance) instance = new CommentAPIService();
  return instance;
};

export default getCommentAPIService();
