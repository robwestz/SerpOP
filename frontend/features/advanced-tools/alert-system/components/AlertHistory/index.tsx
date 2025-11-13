/**
 * AlertHistory Component
 * Comprehensive alert log with filtering, sorting, and bulk operations
 */

'use client'

import React, { useState, useMemo } from 'react'
import {
  Clock,
  Filter,
  Download,
  Check,
  X,
  Bell,
  AlertCircle,
  CheckCircle2,
  BellOff,
  Eye,
  MoreHorizontal,
  Calendar,
  Search,
} from 'lucide-react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import {
  useAlerts,
  useAcknowledgeAlert,
  useResolveAlert,
  useDismissAlert,
  useSnoozeAlert,
  useBulkAlertAction,
  getAlertColor,
  getAlertStatusColor,
} from '../../hooks/use-alerts'
import { useAlertHistory } from '../../hooks/use-alert-history'
import { alertService } from '../../services/alert-api.service'
import {
  Alert,
  AlertStatus,
  AlertSeverity,
  AlertCategory,
  AlertHistory as AlertHistoryType,
} from '../../types'

// ============================================================================
// Alert Details Modal
// ============================================================================

interface AlertDetailsModalProps {
  alert: Alert | null
  open: boolean
  onClose: () => void
}

const AlertDetailsModal: React.FC<AlertDetailsModalProps> = ({
  alert,
  open,
  onClose,
}) => {
  const { data: history } = useAlertHistory(alert?.id || '', {
    enabled: !!alert?.id,
  })

  if (!alert) return null

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className={cn('w-5 h-5', getAlertColor(alert.severity))} />
            {alert.title}
          </DialogTitle>
          <DialogDescription>
            Triggered {format(new Date(alert.triggeredAt), 'PPpp')}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-6 pr-4">
            {/* Alert Info */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge className={cn('mt-1', getAlertStatusColor(alert.status))}>
                  {alert.status}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Severity</p>
                <Badge
                  className="mt-1"
                  variant={
                    alert.severity === AlertSeverity.CRITICAL
                      ? 'destructive'
                      : 'secondary'
                  }
                >
                  {alert.severity}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Rule</p>
                <p className="mt-1 font-medium">{alert.rule.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Category</p>
                <p className="mt-1 font-medium">{alert.rule.category}</p>
              </div>
            </div>

            {/* Message */}
            <div>
              <p className="text-sm text-muted-foreground mb-2">Message</p>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm">{alert.message}</p>
                </CardContent>
              </Card>
            </div>

            {/* Affected Resources */}
            {alert.affectedResources && alert.affectedResources.length > 0 && (
              <div>
                <p className="text-sm text-muted-foreground mb-2">
                  Affected Resources
                </p>
                <div className="space-y-2">
                  {alert.affectedResources.map((resource, index) => (
                    <Card key={index}>
                      <CardContent className="py-3 px-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">{resource.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {resource.type}
                            </p>
                          </div>
                          {resource.value && (
                            <Badge variant="outline">{resource.value}</Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Notifications */}
            {alert.notificationsSent.length > 0 && (
              <div>
                <p className="text-sm text-muted-foreground mb-2">
                  Notifications Sent
                </p>
                <div className="space-y-2">
                  {alert.notificationsSent.map((notification, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{notification.channel}</span>
                      </div>
                      {notification.success ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <X className="w-4 h-4 text-red-600" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* History */}
            {history && history.length > 0 && (
              <div>
                <p className="text-sm text-muted-foreground mb-2">History</p>
                <div className="space-y-2">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 p-3 rounded-lg border"
                    >
                      <Clock className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            {item.action.replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(item.performedAt), 'PPpp')}
                          </span>
                        </div>
                        {item.comment && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {item.comment}
                          </p>
                        )}
                        {item.performedBy && (
                          <p className="text-xs text-muted-foreground mt-1">
                            by {item.performedBy}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// AlertHistory Component
// ============================================================================

interface AlertHistoryProps {
  filters?: {
    status?: AlertStatus[]
    severity?: AlertSeverity[]
    category?: AlertCategory[]
  }
}

export const AlertHistory: React.FC<AlertHistoryProps> = ({ filters }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'ALL'>('ALL')
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'ALL'>('ALL')
  const [timeFilter, setTimeFilter] = useState<'today' | 'yesterday' | 'week' | 'all'>('all')
  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([])
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null)

  const acknowledgeMutation = useAcknowledgeAlert()
  const resolveMutation = useResolveAlert()
  const dismissMutation = useDismissAlert()
  const snoozeMutation = useSnoozeAlert()
  const bulkActionMutation = useBulkAlertAction()

  // Fetch alerts
  const { data: alertsData, isLoading } = useAlerts({
    status: statusFilter !== 'ALL' ? [statusFilter] : undefined,
    severity: severityFilter !== 'ALL' ? [severityFilter] : undefined,
    ...filters,
  })

  const alerts = alertsData?.alerts || []

  // Filter alerts by time and search
  const filteredAlerts = useMemo(() => {
    let filtered = [...alerts]

    // Time filter
    if (timeFilter !== 'all') {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      const weekAgo = new Date(today)
      weekAgo.setDate(weekAgo.getDate() - 7)

      filtered = filtered.filter((alert) => {
        const alertDate = new Date(alert.triggeredAt)
        switch (timeFilter) {
          case 'today':
            return alertDate >= today
          case 'yesterday':
            return alertDate >= yesterday && alertDate < today
          case 'week':
            return alertDate >= weekAgo
          default:
            return true
        }
      })
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (alert) =>
          alert.title.toLowerCase().includes(query) ||
          alert.message.toLowerCase().includes(query) ||
          alert.rule.name.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [alerts, timeFilter, searchQuery])

  // Group alerts by time
  const groupedAlerts = useMemo(() => {
    const groups: Record<string, Alert[]> = {
      today: [],
      yesterday: [],
      'this-week': [],
      older: [],
    }

    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const weekAgo = new Date(today)
    weekAgo.setDate(weekAgo.getDate() - 7)

    filteredAlerts.forEach((alert) => {
      const alertDate = new Date(alert.triggeredAt)
      if (alertDate >= today) {
        groups.today.push(alert)
      } else if (alertDate >= yesterday) {
        groups.yesterday.push(alert)
      } else if (alertDate >= weekAgo) {
        groups['this-week'].push(alert)
      } else {
        groups.older.push(alert)
      }
    })

    return groups
  }, [filteredAlerts])

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedAlerts(filteredAlerts.map((a) => a.id))
    } else {
      setSelectedAlerts([])
    }
  }

  // Handle select alert
  const handleSelectAlert = (alertId: string, checked: boolean) => {
    if (checked) {
      setSelectedAlerts([...selectedAlerts, alertId])
    } else {
      setSelectedAlerts(selectedAlerts.filter((id) => id !== alertId))
    }
  }

  // Handle bulk actions
  const handleBulkAction = (action: 'acknowledge' | 'resolve' | 'dismiss') => {
    bulkActionMutation.mutate(
      {
        alertIds: selectedAlerts,
        action,
      },
      {
        onSuccess: () => {
          setSelectedAlerts([])
        },
      }
    )
  }

  // Handle export
  const handleExport = async () => {
    try {
      const blob = await alertService.exportAlerts({
        status: statusFilter !== 'ALL' ? [statusFilter] : undefined,
        severity: severityFilter !== 'ALL' ? [severityFilter] : undefined,
      })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `alerts-${format(new Date(), 'yyyy-MM-dd')}.csv`
      a.click()
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  // Render alert row
  const renderAlertRow = (alert: Alert) => (
    <TableRow key={alert.id} className="group">
      <TableCell className="w-12">
        <Checkbox
          checked={selectedAlerts.includes(alert.id)}
          onCheckedChange={(checked) =>
            handleSelectAlert(alert.id, checked as boolean)
          }
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <AlertCircle className={cn('w-4 h-4', getAlertColor(alert.severity))} />
          <Badge
            variant={
              alert.severity === AlertSeverity.CRITICAL ? 'destructive' : 'secondary'
            }
          >
            {alert.severity}
          </Badge>
        </div>
      </TableCell>
      <TableCell>
        <div>
          <p className="font-medium">{alert.title}</p>
          <p className="text-sm text-muted-foreground">{alert.rule.name}</p>
        </div>
      </TableCell>
      <TableCell>
        <Badge className={getAlertStatusColor(alert.status)}>
          {alert.status}
        </Badge>
      </TableCell>
      <TableCell>
        <span className="text-sm text-muted-foreground">
          {format(new Date(alert.triggeredAt), 'PPp')}
        </span>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedAlert(alert)
              setDetailsOpen(true)
            }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {alert.status === AlertStatus.ACTIVE && (
                <>
                  <DropdownMenuItem
                    onClick={() =>
                      acknowledgeMutation.mutate({
                        alertId: alert.id,
                      })
                    }
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Acknowledge
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      resolveMutation.mutate({
                        alertId: alert.id,
                      })
                    }
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Resolve
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      snoozeMutation.mutate({
                        alertId: alert.id,
                        duration: 1,
                        unit: 'hours',
                      })
                    }
                  >
                    <BellOff className="w-4 h-4 mr-2" />
                    Snooze 1 hour
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem
                onClick={() =>
                  dismissMutation.mutate({
                    alertId: alert.id,
                  })
                }
              >
                <X className="w-4 h-4 mr-2" />
                Dismiss
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Alert History</CardTitle>
              <CardDescription>
                View and manage all triggered alerts
              </CardDescription>
            </div>
            <Button variant="outline" className="gap-2" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search alerts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as any)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value={AlertStatus.ACTIVE}>Active</SelectItem>
                <SelectItem value={AlertStatus.ACKNOWLEDGED}>Acknowledged</SelectItem>
                <SelectItem value={AlertStatus.RESOLVED}>Resolved</SelectItem>
                <SelectItem value={AlertStatus.DISMISSED}>Dismissed</SelectItem>
                <SelectItem value={AlertStatus.SNOOZED}>Snoozed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={severityFilter} onValueChange={(value) => setSeverityFilter(value as any)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Severity</SelectItem>
                <SelectItem value={AlertSeverity.LOW}>Low</SelectItem>
                <SelectItem value={AlertSeverity.MEDIUM}>Medium</SelectItem>
                <SelectItem value={AlertSeverity.HIGH}>High</SelectItem>
                <SelectItem value={AlertSeverity.CRITICAL}>Critical</SelectItem>
              </SelectContent>
            </Select>
            <Select value={timeFilter} onValueChange={(value) => setTimeFilter(value as any)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Bulk Actions */}
          {selectedAlerts.length > 0 && (
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <span className="text-sm font-medium">
                {selectedAlerts.length} selected
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('acknowledge')}
              >
                Acknowledge
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('resolve')}
              >
                Resolve
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('dismiss')}
              >
                Dismiss
              </Button>
            </div>
          )}

          {/* Alerts Table */}
          <Tabs value={timeFilter} onValueChange={(v) => setTimeFilter(v as any)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="today">
                Today ({groupedAlerts.today.length})
              </TabsTrigger>
              <TabsTrigger value="yesterday">
                Yesterday ({groupedAlerts.yesterday.length})
              </TabsTrigger>
              <TabsTrigger value="week">
                This Week ({groupedAlerts['this-week'].length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={timeFilter} className="mt-4">
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={
                            selectedAlerts.length === filteredAlerts.length &&
                            filteredAlerts.length > 0
                          }
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead>Alert</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Triggered</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading alerts...
                        </TableCell>
                      </TableRow>
                    ) : filteredAlerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <div className="flex flex-col items-center gap-2">
                            <Bell className="w-8 h-8 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                              No alerts found
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAlerts.map(renderAlertRow)
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Alert Details Modal */}
      <AlertDetailsModal
        alert={selectedAlert}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />
    </div>
  )
}

export default AlertHistory
