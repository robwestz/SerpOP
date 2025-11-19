/**
 * User Admin Panel Component
 * Comprehensive user management interface
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  Filter,
  MoreVertical,
  UserPlus,
  Download,
  Upload,
  RefreshCw,
  Eye,
  UserCog,
  Ban,
  CheckCircle,
  Trash2,
  Key,
  LogIn,
  Mail,
  Calendar,
  Users,
  UserCheck,
  UserX,
  UserMinus,
} from 'lucide-react';
import { useAdminUsers, useUserStats } from '../../hooks/use-admin-users';
import {
  useSuspendUser,
  useActivateUser,
  useDeleteUser,
  useResetUserPassword,
  useImpersonateUser,
  useBulkUserOperation,
} from '../../hooks/use-admin-users';
import {
  useAdminFilters,
  usePagination,
  useSearchDebounce,
  useAdminActions,
  useExportData,
} from '../../hooks/use-admin-actions';
import { UserRole, UserStatus, AdminUser } from '../../../types';
import { formatDistanceToNow } from 'date-fns';
import { UserDetailsModal } from './UserDetailsModal';
import { CreateUserModal } from './CreateUserModal';

export function UserAdminPanel() {
  // State
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [userDetailsId, setUserDetailsId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Filters and pagination
  const { filters, updateFilter, resetFilters } = useAdminFilters({
    role: undefined,
    status: undefined,
    sortBy: 'createdAt' as const,
    sortOrder: 'desc' as const,
  });

  const { page, limit, goToPage, changeLimit } = usePagination(1, 20);
  const { searchTerm, debouncedTerm, updateSearch } = useSearchDebounce();

  // Build complete filters
  const completeFilters = useMemo(
    () => ({
      ...filters,
      search: debouncedTerm,
      page,
      limit,
    }),
    [filters, debouncedTerm, page, limit]
  );

  // Queries
  const { data: usersData, isLoading, refetch } = useAdminUsers(completeFilters);
  const { data: stats } = useUserStats();

  // Mutations
  const suspendUser = useSuspendUser();
  const activateUser = useActivateUser();
  const deleteUser = useDeleteUser();
  const resetPassword = useResetUserPassword();
  const impersonateUser = useImpersonateUser();
  const bulkOperation = useBulkUserOperation();

  // Actions
  const { openConfirmDialog, closeConfirmDialog, isConfirmDialogOpen, confirmAction, handleConfirm } =
    useAdminActions();
  const { exportData, isExporting } = useExportData();

  // Handlers
  const handleSelectUser = (userId: string, checked: boolean) => {
    setSelectedUsers((prev) => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(userId);
      } else {
        newSet.delete(userId);
      }
      return newSet;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && usersData?.data) {
      setSelectedUsers(new Set(usersData.data.map((u) => u.id)));
    } else {
      setSelectedUsers(new Set());
    }
  };

  const handleSuspendUser = (user: AdminUser) => {
    openConfirmDialog(
      'Suspend User',
      `Are you sure you want to suspend ${user.name}? They will not be able to access the platform.`,
      () => suspendUser.mutate({ userId: user.id }),
      'destructive'
    );
  };

  const handleActivateUser = (user: AdminUser) => {
    activateUser.mutate(user.id);
  };

  const handleDeleteUser = (user: AdminUser) => {
    openConfirmDialog(
      'Delete User',
      `Are you sure you want to delete ${user.name}? This action cannot be undone.`,
      () => deleteUser.mutate(user.id),
      'destructive'
    );
  };

  const handleResetPassword = (user: AdminUser) => {
    openConfirmDialog(
      'Reset Password',
      `Reset password for ${user.name}? A temporary password will be generated and sent via email.`,
      () => resetPassword.mutate({ userId: user.id, sendEmail: true })
    );
  };

  const handleImpersonate = (user: AdminUser) => {
    openConfirmDialog(
      'Impersonate User',
      `You are about to impersonate ${user.name}. Continue?`,
      () => impersonateUser.mutate(user.id)
    );
  };

  const handleBulkAction = (action: 'suspend' | 'activate' | 'delete') => {
    const userIds = Array.from(selectedUsers);
    if (userIds.length === 0) {
      return;
    }

    const actionLabels = {
      suspend: 'suspend',
      activate: 'activate',
      delete: 'delete',
    };

    openConfirmDialog(
      `Bulk ${actionLabels[action]}`,
      `Are you sure you want to ${actionLabels[action]} ${userIds.length} users?`,
      () => {
        bulkOperation.mutate({ operation: action, userIds });
        setSelectedUsers(new Set());
      },
      action === 'delete' ? 'destructive' : 'default'
    );
  };

  const handleExport = () => {
    exportData('users', completeFilters, 'csv');
  };

  // Render helpers
  const getRoleBadgeVariant = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN:
        return 'destructive';
      case UserRole.ADMIN:
        return 'default';
      case UserRole.TENANT_ADMIN:
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getStatusBadgeVariant = (status: UserStatus) => {
    switch (status) {
      case UserStatus.ACTIVE:
        return 'default';
      case UserStatus.SUSPENDED:
        return 'destructive';
      case UserStatus.PENDING:
        return 'secondary';
      default:
        return 'outline';
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                +{stats.newThisMonth} this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <UserCheck className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.active.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                {((stats.active / stats.total) * 100).toFixed(1)}% of total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Suspended</CardTitle>
              <UserX className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.suspended.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                {((stats.suspended / stats.total) * 100).toFixed(1)}% of total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <UserMinus className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pending.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Awaiting verification</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Actions Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Search */}
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search users by name or email..."
                  value={searchTerm}
                  onChange={(e) => updateSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2">
              <Select
                value={filters.role || 'all'}
                onValueChange={(value) =>
                  updateFilter('role', value === 'all' ? undefined : value)
                }
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value={UserRole.SUPER_ADMIN}>Super Admin</SelectItem>
                  <SelectItem value={UserRole.ADMIN}>Admin</SelectItem>
                  <SelectItem value={UserRole.TENANT_ADMIN}>Tenant Admin</SelectItem>
                  <SelectItem value={UserRole.TENANT_USER}>Tenant User</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filters.status || 'all'}
                onValueChange={(value) =>
                  updateFilter('status', value === 'all' ? undefined : value)
                }
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value={UserStatus.ACTIVE}>Active</SelectItem>
                  <SelectItem value={UserStatus.SUSPENDED}>Suspended</SelectItem>
                  <SelectItem value={UserStatus.PENDING}>Pending</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" size="icon" onClick={() => resetFilters()}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add User
              </Button>

              <Button variant="outline" onClick={handleExport} disabled={isExporting}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedUsers.size > 0 && (
            <div className="mt-4 flex items-center gap-2 p-3 bg-muted rounded-md">
              <span className="text-sm font-medium">
                {selectedUsers.size} user(s) selected
              </span>
              <div className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('activate')}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Activate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('suspend')}
              >
                <Ban className="h-4 w-4 mr-2" />
                Suspend
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleBulkAction('delete')}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="pt-6">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        usersData?.data.length > 0 &&
                        selectedUsers.size === usersData?.data.length
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Loading users...
                    </TableCell>
                  </TableRow>
                ) : usersData?.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  usersData?.data.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedUsers.has(user.id)}
                          onCheckedChange={(checked) =>
                            handleSelectUser(user.id, checked as boolean)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{user.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {user.email}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRoleBadgeVariant(user.role)}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(user.status)}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{user.tenant?.name || '-'}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {user.lastLoginAt
                            ? formatDistanceToNow(new Date(user.lastLoginAt), {
                                addSuffix: true,
                              })
                            : 'Never'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(user.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setUserDetailsId(user.id)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            {user.status === UserStatus.ACTIVE ? (
                              <DropdownMenuItem onClick={() => handleSuspendUser(user)}>
                                <Ban className="h-4 w-4 mr-2" />
                                Suspend
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => handleActivateUser(user)}>
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Activate
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => handleResetPassword(user)}>
                              <Key className="h-4 w-4 mr-2" />
                              Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleImpersonate(user)}>
                              <LogIn className="h-4 w-4 mr-2" />
                              Impersonate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDeleteUser(user)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {usersData && usersData.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {(page - 1) * limit + 1} to{' '}
                {Math.min(page * limit, usersData.pagination.total)} of{' '}
                {usersData.pagination.total} users
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page - 1)}
                  disabled={!usersData.pagination.hasPrevPage}
                >
                  Previous
                </Button>
                <div className="text-sm">
                  Page {page} of {usersData.pagination.totalPages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page + 1)}
                  disabled={!usersData.pagination.hasNextPage}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      {userDetailsId && (
        <UserDetailsModal
          userId={userDetailsId}
          open={!!userDetailsId}
          onClose={() => setUserDetailsId(null)}
        />
      )}

      <CreateUserModal
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      {/* Confirmation Dialog */}
      <Dialog open={isConfirmDialogOpen} onOpenChange={closeConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmAction?.title}</DialogTitle>
            <DialogDescription>{confirmAction?.message}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={closeConfirmDialog}>
              Cancel
            </Button>
            <Button
              variant={confirmAction?.variant === 'destructive' ? 'destructive' : 'default'}
              onClick={handleConfirm}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
