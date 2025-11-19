/**
 * Feature Flag Manager Component
 * Comprehensive feature flag management interface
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
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Plus,
  RefreshCw,
  Eye,
  Edit,
  Trash2,
  Flag,
  TrendingUp,
  Users,
  Target,
  Percent,
} from 'lucide-react';
import {
  useFeatureFlags,
  useToggleFeatureFlag,
  useDeleteFeatureFlag,
} from '../../hooks/use-feature-flags';
import {
  useAdminFilters,
  useSearchDebounce,
  useAdminActions,
} from '../../../user-management/hooks/use-admin-actions';
import { FeatureFlag, FlagType, RolloutType } from '../../../types';
import { formatDistanceToNow } from 'date-fns';
import { FlagDetailsModal } from './FlagDetailsModal';
import { CreateFlagModal } from './CreateFlagModal';
import { EditFlagModal } from './EditFlagModal';

export function FeatureFlagManager() {
  // State
  const [flagDetailsId, setFlagDetailsId] = useState<string | null>(null);
  const [editFlag, setEditFlag] = useState<FeatureFlag | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Filters
  const { filters, updateFilter, resetFilters } = useAdminFilters({
    enabled: undefined,
    type: undefined,
    sortBy: 'createdAt' as const,
    sortOrder: 'desc' as const,
  });

  const { searchTerm, debouncedTerm, updateSearch } = useSearchDebounce();

  // Build complete filters
  const completeFilters = useMemo(
    () => ({
      ...filters,
      search: debouncedTerm,
    }),
    [filters, debouncedTerm]
  );

  // Queries
  const { data: flags, isLoading, refetch } = useFeatureFlags(completeFilters);

  // Mutations
  const toggleFlag = useToggleFeatureFlag();
  const deleteFlag = useDeleteFeatureFlag();

  // Actions
  const { openConfirmDialog, closeConfirmDialog, isConfirmDialogOpen, confirmAction, handleConfirm } =
    useAdminActions();

  // Handlers
  const handleToggle = (flag: FeatureFlag) => {
    toggleFlag.mutate({ flagId: flag.id, enabled: !flag.enabled });
  };

  const handleDeleteFlag = (flag: FeatureFlag) => {
    openConfirmDialog(
      'Delete Feature Flag',
      `Are you sure you want to delete "${flag.name}"? This action cannot be undone.`,
      () => deleteFlag.mutate(flag.id),
      'destructive'
    );
  };

  // Render helpers
  const getTypeBadgeVariant = (type: FlagType) => {
    switch (type) {
      case FlagType.BOOLEAN:
        return 'default';
      case FlagType.STRING:
        return 'secondary';
      case FlagType.NUMBER:
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getRolloutIcon = (type: RolloutType) => {
    switch (type) {
      case RolloutType.ALL:
        return <Users className="h-4 w-4" />;
      case RolloutType.PERCENTAGE:
        return <Percent className="h-4 w-4" />;
      case RolloutType.USER_IDS:
      case RolloutType.TENANT_IDS:
        return <Target className="h-4 w-4" />;
      case RolloutType.GRADUAL:
        return <TrendingUp className="h-4 w-4" />;
      default:
        return <Flag className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Feature Flags</h2>
          <p className="text-muted-foreground">
            Manage feature rollouts and A/B tests
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Flag
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {flags && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Flags</CardTitle>
              <Flag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{flags.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Enabled</CardTitle>
              <Flag className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {flags.filter((f) => f.enabled).length}
              </div>
              <p className="text-xs text-muted-foreground">
                {((flags.filter((f) => f.enabled).length / flags.length) * 100).toFixed(
                  1
                )}
                % of total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Disabled</CardTitle>
              <Flag className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {flags.filter((f) => !f.enabled).length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Gradual Rollouts</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {
                  flags.filter((f) => f.rolloutStrategy.type === RolloutType.GRADUAL)
                    .length
                }
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search flags..."
                value={searchTerm}
                onChange={(e) => updateSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Flags Table */}
      <Card>
        <CardContent className="pt-6">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flag</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Enabled</TableHead>
                  <TableHead>Rollout</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      Loading flags...
                    </TableCell>
                  </TableRow>
                ) : !flags || flags.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      No feature flags found
                    </TableCell>
                  </TableRow>
                ) : (
                  flags.map((flag) => (
                    <TableRow key={flag.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{flag.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {flag.key}
                          </span>
                          {flag.description && (
                            <span className="text-xs text-muted-foreground mt-1">
                              {flag.description}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getTypeBadgeVariant(flag.type)}>
                          {flag.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={flag.enabled}
                          onCheckedChange={() => handleToggle(flag)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getRolloutIcon(flag.rolloutStrategy.type)}
                          <span className="text-sm">
                            {flag.rolloutStrategy.type}
                          </span>
                          {flag.rolloutStrategy.percentage !== undefined && (
                            <Badge variant="outline">
                              {flag.rolloutStrategy.percentage}%
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {flag.tags.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {flag.tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{flag.tags.length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(flag.updatedAt), {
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
                              onClick={() => setFlagDetailsId(flag.id)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditFlag(flag)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDeleteFlag(flag)}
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
        </CardContent>
      </Card>

      {/* Modals */}
      {flagDetailsId && (
        <FlagDetailsModal
          flagId={flagDetailsId}
          open={!!flagDetailsId}
          onClose={() => setFlagDetailsId(null)}
        />
      )}

      {editFlag && (
        <EditFlagModal
          flag={editFlag}
          open={!!editFlag}
          onClose={() => setEditFlag(null)}
        />
      )}

      <CreateFlagModal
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
