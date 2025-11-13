/**
 * DashboardSharing Component
 * Share settings, public/private toggle, link generation, and embed code
 */

'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { dashboardAPI } from '../../services/dashboard-api.service';
import { Dashboard } from '../../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Share2, Copy, Check, Globe, Lock, Code, Link2 } from 'lucide-react';

interface DashboardSharingProps {
  dashboard: Dashboard;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export const DashboardSharing: React.FC<DashboardSharingProps> = ({
  dashboard,
  open,
  onOpenChange,
  className,
}) => {
  const { toast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  // Fetch share link
  const { data: shareData, refetch } = useQuery({
    queryKey: ['share-link', dashboard.id],
    queryFn: () => dashboardAPI.getShareLink(dashboard.id),
    enabled: !!dashboard.isPublic,
  });

  // Generate share link mutation
  const generateShareLink = useMutation({
    mutationFn: () =>
      dashboardAPI.shareDashboard({
        dashboardId: dashboard.id,
        isPublic: true,
      }),
    onSuccess: () => {
      refetch();
      toast({
        title: 'Share link generated',
        description: 'Your dashboard is now publicly accessible',
      });
    },
  });

  // Revoke share link mutation
  const revokeShareLink = useMutation({
    mutationFn: () => dashboardAPI.revokeShareLink(dashboard.id),
    onSuccess: () => {
      toast({
        title: 'Share link revoked',
        description: 'Your dashboard is now private',
      });
    },
  });

  const shareUrl = shareData?.shareUrl || '';
  const embedCode = shareData?.embedCode || '';

  const copyToClipboard = async (text: string, type: 'link' | 'embed') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedEmbed(true);
        setTimeout(() => setCopiedEmbed(false), 2000);
      }
      toast({
        title: 'Copied to clipboard',
        description: `${type === 'link' ? 'Share link' : 'Embed code'} copied successfully`,
      });
    } catch (error) {
      toast({
        title: 'Failed to copy',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const handleTogglePublic = async (isPublic: boolean) => {
    if (isPublic) {
      generateShareLink.mutate();
    } else {
      revokeShareLink.mutate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Dashboard
          </DialogTitle>
          <DialogDescription>
            Share your dashboard with others or embed it on your website
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Public/Private Toggle */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Public Access</CardTitle>
              <CardDescription>
                Make this dashboard publicly accessible via a shareable link
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {dashboard.isPublic ? (
                    <>
                      <Globe className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium text-sm">Public</p>
                        <p className="text-xs text-gray-500">
                          Anyone with the link can view
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <Lock className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium text-sm">Private</p>
                        <p className="text-xs text-gray-500">
                          Only you can view this dashboard
                        </p>
                      </div>
                    </>
                  )}
                </div>
                <Switch
                  checked={dashboard.isPublic}
                  onCheckedChange={handleTogglePublic}
                  disabled={generateShareLink.isPending || revokeShareLink.isPending}
                />
              </div>
            </CardContent>
          </Card>

          {/* Share Link */}
          {dashboard.isPublic && shareUrl && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Share Link
                </CardTitle>
                <CardDescription>
                  Copy this link to share your dashboard
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input value={shareUrl} readOnly className="font-mono text-sm" />
                  <Button
                    variant="outline"
                    onClick={() => copyToClipboard(shareUrl, 'link')}
                  >
                    {copiedLink ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Embed Code */}
          {dashboard.isPublic && embedCode && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  Embed Code
                </CardTitle>
                <CardDescription>
                  Embed this dashboard on your website
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Textarea
                    value={embedCode}
                    readOnly
                    rows={4}
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => copyToClipboard(embedCode, 'embed')}
                  >
                    {copiedEmbed ? (
                      <>
                        <Check className="h-4 w-4 mr-2 text-green-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Embed Code
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Permissions (Future) */}
          {dashboard.isPublic && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Advanced Settings</CardTitle>
                <CardDescription>
                  Additional sharing options
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Allow Download</Label>
                      <p className="text-xs text-gray-500">
                        Let viewers export the dashboard
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Filters</Label>
                      <p className="text-xs text-gray-500">
                        Allow viewers to filter data
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DashboardSharing;
