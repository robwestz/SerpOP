'use client';

import React from 'react';
import { AlertTriangle, TrendingUp, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export interface ApiQuota {
  limit: number;
  used: number;
  remaining: number;
  resetAt: Date;
  percentage: number;
}

export interface QuotaWidgetProps {
  quota: ApiQuota;
  tier: string;
  showUpgrade?: boolean;
  className?: string;
}

/**
 * QuotaWidget Component
 *
 * Displays API quota usage with visual progress bar
 * Shows warnings when approaching limit
 * Provides upgrade prompt when exceeded
 *
 * @example
 * ```tsx
 * <QuotaWidget
 *   quota={quota}
 *   tier="free"
 *   showUpgrade={true}
 * />
 * ```
 */
export function QuotaWidget({
  quota,
  tier,
  showUpgrade = true,
  className = '',
}: QuotaWidgetProps) {
  /**
   * Get color variant based on usage percentage
   */
  const getColorVariant = (): {
    progress: string;
    badge: 'default' | 'secondary' | 'destructive';
    icon: React.ReactNode;
  } => {
    if (quota.percentage >= 100) {
      return {
        progress: 'bg-red-600',
        badge: 'destructive',
        icon: <AlertTriangle className="h-4 w-4" />,
      };
    } else if (quota.percentage >= 80) {
      return {
        progress: 'bg-yellow-600',
        badge: 'destructive',
        icon: <AlertTriangle className="h-4 w-4" />,
      };
    } else {
      return {
        progress: 'bg-green-600',
        badge: 'default',
        icon: <Zap className="h-4 w-4" />,
      };
    }
  };

  const variant = getColorVariant();

  /**
   * Format number with commas
   */
  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  /**
   * Get time until reset
   */
  const getResetTime = (): string => {
    const now = new Date();
    const reset = new Date(quota.resetAt);
    const diff = reset.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) {
      const minutes = Math.floor(diff / (1000 * 60));
      return `${minutes}m`;
    } else if (hours < 24) {
      return `${hours}h`;
    } else {
      const days = Math.floor(hours / 24);
      return `${days}d`;
    }
  };

  return (
    <Card className={`p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {variant.icon}
          <h3 className="font-semibold text-sm">API Usage</h3>
          <Badge variant="secondary" className="text-xs">
            {tier.toUpperCase()}
          </Badge>
        </div>

        {quota.percentage >= 80 && (
          <Badge variant={variant.badge} className="text-xs">
            {quota.percentage >= 100 ? 'Exceeded' : 'Warning'}
          </Badge>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-2 mb-3">
        <Progress
          value={Math.min(quota.percentage, 100)}
          className="h-2"
          indicatorClassName={variant.progress}
        />

        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>
            <strong className="text-gray-900">{formatNumber(quota.used)}</strong> /{' '}
            {formatNumber(quota.limit)} calls
          </span>
          <span className="text-gray-500">
            Resets in {getResetTime()}
          </span>
        </div>
      </div>

      {/* Status Message */}
      {quota.percentage >= 100 ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
          <p className="text-sm text-red-800 font-medium">
            You've exceeded your API quota
          </p>
          <p className="text-xs text-red-600 mt-1">
            Upgrade to continue using the API or wait for quota reset
          </p>
        </div>
      ) : quota.percentage >= 80 ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
          <p className="text-sm text-yellow-800 font-medium">
            You're approaching your limit
          </p>
          <p className="text-xs text-yellow-600 mt-1">
            {formatNumber(quota.remaining)} calls remaining
          </p>
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
          <p className="text-sm text-green-800 font-medium">
            You're good to go!
          </p>
          <p className="text-xs text-green-600 mt-1">
            {formatNumber(quota.remaining)} calls remaining
          </p>
        </div>
      )}

      {/* Upgrade Button */}
      {showUpgrade && quota.percentage >= 70 && (
        <Link href="/dashboard/billing">
          <Button
            variant={quota.percentage >= 100 ? 'default' : 'outline'}
            size="sm"
            className="w-full"
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            Upgrade Plan
          </Button>
        </Link>
      )}
    </Card>
  );
}

/**
 * Compact version for header/navbar
 */
export function QuotaBadge({ quota, tier }: Omit<QuotaWidgetProps, 'showUpgrade' | 'className'>) {
  const getColor = (): string => {
    if (quota.percentage >= 100) return 'bg-red-100 text-red-800 border-red-200';
    if (quota.percentage >= 80) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${getColor()}`}>
      <Zap className="h-3 w-3" />
      <span>
        {quota.used.toLocaleString()} / {quota.limit.toLocaleString()}
      </span>
    </div>
  );
}
