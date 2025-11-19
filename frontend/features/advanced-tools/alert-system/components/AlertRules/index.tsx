/**
 * AlertRules Component
 * Manage active alert rules with statistics and quick actions
 */

'use client'

import React, { useState } from 'react'
import {
  Bell,
  Plus,
  Edit,
  Trash2,
  Copy,
  Power,
  MoreVertical,
  TrendingUp,
  Clock,
  Activity,
  Filter,
} from 'lucide-react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  useAlertRules,
  useToggleAlertRule,
  useDeleteAlertRule,
  useDuplicateAlertRule,
  getEnabledRules,
  groupRulesByCategory,
} from '../../hooks/use-alert-rules'
import { AlertRule, AlertCategory, AlertSeverity } from '../../types'

// ============================================================================
// Alert Rule Card Component
// ============================================================================

interface AlertRuleCardProps {
  rule: AlertRule
  onEdit: (rule: AlertRule) => void
  onDelete: (ruleId: string) => void
  onDuplicate: (ruleId: string) => void
  onToggle: (ruleId: string, enabled: boolean) => void
}

const AlertRuleCard: React.FC<AlertRuleCardProps> = ({
  rule,
  onEdit,
  onDelete,
  onDuplicate,
  onToggle,
}) => {
  const getSeverityColor = (severity: AlertSeverity): string => {
    const colors = {
      [AlertSeverity.CRITICAL]: 'bg-red-100 text-red-800 border-red-200',
      [AlertSeverity.HIGH]: 'bg-orange-100 text-orange-800 border-orange-200',
      [AlertSeverity.MEDIUM]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      [AlertSeverity.LOW]: 'bg-blue-100 text-blue-800 border-blue-200',
    }
    return colors[severity]
  }

  const getCategoryIcon = (category: AlertCategory) => {
    // Simple mapping, you can expand this
    return <Bell className="w-4 h-4" />
  }

  return (
    <Card className={cn('transition-all', !rule.enabled && 'opacity-60')}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              {getCategoryIcon(rule.category)}
              <CardTitle className="text-lg">{rule.name}</CardTitle>
            </div>
            {rule.description && (
              <CardDescription className="line-clamp-2">
                {rule.description}
              </CardDescription>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onEdit(rule)}>
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDuplicate(rule.id)}>
                <Copy className="w-4 h-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(rule.id)}
                className="text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Severity & Category */}
        <div className="flex flex-wrap gap-2">
          <Badge className={getSeverityColor(rule.severity)}>
            {rule.severity}
          </Badge>
          <Badge variant="outline">{rule.category.replace('_', ' ')}</Badge>
          <Badge variant="secondary">{rule.frequency.replace('_', ' ')}</Badge>
        </div>

        {/* Notification Channels */}
        <div>
          <p className="text-sm text-muted-foreground mb-2">Notification Channels</p>
          <div className="flex flex-wrap gap-2">
            {rule.notificationChannels.map((channel) => (
              <Badge key={channel} variant="outline" className="text-xs">
                {channel}
              </Badge>
            ))}
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-2xl font-bold">
              <Activity className="w-5 h-5 text-muted-foreground" />
              {rule.triggerCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Triggered</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-2xl font-bold">
              <Clock className="w-5 h-5 text-muted-foreground" />
              {rule.lastTriggered ? format(new Date(rule.lastTriggered), 'd') : '-'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Days Ago</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-2xl font-bold">
              <TrendingUp className="w-5 h-5 text-muted-foreground" />
              -
            </div>
            <p className="text-xs text-muted-foreground mt-1">Avg. Time</p>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between pt-4 border-t">
        <div className="flex items-center gap-2">
          <Switch
            checked={rule.enabled}
            onCheckedChange={(checked) => onToggle(rule.id, checked)}
          />
          <span className="text-sm font-medium">
            {rule.enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => onEdit(rule)}>
          <Edit className="w-4 h-4 mr-2" />
          Edit Rule
        </Button>
      </CardFooter>
    </Card>
  )
}

// ============================================================================
// AlertRules Component
// ============================================================================

interface AlertRulesProps {
  onCreateNew?: () => void
  onEditRule?: (rule: AlertRule) => void
}

export const AlertRules: React.FC<AlertRulesProps> = ({
  onCreateNew,
  onEditRule,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<AlertCategory | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [ruleToDelete, setRuleToDelete] = useState<string | null>(null)

  const { data: rulesData, isLoading } = useAlertRules()
  const toggleMutation = useToggleAlertRule()
  const deleteMutation = useDeleteAlertRule()
  const duplicateMutation = useDuplicateAlertRule()

  const rules = rulesData?.rules || []

  // Filter rules
  const filteredRules = React.useMemo(() => {
    let filtered = [...rules]

    // Category filter
    if (categoryFilter !== 'ALL') {
      filtered = filtered.filter((rule) => rule.category === categoryFilter)
    }

    // Status filter
    if (statusFilter === 'enabled') {
      filtered = filtered.filter((rule) => rule.enabled)
    } else if (statusFilter === 'disabled') {
      filtered = filtered.filter((rule) => !rule.enabled)
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (rule) =>
          rule.name.toLowerCase().includes(query) ||
          rule.description?.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [rules, categoryFilter, statusFilter, searchQuery])

  // Group by category
  const groupedRules = groupRulesByCategory(filteredRules)

  // Statistics
  const stats = React.useMemo(() => {
    const enabledRules = getEnabledRules(rules)
    const totalTriggered = rules.reduce((sum, rule) => sum + rule.triggerCount, 0)

    return {
      total: rules.length,
      enabled: enabledRules.length,
      disabled: rules.length - enabledRules.length,
      totalTriggered,
    }
  }, [rules])

  // Handlers
  const handleToggle = (ruleId: string, enabled: boolean) => {
    toggleMutation.mutate({ ruleId, enabled })
  }

  const handleDelete = (ruleId: string) => {
    setRuleToDelete(ruleId)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = () => {
    if (ruleToDelete) {
      deleteMutation.mutate(ruleToDelete, {
        onSuccess: () => {
          setDeleteDialogOpen(false)
          setRuleToDelete(null)
        },
      })
    }
  }

  const handleDuplicate = (ruleId: string) => {
    duplicateMutation.mutate(ruleId)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-96" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Rules</CardDescription>
            <CardTitle className="text-3xl">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Enabled</CardDescription>
            <CardTitle className="text-3xl text-green-600">
              {stats.enabled}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Disabled</CardDescription>
            <CardTitle className="text-3xl text-gray-600">
              {stats.disabled}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Triggered</CardDescription>
            <CardTitle className="text-3xl">{stats.totalTriggered}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters & Actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Alert Rules</CardTitle>
              <CardDescription>
                Manage your active alert rules and configurations
              </CardDescription>
            </div>
            <Button onClick={onCreateNew} className="gap-2">
              <Plus className="w-4 h-4" />
              Create Rule
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search rules..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as any)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {Object.values(AlertCategory).map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat.replace('_', ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="enabled">Enabled Only</SelectItem>
                <SelectItem value="disabled">Disabled Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Rules Grid */}
      {filteredRules.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-semibold mb-2">No alert rules found</p>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first alert rule to get started
            </p>
            <Button onClick={onCreateNew} className="gap-2">
              <Plus className="w-4 h-4" />
              Create Alert Rule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredRules.map((rule) => (
            <AlertRuleCard
              key={rule.id}
              rule={rule}
              onEdit={onEditRule || (() => {})}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
              onToggle={handleToggle}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Alert Rule</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this alert rule? This action cannot be
              undone and all associated data will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default AlertRules
