/**
 * Tenant Details Modal
 * Detailed view of tenant information and usage
 */

'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAdminTenant, useTenantUsage } from '../../hooks/use-admin-tenants';
import { format } from 'date-fns';
import {
  Building,
  Calendar,
  DollarSign,
  Package,
  Users,
  Database,
  Activity,
} from 'lucide-react';

interface TenantDetailsModalProps {
  tenantId: string;
  open: boolean;
  onClose: () => void;
}

export function TenantDetailsModal({
  tenantId,
  open,
  onClose,
}: TenantDetailsModalProps) {
  const { data: tenant, isLoading } = useAdminTenant(tenantId);
  const { data: usage } = useTenantUsage(tenantId);

  if (!tenant && !isLoading) {
    return null;
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getUsagePercentage = (used: number, limit: number) => {
    return (used / limit) * 100;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tenant Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center">Loading...</div>
        ) : tenant ? (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="usage">Usage</TabsTrigger>
              <TabsTrigger value="billing">Billing</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Tenant Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Name
                      </div>
                      <div className="text-base font-semibold">{tenant.name}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Slug
                      </div>
                      <div className="text-base">{tenant.slug}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Plan
                      </div>
                      <Badge variant="default">{tenant.plan}</Badge>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Status
                      </div>
                      <Badge variant="outline">{tenant.status}</Badge>
                    </div>
                    {tenant.domain && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Domain
                        </div>
                        <div className="text-base">{tenant.domain}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Created
                      </div>
                      <div className="text-base">
                        {format(new Date(tenant.createdAt), 'PPP')}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="usage" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Resource Usage</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Users</span>
                      <span className="text-sm text-muted-foreground">
                        {tenant.usage.users} / {tenant.limits.users}
                      </span>
                    </div>
                    <Progress
                      value={getUsagePercentage(
                        tenant.usage.users,
                        tenant.limits.users
                      )}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Projects</span>
                      <span className="text-sm text-muted-foreground">
                        {tenant.usage.projects} / {tenant.limits.projects}
                      </span>
                    </div>
                    <Progress
                      value={getUsagePercentage(
                        tenant.usage.projects,
                        tenant.limits.projects
                      )}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Keywords</span>
                      <span className="text-sm text-muted-foreground">
                        {tenant.usage.keywords} / {tenant.limits.keywords}
                      </span>
                    </div>
                    <Progress
                      value={getUsagePercentage(
                        tenant.usage.keywords,
                        tenant.limits.keywords
                      )}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">API Calls</span>
                      <span className="text-sm text-muted-foreground">
                        {tenant.usage.apiCalls.toLocaleString()} /{' '}
                        {tenant.limits.apiCalls.toLocaleString()}
                      </span>
                    </div>
                    <Progress
                      value={getUsagePercentage(
                        tenant.usage.apiCalls,
                        tenant.limits.apiCalls
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="billing" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Billing Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Monthly Recurring Revenue
                      </div>
                      <div className="text-2xl font-bold">
                        {formatCurrency(tenant.billing.mrr)}
                      </div>
                    </div>
                    {tenant.billing.nextBillingDate && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Next Billing Date
                        </div>
                        <div className="text-base">
                          {format(new Date(tenant.billing.nextBillingDate), 'PPP')}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="settings" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Tenant Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Timezone
                      </div>
                      <div className="text-base">{tenant.settings.timezone}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Language
                      </div>
                      <div className="text-base">{tenant.settings.language}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Currency
                      </div>
                      <div className="text-base">{tenant.settings.currency}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
