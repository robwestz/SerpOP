/**
 * User Details Modal
 * Detailed view of user information and activity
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
import { Separator } from '@/components/ui/separator';
import { useAdminUser, useUserActivity } from '../../hooks/use-admin-users';
import { formatDistanceToNow, format } from 'date-fns';
import {
  User,
  Mail,
  Calendar,
  Clock,
  Shield,
  Building,
  Activity,
} from 'lucide-react';

interface UserDetailsModalProps {
  userId: string;
  open: boolean;
  onClose: () => void;
}

export function UserDetailsModal({ userId, open, onClose }: UserDetailsModalProps) {
  const { data: user, isLoading } = useAdminUser(userId);
  const { data: activities } = useUserActivity(userId);

  if (!user && !isLoading) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>User Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center">Loading...</div>
        ) : user ? (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="metadata">Metadata</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Personal Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Name
                        </div>
                        <div className="text-base font-semibold">{user.name}</div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Email
                        </div>
                        <div className="text-base">{user.email}</div>
                        {user.emailVerified && (
                          <Badge variant="outline" className="mt-1">
                            Verified
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Role
                        </div>
                        <Badge variant="default" className="mt-1">
                          {user.role}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Activity className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Status
                        </div>
                        <Badge variant="outline" className="mt-1">
                          {user.status}
                        </Badge>
                      </div>
                    </div>

                    {user.tenant && (
                      <div className="flex items-start gap-3">
                        <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
                        <div>
                          <div className="text-sm font-medium text-muted-foreground">
                            Tenant
                          </div>
                          <div className="text-base">{user.tenant.name}</div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Member Since
                        </div>
                        <div className="text-base">
                          {format(new Date(user.createdAt), 'PPP')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Last Login
                      </div>
                      <div className="text-base">
                        {user.lastLoginAt
                          ? formatDistanceToNow(new Date(user.lastLoginAt), {
                              addSuffix: true,
                            })
                          : 'Never'}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Login Count
                      </div>
                      <div className="text-base">{user.loginCount}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Activity Tab */}
            <TabsContent value="activity" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  {activities && activities.length > 0 ? (
                    <div className="space-y-4">
                      {activities.map((activity) => (
                        <div
                          key={activity.id}
                          className="flex items-start gap-3 pb-3 border-b last:border-0"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{activity.action}</span>
                              <Badge variant="outline">{activity.resource}</Badge>
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {activity.ipAddress} • {activity.userAgent}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {formatDistanceToNow(new Date(activity.timestamp), {
                                addSuffix: true,
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No activity recorded
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Metadata Tab */}
            <TabsContent value="metadata" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Additional Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        User ID
                      </div>
                      <code className="text-sm bg-muted px-2 py-1 rounded">
                        {user.id}
                      </code>
                    </div>

                    {user.phone && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          Phone
                        </div>
                        <div className="text-base">{user.phone}</div>
                      </div>
                    )}

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Created At
                      </div>
                      <div className="text-base">
                        {format(new Date(user.createdAt), 'PPpp')}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-muted-foreground">
                        Updated At
                      </div>
                      <div className="text-base">
                        {format(new Date(user.updatedAt), 'PPpp')}
                      </div>
                    </div>

                    {user.metadata && Object.keys(user.metadata).length > 0 && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground mb-2">
                          Custom Metadata
                        </div>
                        <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                          {JSON.stringify(user.metadata, null, 2)}
                        </pre>
                      </div>
                    )}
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
