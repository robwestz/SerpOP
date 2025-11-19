/**
 * Tenant Manager Component
 * Comprehensive tenant management interface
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  MoreVertical,
  Building,
  Download,
  RefreshCw,
  Eye,
  Ban,
  CheckCircle,
  Trash2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Package,
} from 'lucide-react';
import { useAdminTenants, useTenantStats } from '../../hooks/use-admin-tenants';
import {
  useSuspendTenant,
  useActivateTenant,
  useDeleteTenant,
  useUpdateTenantPlan,
} from '../../hooks/use-admin-tenants';
import {
  useAdminFilters,
  usePagination,
  useSearchDebounce,
  useAdminActions,
  useExportData,
} from '../../hooks/use-admin-actions';
import { SubscriptionPlan, TenantStatus, Tenant } from '../../../types';
import { formatDistanceToNow } from 'date-fns';
import { TenantDetailsModal } from './TenantDetailsModal';
import { TenantLimitsModal } from './TenantLimitsModal';

export function TenantManager() {
  // State
  const [tenantDetailsId, setTenantDetailsId] = useState<string | null>(null);
  const [limitsModalTenant, setLimitsModalTenant] = useState<Tenant | null>(null);

  // Filters and pagination
  const { filters, updateFilter, resetFilters } = useAdminFilters({
    plan: undefined,
    status: undefined,
    sortBy: 'createdAt' as const,
    sortOrder: 'desc' as const,
  });

  const { page, limit, goToPage } = usePagination(1, 20);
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
  const { data: tenantsData, isLoading } = useAdminTenants(completeFilters);
  const { data: stats } = useTenantStats();

  // Mutations
  const suspendTenant = useSuspendTenant();
  const activateTenant = useActivateTenant();
  const deleteTenant = useDeleteTenant();
  const updateTenantPlan = useUpdateTenantPlan();

  // Actions
  const { openConfirmDialog, closeConfirmDialog, isConfirmDialogOpen, confirmAction, handleConfirm } =
    useAdminActions();
  const { exportData, isExporting } = useExportData();

  // Handlers
  const handleSuspendTenant = (tenant: Tenant) => {
    openConfirmDialog(
      'Suspend Tenant',
      `Are you sure you want to suspend ${tenant.name}? All users in this tenant will lose access.`,
      () => suspendTenant.mutate({ tenantId: tenant.id }),
      'destructive'
    );
  };

  const handleActivateTenant = (tenant: Tenant) => {
    activateTenant.mutate(tenant.id);
  };

  const handleDeleteTenant = (tenant: Tenant) => {
    openConfirmDialog(
      'Delete Tenant',
      `Are you sure you want to delete ${tenant.name}? This will remove all data and users. This action cannot be undone.`,
      () => deleteTenant.mutate(tenant.id),
      'destructive'
    );
  };

  const handleExport = () => {
    exportData('tenants', completeFilters, 'csv');
  };

  // Render helpers
  const getPlanBadgeVariant = (plan: SubscriptionPlan) => {
    switch (plan) {
      case SubscriptionPlan.ENTERPRISE:
        return 'default';
      case SubscriptionPlan.PROFESSIONAL:
        return 'secondary';
      case SubscriptionPlan.STARTER:
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getStatusBadgeVariant = (status: TenantStatus) => {
    switch (status) {
      case TenantStatus.ACTIVE:
        return 'default';
      case TenantStatus.TRIAL:
        return 'secondary';
      case TenantStatus.SUSPENDED:
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tenants</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                {stats.active} active, {stats.trial} trial
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total MRR</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalMrr)}</div>
              <p className="text-xs text-muted-foreground">
                Average: {formatCurrency(stats.averageMrr)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Enterprise</CardTitle>
              <Package className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.byPlan[SubscriptionPlan.ENTERPRISE] || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.byPlan[SubscriptionPlan.PROFESSIONAL] || 0} professional
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Churn Rate</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.churnRate.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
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
                  placeholder="Search tenants..."
                  value={searchTerm}
                  onChange={(e) => updateSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2">
              <Select
                value={filters.plan || 'all'}
                onValueChange={(value) =>
                  updateFilter('plan', value === 'all' ? undefined : value)
                }
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Plans</SelectItem>
                  <SelectItem value={SubscriptionPlan.FREE}>Free</SelectItem>
                  <SelectItem value={SubscriptionPlan.STARTER}>Starter</SelectItem>
                  <SelectItem value={SubscriptionPlan.PROFESSIONAL}>
                    Professional
                  </SelectItem>
                  <SelectItem value={SubscriptionPlan.ENTERPRISE}>
                    Enterprise
                  </SelectItem>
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
                  <SelectItem value={TenantStatus.ACTIVE}>Active</SelectItem>
                  <SelectItem value={TenantStatus.TRIAL}>Trial</SelectItem>
                  <SelectItem value={TenantStatus.SUSPENDED}>Suspended</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" size="icon" onClick={() => resetFilters()}>
                <RefreshCw className="h-4 w-4" />
              </Button>

              <Button variant="outline" onClick={handleExport} disabled={isExporting}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tenants Table */}
      <Card>
        <CardContent className="pt-6">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>MRR</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Loading tenants...
                    </TableCell>
                  </TableRow>
                ) : tenantsData?.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      No tenants found
                    </TableCell>
                  </TableRow>
                ) : (
                  tenantsData?.data.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{tenant.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {tenant.slug}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getPlanBadgeVariant(tenant.plan)}>
                          {tenant.plan}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(tenant.status)}>
                          {tenant.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>
                            {tenant.usage.users} / {tenant.limits.users}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {formatCurrency(tenant.billing.mrr)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>
                            Keywords: {tenant.usage.keywords} / {tenant.limits.keywords}
                          </div>
                          <div className="text-muted-foreground">
                            Projects: {tenant.usage.projects} / {tenant.limits.projects}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(tenant.createdAt), {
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
                              onClick={() => setTenantDetailsId(tenant.id)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setLimitsModalTenant(tenant)}
                            >
                              <Package className="h-4 w-4 mr-2" />
                              Manage Limits
                            </DropdownMenuItem>
                            {tenant.status === TenantStatus.ACTIVE ? (
                              <DropdownMenuItem
                                onClick={() => handleSuspendTenant(tenant)}
                              >
                                <Ban className="h-4 w-4 mr-2" />
                                Suspend
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => handleActivateTenant(tenant)}
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Activate
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDeleteTenant(tenant)}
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
          {tenantsData && tenantsData.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {(page - 1) * limit + 1} to{' '}
                {Math.min(page * limit, tenantsData.pagination.total)} of{' '}
                {tenantsData.pagination.total} tenants
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page - 1)}
                  disabled={!tenantsData.pagination.hasPrevPage}
                >
                  Previous
                </Button>
                <div className="text-sm">
                  Page {page} of {tenantsData.pagination.totalPages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page + 1)}
                  disabled={!tenantsData.pagination.hasNextPage}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      {tenantDetailsId && (
        <TenantDetailsModal
          tenantId={tenantDetailsId}
          open={!!tenantDetailsId}
          onClose={() => setTenantDetailsId(null)}
        />
      )}

      {limitsModalTenant && (
        <TenantLimitsModal
          tenant={limitsModalTenant}
          open={!!limitsModalTenant}
          onClose={() => setLimitsModalTenant(null)}
        />
      )}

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
