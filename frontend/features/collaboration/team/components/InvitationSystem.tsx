/**
 * InvitationSystem Component
 * Comprehensive invitation management with modal, list, and actions
 * LOC Target: 500
 */

'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  useTeamInvitations,
  useCreateInvitation,
  useBulkCreateInvitations,
  useResendInvitation,
  useRevokeInvitation,
  useInvitationLink,
  useCopyInvitationLink,
  useInvitationExpirationStatus,
} from '../hooks/use-team-invitations';
import type {
  TeamInvitation,
  TeamRole,
  InvitationStatus,
  CreateInvitationRequest,
} from '../types';

// ============================================================================
// TYPES
// ============================================================================

interface InvitationSystemProps {
  teamId: string;
  currentUserRole: TeamRole;
  isOpen?: boolean;
  onClose?: () => void;
}

interface InvitationFormData {
  email: string;
  role: TeamRole;
  message?: string;
}

// ============================================================================
// INVITATION MODAL COMPONENT
// ============================================================================

const InvitationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (invitations: CreateInvitationRequest[]) => void;
  isLoading: boolean;
}> = ({ isOpen, onClose, onSubmit, isLoading }) => {
  const [invitations, setInvitations] = useState<InvitationFormData[]>([
    { email: '', role: TeamRole.MEMBER },
  ]);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<number, string>>({});

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleAddInvitation = () => {
    setInvitations([...invitations, { email: '', role: TeamRole.MEMBER }]);
  };

  const handleRemoveInvitation = (index: number) => {
    setInvitations(invitations.filter((_, i) => i !== index));
  };

  const handleInvitationChange = (
    index: number,
    field: keyof InvitationFormData,
    value: string
  ) => {
    const updated = [...invitations];
    updated[index] = { ...updated[index], [field]: value };
    setInvitations(updated);

    // Clear error for this field
    if (errors[index]) {
      setErrors({ ...errors, [index]: '' });
    }
  };

  const handleSubmit = () => {
    // Validate all emails
    const newErrors: Record<number, string> = {};
    invitations.forEach((inv, index) => {
      if (!inv.email) {
        newErrors[index] = 'Email is required';
      } else if (!validateEmail(inv.email)) {
        newErrors[index] = 'Invalid email format';
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Submit invitations
    const requests: CreateInvitationRequest[] = invitations.map((inv) => ({
      email: inv.email,
      role: inv.role,
      message: message || undefined,
    }));

    onSubmit(requests);
  };

  const handleClose = () => {
    setInvitations([{ email: '', role: TeamRole.MEMBER }]);
    setMessage('');
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              Invite Team Members
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
          {/* Invitations List */}
          <div className="space-y-4">
            {invitations.map((invitation, index) => (
              <div key={index} className="flex items-start gap-2">
                <div className="flex-1">
                  <input
                    type="email"
                    placeholder="Email address"
                    value={invitation.email}
                    onChange={(e) =>
                      handleInvitationChange(index, 'email', e.target.value)
                    }
                    className={`
                      w-full px-4 py-2 border rounded
                      ${errors[index] ? 'border-red-500' : 'border-gray-300'}
                    `}
                  />
                  {errors[index] && (
                    <p className="text-sm text-red-600 mt-1">{errors[index]}</p>
                  )}
                </div>
                <select
                  value={invitation.role}
                  onChange={(e) =>
                    handleInvitationChange(index, 'role', e.target.value)
                  }
                  className="px-4 py-2 border rounded"
                >
                  <option value={TeamRole.VIEWER}>Viewer</option>
                  <option value={TeamRole.MEMBER}>Member</option>
                  <option value={TeamRole.ADMIN}>Admin</option>
                </select>
                {invitations.length > 1 && (
                  <button
                    onClick={() => handleRemoveInvitation(index)}
                    className="px-3 py-2 text-red-600 hover:bg-red-50 rounded"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add More Button */}
          <button
            onClick={handleAddInvitation}
            className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            + Add another invitation
          </button>

          {/* Optional Message */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Personal Message (Optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a personal message to your invitation..."
              rows={3}
              className="w-full px-4 py-2 border rounded"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              {invitations.length} invitation(s) to send
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleClose}
                className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Sending...' : 'Send Invitations'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// INVITATION ITEM COMPONENT
// ============================================================================

const InvitationItem: React.FC<{
  invitation: TeamInvitation;
  teamId: string;
  onResend: (id: string) => void;
  onRevoke: (id: string) => void;
  onCopyLink: (id: string) => void;
}> = ({ invitation, teamId, onResend, onRevoke, onCopyLink }) => {
  const getExpirationStatus = useInvitationExpirationStatus(invitation);
  const { data: invitationLink } = useInvitationLink(teamId, invitation.id);

  const status = getExpirationStatus();

  const getStatusBadge = () => {
    const badges: Record<InvitationStatus, { color: string; text: string }> = {
      pending: { color: 'yellow', text: 'Pending' },
      accepted: { color: 'green', text: 'Accepted' },
      declined: { color: 'red', text: 'Declined' },
      expired: { color: 'gray', text: 'Expired' },
      revoked: { color: 'gray', text: 'Revoked' },
    };

    const badge = badges[invitation.status];
    return (
      <span
        className={`
          inline-flex px-2 py-1 text-xs font-semibold rounded-full
          bg-${badge.color}-100 text-${badge.color}-800
        `}
      >
        {badge.text}
      </span>
    );
  };

  const canResend =
    invitation.status === InvitationStatus.PENDING ||
    invitation.status === InvitationStatus.EXPIRED;
  const canRevoke = invitation.status === InvitationStatus.PENDING;

  return (
    <div className="flex items-center justify-between p-4 border rounded hover:bg-gray-50">
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
            <span className="text-gray-600 font-medium">
              {invitation.email.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <div className="font-medium text-gray-900">{invitation.email}</div>
            <div className="text-sm text-gray-500">
              Invited by {invitation.invitedByName} on{' '}
              {new Date(invitation.invitedAt).toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-sm font-medium text-gray-900">
            {invitation.role}
          </div>
          <div className="text-xs text-gray-500">{status.message}</div>
        </div>

        {getStatusBadge()}

        <div className="flex items-center gap-2">
          {canResend && (
            <button
              onClick={() => onResend(invitation.id)}
              className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded"
            >
              Resend
            </button>
          )}
          {canRevoke && (
            <button
              onClick={() => onRevoke(invitation.id)}
              className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
            >
              Revoke
            </button>
          )}
          {invitation.status === InvitationStatus.PENDING && invitationLink && (
            <button
              onClick={() => onCopyLink(invitation.id)}
              className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-50 rounded"
              title="Copy invitation link"
            >
              Copy Link
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const InvitationSystem: React.FC<InvitationSystemProps> = ({
  teamId,
  currentUserRole,
  isOpen = false,
  onClose,
}) => {
  const [modalOpen, setModalOpen] = useState(isOpen);
  const [filterStatus, setFilterStatus] = useState<InvitationStatus[]>([]);

  // Queries and mutations
  const { data: invitationsData, isLoading } = useTeamInvitations(teamId, {
    status: filterStatus.length > 0 ? filterStatus : undefined,
  });

  const createInvitationMutation = useCreateInvitation(teamId);
  const bulkCreateMutation = useBulkCreateInvitations(teamId);
  const resendMutation = useResendInvitation(teamId);
  const revokeMutation = useRevokeInvitation(teamId);
  const copyLink = useCopyInvitationLink();

  const invitations = useMemo(
    () => invitationsData?.invitations || [],
    [invitationsData]
  );

  const stats = useMemo(() => {
    return {
      total: invitations.length,
      pending: invitations.filter((i) => i.status === InvitationStatus.PENDING)
        .length,
      accepted: invitations.filter((i) => i.status === InvitationStatus.ACCEPTED)
        .length,
      expired: invitations.filter((i) => i.status === InvitationStatus.EXPIRED)
        .length,
      revoked: invitations.filter((i) => i.status === InvitationStatus.REVOKED)
        .length,
    };
  }, [invitations]);

  // Handlers
  const handleCreateInvitations = useCallback(
    async (requests: CreateInvitationRequest[]) => {
      try {
        if (requests.length === 1) {
          await createInvitationMutation.mutateAsync(requests[0]);
        } else {
          await bulkCreateMutation.mutateAsync(requests);
        }
        setModalOpen(false);
      } catch (error) {
        console.error('Failed to create invitations:', error);
      }
    },
    [createInvitationMutation, bulkCreateMutation]
  );

  const handleResend = useCallback(
    async (invitationId: string) => {
      try {
        await resendMutation.mutateAsync({ invitationId });
      } catch (error) {
        console.error('Failed to resend invitation:', error);
      }
    },
    [resendMutation]
  );

  const handleRevoke = useCallback(
    async (invitationId: string) => {
      if (!confirm('Are you sure you want to revoke this invitation?')) {
        return;
      }

      try {
        await revokeMutation.mutateAsync({ invitationId });
      } catch (error) {
        console.error('Failed to revoke invitation:', error);
      }
    },
    [revokeMutation]
  );

  const handleCopyLink = useCallback(
    async (invitationId: string) => {
      const invitation = invitations.find((i) => i.id === invitationId);
      if (!invitation) return;

      const link = `${window.location.origin}/invitations/${invitation.token}`;
      const success = await copyLink(link);

      if (success) {
        alert('Invitation link copied to clipboard!');
      } else {
        alert('Failed to copy link');
      }
    },
    [invitations, copyLink]
  );

  const handleFilterChange = useCallback((status: InvitationStatus) => {
    setFilterStatus((prev) => {
      if (prev.includes(status)) {
        return prev.filter((s) => s !== status);
      }
      return [...prev, status];
    });
  }, []);

  // Render
  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Team Invitations
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {stats.pending} pending invitations
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Invite Members
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-5 gap-4 mt-4">
          <div className="p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
            <div className="text-sm text-gray-600">Total</div>
          </div>
          <div className="p-3 bg-yellow-50 rounded">
            <div className="text-2xl font-bold text-yellow-800">
              {stats.pending}
            </div>
            <div className="text-sm text-yellow-600">Pending</div>
          </div>
          <div className="p-3 bg-green-50 rounded">
            <div className="text-2xl font-bold text-green-800">
              {stats.accepted}
            </div>
            <div className="text-sm text-green-600">Accepted</div>
          </div>
          <div className="p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-800">{stats.expired}</div>
            <div className="text-sm text-gray-600">Expired</div>
          </div>
          <div className="p-3 bg-red-50 rounded">
            <div className="text-2xl font-bold text-red-800">{stats.revoked}</div>
            <div className="text-sm text-red-600">Revoked</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 border-b bg-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">Filter:</span>
          {Object.values(InvitationStatus).map((status) => (
            <button
              key={status}
              onClick={() => handleFilterChange(status)}
              className={`
                px-3 py-1 text-sm rounded
                ${
                  filterStatus.includes(status)
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border hover:bg-gray-50'
                }
              `}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Invitations List */}
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : invitations.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No invitations found</p>
            <button
              onClick={() => setModalOpen(true)}
              className="mt-4 text-blue-600 hover:text-blue-800"
            >
              Send your first invitation
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {invitations.map((invitation) => (
              <InvitationItem
                key={invitation.id}
                invitation={invitation}
                teamId={teamId}
                onResend={handleResend}
                onRevoke={handleRevoke}
                onCopyLink={handleCopyLink}
              />
            ))}
          </div>
        )}
      </div>

      {/* Invitation Modal */}
      <InvitationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateInvitations}
        isLoading={
          createInvitationMutation.isPending || bulkCreateMutation.isPending
        }
      />
    </div>
  );
};

export default InvitationSystem;
