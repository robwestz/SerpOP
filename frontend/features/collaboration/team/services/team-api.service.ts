/**
 * Team Management API Service
 * Handles all team-related API operations
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  TeamMember,
  TeamInvitation,
  TeamStats,
  PermissionMatrix,
  RoleDefinition,
  MemberFilters,
  InvitationFilters,
  CreateInvitationRequest,
  UpdateMemberRoleRequest,
  UpdateMemberPermissionsRequest,
  RemoveMemberRequest,
  BulkOperationRequest,
  AcceptInvitationRequest,
  ResendInvitationRequest,
  RevokeInvitationRequest,
  TeamMembersResponse,
  TeamInvitationsResponse,
  PermissionMatrixResponse,
  TeamStatsResponse,
  Permission,
} from '../types';

// ============================================================================
// API CLIENT CONFIGURATION
// ============================================================================

class TeamAPIService {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    this.client = axios.create({
      baseURL: `${this.baseURL}/api/v1`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for adding auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        return Promise.reject(this.handleError(error));
      }
    );
  }

  /**
   * Get authentication token from storage
   */
  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth-token');
    }
    return null;
  }

  /**
   * Handle API errors
   */
  private handleError(error: AxiosError): Error {
    if (error.response) {
      const message = (error.response.data as any)?.message || 'An error occurred';
      return new Error(message);
    } else if (error.request) {
      return new Error('No response from server');
    }
    return new Error(error.message || 'Unknown error');
  }

  // ============================================================================
  // TEAM MEMBERS
  // ============================================================================

  /**
   * Get all team members with filtering and pagination
   */
  async getTeamMembers(
    teamId: string,
    filters?: MemberFilters
  ): Promise<TeamMembersResponse> {
    const response = await this.client.get<TeamMembersResponse>(
      `/teams/${teamId}/members`,
      { params: filters }
    );
    return response.data;
  }

  /**
   * Get a single team member by ID
   */
  async getTeamMember(teamId: string, memberId: string): Promise<TeamMember> {
    const response = await this.client.get<TeamMember>(
      `/teams/${teamId}/members/${memberId}`
    );
    return response.data;
  }

  /**
   * Update member role
   */
  async updateMemberRole(
    teamId: string,
    request: UpdateMemberRoleRequest
  ): Promise<TeamMember> {
    const response = await this.client.patch<TeamMember>(
      `/teams/${teamId}/members/${request.memberId}/role`,
      { role: request.newRole, reason: request.reason }
    );
    return response.data;
  }

  /**
   * Update member permissions
   */
  async updateMemberPermissions(
    teamId: string,
    request: UpdateMemberPermissionsRequest
  ): Promise<TeamMember> {
    const response = await this.client.patch<TeamMember>(
      `/teams/${teamId}/members/${request.memberId}/permissions`,
      { permissions: request.permissions, reason: request.reason }
    );
    return response.data;
  }

  /**
   * Remove team member
   */
  async removeMember(teamId: string, request: RemoveMemberRequest): Promise<void> {
    await this.client.delete(`/teams/${teamId}/members/${request.memberId}`, {
      data: { reason: request.reason, transferOwnership: request.transferOwnership },
    });
  }

  /**
   * Bulk member operations
   */
  async bulkMemberOperations(
    teamId: string,
    request: BulkOperationRequest
  ): Promise<TeamMember[]> {
    const response = await this.client.post<TeamMember[]>(
      `/teams/${teamId}/members/bulk`,
      request
    );
    return response.data;
  }

  /**
   * Search team members
   */
  async searchMembers(teamId: string, query: string): Promise<TeamMember[]> {
    const response = await this.client.get<TeamMember[]>(
      `/teams/${teamId}/members/search`,
      { params: { q: query } }
    );
    return response.data;
  }

  // ============================================================================
  // TEAM INVITATIONS
  // ============================================================================

  /**
   * Get all team invitations
   */
  async getInvitations(
    teamId: string,
    filters?: InvitationFilters
  ): Promise<TeamInvitationsResponse> {
    const response = await this.client.get<TeamInvitationsResponse>(
      `/teams/${teamId}/invitations`,
      { params: filters }
    );
    return response.data;
  }

  /**
   * Create new invitation
   */
  async createInvitation(
    teamId: string,
    request: CreateInvitationRequest
  ): Promise<TeamInvitation> {
    const response = await this.client.post<TeamInvitation>(
      `/teams/${teamId}/invitations`,
      request
    );
    return response.data;
  }

  /**
   * Create multiple invitations (bulk invite)
   */
  async bulkCreateInvitations(
    teamId: string,
    requests: CreateInvitationRequest[]
  ): Promise<TeamInvitation[]> {
    const response = await this.client.post<TeamInvitation[]>(
      `/teams/${teamId}/invitations/bulk`,
      { invitations: requests }
    );
    return response.data;
  }

  /**
   * Accept invitation
   */
  async acceptInvitation(request: AcceptInvitationRequest): Promise<TeamMember> {
    const response = await this.client.post<TeamMember>(
      `/invitations/accept`,
      request
    );
    return response.data;
  }

  /**
   * Decline invitation
   */
  async declineInvitation(token: string): Promise<void> {
    await this.client.post(`/invitations/decline`, { token });
  }

  /**
   * Resend invitation
   */
  async resendInvitation(
    teamId: string,
    request: ResendInvitationRequest
  ): Promise<TeamInvitation> {
    const response = await this.client.post<TeamInvitation>(
      `/teams/${teamId}/invitations/${request.invitationId}/resend`,
      { expiresIn: request.expiresIn }
    );
    return response.data;
  }

  /**
   * Revoke invitation
   */
  async revokeInvitation(
    teamId: string,
    request: RevokeInvitationRequest
  ): Promise<void> {
    await this.client.post(
      `/teams/${teamId}/invitations/${request.invitationId}/revoke`,
      { reason: request.reason }
    );
  }

  /**
   * Get invitation by token (for public acceptance page)
   */
  async getInvitationByToken(token: string): Promise<TeamInvitation> {
    const response = await this.client.get<TeamInvitation>(
      `/invitations/${token}`
    );
    return response.data;
  }

  // ============================================================================
  // PERMISSIONS
  // ============================================================================

  /**
   * Get permission matrix for team
   */
  async getPermissionMatrix(teamId: string): Promise<PermissionMatrixResponse> {
    const response = await this.client.get<PermissionMatrixResponse>(
      `/teams/${teamId}/permissions/matrix`
    );
    return response.data;
  }

  /**
   * Get role definitions
   */
  async getRoleDefinitions(teamId: string): Promise<RoleDefinition[]> {
    const response = await this.client.get<RoleDefinition[]>(
      `/teams/${teamId}/roles`
    );
    return response.data;
  }

  /**
   * Get all available permissions
   */
  async getAvailablePermissions(teamId: string): Promise<Permission[]> {
    const response = await this.client.get<Permission[]>(
      `/teams/${teamId}/permissions`
    );
    return response.data;
  }

  /**
   * Update role permissions (admin only)
   */
  async updateRolePermissions(
    teamId: string,
    role: string,
    permissions: Permission[]
  ): Promise<RoleDefinition> {
    const response = await this.client.patch<RoleDefinition>(
      `/teams/${teamId}/roles/${role}/permissions`,
      { permissions }
    );
    return response.data;
  }

  /**
   * Check if user has specific permission
   */
  async checkPermission(
    teamId: string,
    memberId: string,
    category: string,
    action: string
  ): Promise<boolean> {
    const response = await this.client.get<{ hasPermission: boolean }>(
      `/teams/${teamId}/members/${memberId}/permissions/check`,
      { params: { category, action } }
    );
    return response.data.hasPermission;
  }

  // ============================================================================
  // TEAM STATISTICS
  // ============================================================================

  /**
   * Get team statistics
   */
  async getTeamStats(teamId: string): Promise<TeamStatsResponse> {
    const response = await this.client.get<TeamStatsResponse>(
      `/teams/${teamId}/stats`
    );
    return response.data;
  }

  /**
   * Get member activity summary
   */
  async getMemberActivity(
    teamId: string,
    memberId: string,
    period?: '24h' | '7d' | '30d'
  ): Promise<any> {
    const response = await this.client.get(
      `/teams/${teamId}/members/${memberId}/activity`,
      { params: { period } }
    );
    return response.data;
  }

  /**
   * Get team activity timeline
   */
  async getTeamActivityTimeline(
    teamId: string,
    limit?: number
  ): Promise<any[]> {
    const response = await this.client.get(
      `/teams/${teamId}/activity/timeline`,
      { params: { limit } }
    );
    return response.data;
  }

  // ============================================================================
  // ADVANCED OPERATIONS
  // ============================================================================

  /**
   * Transfer team ownership
   */
  async transferOwnership(
    teamId: string,
    newOwnerId: string,
    reason?: string
  ): Promise<void> {
    await this.client.post(`/teams/${teamId}/transfer-ownership`, {
      newOwnerId,
      reason,
    });
  }

  /**
   * Export team members to CSV
   */
  async exportMembers(teamId: string): Promise<Blob> {
    const response = await this.client.get(`/teams/${teamId}/members/export`, {
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Import members from CSV
   */
  async importMembers(teamId: string, file: File): Promise<{
    imported: number;
    failed: number;
    errors: string[];
  }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await this.client.post(
      `/teams/${teamId}/members/import`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  }

  /**
   * Get invitation link for sharing
   */
  async getInvitationLink(teamId: string, invitationId: string): Promise<string> {
    const response = await this.client.get<{ link: string }>(
      `/teams/${teamId}/invitations/${invitationId}/link`
    );
    return response.data.link;
  }

  /**
   * Validate invitation token
   */
  async validateInvitationToken(token: string): Promise<boolean> {
    try {
      const response = await this.client.get<{ valid: boolean }>(
        `/invitations/${token}/validate`
      );
      return response.data.valid;
    } catch {
      return false;
    }
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let teamAPIServiceInstance: TeamAPIService;

export const getTeamAPIService = (): TeamAPIService => {
  if (!teamAPIServiceInstance) {
    teamAPIServiceInstance = new TeamAPIService();
  }
  return teamAPIServiceInstance;
};

export default getTeamAPIService();
