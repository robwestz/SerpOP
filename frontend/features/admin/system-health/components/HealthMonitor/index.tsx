/**
 * Health Monitor Component
 * System health monitoring and alerting dashboard
 */

'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Activity,
  Server,
  Database,
  Cloud,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  MoreVertical,
  Cpu,
  HardDrive,
  Network,
  TrendingUp,
  Bell,
} from 'lucide-react';
import {
  useSystemHealth,
  useSystemMetrics,
  useAlerts,
  useIncidents,
  useAcknowledgeAlert,
  useResolveAlert,
} from '../../hooks/use-system-health';
import { HealthStatus, AlertSeverity, AlertStatus } from '../../../types';
import { formatDistanceToNow, format } from 'date-fns';

export function HealthMonitor() {
  const [selectedTimeRange, setSelectedTimeRange] = useState('1h');
  const [acknowledgeAlertId, setAcknowledgeAlertId] = useState<string | null>(null);

  // Queries
  const { data: health, isLoading: healthLoading, refetch: refetchHealth } =
    useSystemHealth();
  const { data: metrics } = useSystemMetrics(selectedTimeRange);
  const { data: alerts } = useAlerts('OPEN');
  const { data: incidents } = useIncidents();

  // Mutations
  const acknowledgeAlert = useAcknowledgeAlert();
  const resolveAlert = useResolveAlert();

  // Helpers
  const getStatusColor = (status: HealthStatus) => {
    switch (status) {
      case HealthStatus.HEALTHY:
        return 'text-green-600';
      case HealthStatus.DEGRADED:
        return 'text-yellow-600';
      case HealthStatus.DOWN:
        return 'text-red-600';
      case HealthStatus.MAINTENANCE:
        return 'text-blue-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: HealthStatus) => {
    switch (status) {
      case HealthStatus.HEALTHY:
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case HealthStatus.DEGRADED:
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case HealthStatus.DOWN:
        return <XCircle className="h-5 w-5 text-red-600" />;
      case HealthStatus.MAINTENANCE:
        return <Clock className="h-5 w-5 text-blue-600" />;
      default:
        return <Activity className="h-5 w-5 text-gray-600" />;
    }
  };

  const getSeverityBadgeVariant = (severity: AlertSeverity) => {
    switch (severity) {
      case AlertSeverity.CRITICAL:
        return 'destructive';
      case AlertSeverity.ERROR:
        return 'destructive';
      case AlertSeverity.WARNING:
        return 'default';
      default:
        return 'outline';
    }
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    acknowledgeAlert.mutate(alertId);
    setAcknowledgeAlertId(null);
  };

  const handleResolveAlert = (alertId: string) => {
    resolveAlert.mutate({ alertId });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">System Health</h2>
          <p className="text-muted-foreground">
            Monitor system performance and manage incidents
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => refetchHealth()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Overall Status */}
      {health && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusIcon(health.status)}
                <div>
                  <CardTitle>System Status</CardTitle>
                  <CardDescription>
                    Last updated: {formatDistanceToNow(new Date(health.timestamp), {
                      addSuffix: true,
                    })}
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant={health.status === HealthStatus.HEALTHY ? 'default' : 'destructive'}
                className="text-lg px-4 py-2"
              >
                {health.status}
              </Badge>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Service Status Grid */}
      {health?.services && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {health.services.map((service) => (
            <Card key={service.name}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-base">{service.name}</CardTitle>
                  </div>
                  {getStatusIcon(service.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Uptime</span>
                  <span className="font-medium">{service.uptime.toFixed(2)}%</span>
                </div>
                <Progress value={service.uptime} />

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <div className="text-muted-foreground">Response Time</div>
                    <div className="font-medium">{service.responseTime}ms</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Error Rate</div>
                    <div className="font-medium">{service.errorRate.toFixed(2)}%</div>
                  </div>
                </div>

                {service.dependencies && service.dependencies.length > 0 && (
                  <div>
                    <div className="text-xs text-muted-foreground mb-2">
                      Dependencies
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {service.dependencies.map((dep) => (
                        <Badge
                          key={dep.name}
                          variant={
                            dep.status === HealthStatus.HEALTHY
                              ? 'outline'
                              : 'destructive'
                          }
                          className="text-xs"
                        >
                          {dep.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Metrics and Alerts Tabs */}
      <Tabs defaultValue="metrics" className="space-y-4">
        <TabsList>
          <TabsTrigger value="metrics">System Metrics</TabsTrigger>
          <TabsTrigger value="alerts">
            Alerts
            {alerts && alerts.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {alerts.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
        </TabsList>

        {/* Metrics Tab */}
        <TabsContent value="metrics" className="space-y-4">
          {health?.metrics && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
                  <Cpu className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {health.metrics.cpu.usage.toFixed(1)}%
                  </div>
                  <Progress value={health.metrics.cpu.usage} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    {health.metrics.cpu.cores} cores
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {health.metrics.memory.percentage.toFixed(1)}%
                  </div>
                  <Progress value={health.metrics.memory.percentage} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    {(health.metrics.memory.used / 1024).toFixed(1)} GB /{' '}
                    {(health.metrics.memory.total / 1024).toFixed(1)} GB
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Disk Usage</CardTitle>
                  <Database className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {health.metrics.disk.percentage.toFixed(1)}%
                  </div>
                  <Progress value={health.metrics.disk.percentage} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    {(health.metrics.disk.used / 1024).toFixed(1)} GB /{' '}
                    {(health.metrics.disk.total / 1024).toFixed(1)} GB
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Database Metrics */}
          {health?.metrics.database && (
            <Card>
              <CardHeader>
                <CardTitle>Database Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Active Connections
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.database.connections.active}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      / {health.metrics.database.connections.max} max
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Avg Query Time
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.database.queryPerformance.averageTime.toFixed(2)}ms
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Slow Queries
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.database.queryPerformance.slowQueries}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Cache Metrics */}
          {health?.metrics.cache && (
            <Card>
              <CardHeader>
                <CardTitle>Cache Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Hit Rate
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.cache.hitRate.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Hits
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.cache.hits.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Misses
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.cache.misses.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">
                      Size
                    </div>
                    <div className="text-2xl font-bold">
                      {health.metrics.cache.size} MB
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              {!alerts || alerts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No active alerts
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Severity</TableHead>
                        <TableHead>Alert</TableHead>
                        <TableHead>Service</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alerts.map((alert) => (
                        <TableRow key={alert.id}>
                          <TableCell>
                            <Badge variant={getSeverityBadgeVariant(alert.severity)}>
                              {alert.severity}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{alert.title}</span>
                              <span className="text-sm text-muted-foreground">
                                {alert.message}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{alert.service || '-'}</TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {formatDistanceToNow(new Date(alert.createdAt), {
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
                                  onClick={() => handleAcknowledgeAlert(alert.id)}
                                >
                                  <Bell className="h-4 w-4 mr-2" />
                                  Acknowledge
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleResolveAlert(alert.id)}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Resolve
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Incidents Tab */}
        <TabsContent value="incidents" className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              {!incidents || incidents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No incidents recorded
                </div>
              ) : (
                <div className="space-y-4">
                  {incidents.map((incident) => (
                    <Card key={incident.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-lg">
                                {incident.title}
                              </CardTitle>
                              <Badge
                                variant={getSeverityBadgeVariant(incident.severity)}
                              >
                                {incident.severity}
                              </Badge>
                              <Badge variant="outline">{incident.status}</Badge>
                            </div>
                            <CardDescription className="mt-1">
                              {incident.description}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <div className="text-muted-foreground">
                              Affected Services
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {incident.affectedServices.map((service) => (
                                <Badge key={service} variant="outline">
                                  {service}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Created</div>
                            <div>
                              {format(new Date(incident.createdAt), 'PPpp')}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
